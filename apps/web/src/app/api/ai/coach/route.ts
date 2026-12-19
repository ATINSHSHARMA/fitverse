import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { buildCoachSystemPrompt, evaluatePromptSafety } from '@/lib/ai-guardrails';
import { formatLocalDate } from '@/lib/utils';

const CoachRequestSchema = z.object({
  message: z.string().min(1).max(2000),
  conversation_id: z.string().uuid().nullable().optional(),
});

interface ChatMsg {
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

async function gatherAuthorizedUserContext(supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>, userId: string) {
  const sevenDaysAgo = formatLocalDate(new Date(Date.now() - 6 * 86400000));

  const [
    { data: profile },
    { data: prefs },
    { data: sessions },
    { data: mealEntries },
    { data: weightLogs },
    { data: waterLogs },
    { data: sleepLogs },
    { data: prs },
  ] = await Promise.all([
    supabase
      .from('profiles')
      .select(
        'full_name, age, height_cm, current_weight_kg, target_weight_kg, fitness_experience, primary_goal, gym_availability, workout_days_per_week, workout_duration_min, dietary_preference, food_allergies, equipment_availability, preferred_workout_location'
      )
      .eq('id', userId)
      .single(),
    supabase
      .from('user_preferences')
      .select('calorie_goal, protein_goal_g, carbs_goal_g, fat_goal_g, water_goal_ml, sleep_goal_hours, step_goal')
      .eq('user_id', userId)
      .maybeSingle(),
    supabase
      .from('workout_sessions')
      .select('name, status, started_at, duration_sec, total_sets, total_reps, total_volume_kg')
      .eq('user_id', userId)
      .eq('status', 'completed')
      .gte('started_at', `${sevenDaysAgo}T00:00:00`)
      .order('started_at', { ascending: false }),
    supabase
      .from('meal_entries')
      .select('food_name, calories, protein_g, carbs_g, fat_g, source_type, logged_at')
      .eq('user_id', userId)
      .gte('logged_at', `${sevenDaysAgo}T00:00:00`),
    supabase
      .from('weight_logs')
      .select('weight_kg, logged_date')
      .eq('user_id', userId)
      .order('logged_date', { ascending: false })
      .limit(10),
    supabase
      .from('water_logs')
      .select('amount_ml, logged_date')
      .eq('user_id', userId)
      .gte('logged_date', sevenDaysAgo),
    supabase
      .from('sleep_logs')
      .select('duration_minutes, sleep_date, quality_rating')
      .eq('user_id', userId)
      .gte('sleep_date', sevenDaysAgo),
    supabase
      .from('personal_records')
      .select('max_weight_kg, max_reps, estimated_1rm_kg, exercise:exercises(name)')
      .eq('user_id', userId)
      .order('achieved_at', { ascending: false })
      .limit(8),
  ]);

  const totalMealDays = new Set((mealEntries ?? []).map((m) => m.logged_at.slice(0, 10))).size || 0;
  const avgCalories7d = totalMealDays
    ? Math.round(
        (mealEntries ?? []).reduce((a, m) => a + Number(m.calories), 0) / totalMealDays
      )
    : null;
  const avgProtein7d = totalMealDays
    ? Math.round(
        (mealEntries ?? []).reduce((a, m) => a + Number(m.protein_g), 0) / totalMealDays
      )
    : null;

  return {
    profile,
    targets: prefs,
    last_7_days_summary: {
      completed_workouts_count: (sessions ?? []).length,
      workouts: sessions ?? [],
      nutrition_logged_days: totalMealDays,
      avg_daily_calories_logged: avgCalories7d,
      avg_daily_protein_g_logged: avgProtein7d,
      verified_label_entries: (mealEntries ?? []).filter((e) => e.source_type === 'verified_label').length,
      estimated_standard_entries: (mealEntries ?? []).filter((e) => e.source_type === 'estimated_standard').length,
      recent_weights: weightLogs ?? [],
      water_logs_count: (waterLogs ?? []).length,
      sleep_logs_count: (sleepLogs ?? []).length,
      personal_records: prs ?? [],
    },
  };
}

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: conversations }, context] = await Promise.all([
    supabase
      .from('ai_conversations')
      .select('*')
      .eq('user_id', user.id)
      .order('updated_at', { ascending: false })
      .limit(10),
    gatherAuthorizedUserContext(supabase, user.id),
  ]);

  const openAiConfigured = Boolean(
    process.env.OPENAI_API_KEY && !process.env.OPENAI_API_KEY.includes('your-openai-api-key')
  );

  return NextResponse.json({
    conversations: conversations ?? [],
    contextSummary: context,
    openAiConfigured,
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = CoachRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid message' }, { status: 400 });
  }

  const safety = evaluatePromptSafety(parsed.data.message);
  let replyText = '';

  if (!safety.safeToSendToModel && safety.refusalMessage) {
    replyText = safety.refusalMessage;
  } else {
    const apiKey = process.env.OPENAI_API_KEY;
    if (!apiKey || apiKey.includes('your-openai-api-key')) {
      return NextResponse.json(
        {
          error:
            'OPENAI_API_KEY is not configured on the server. Add your OpenAI API key to .env.local to chat with FITVERSE AI Coach.',
        },
        { status: 503 }
      );
    }

    const userContext = await gatherAuthorizedUserContext(supabase, user.id);
    const systemPrompt = buildCoachSystemPrompt(
      JSON.stringify(userContext, null, 2),
      safety.medicalWarning
    );

    let historyMessages: ChatMsg[] = [];
    if (parsed.data.conversation_id) {
      const { data: existingConv } = await supabase
        .from('ai_conversations')
        .select('messages')
        .eq('id', parsed.data.conversation_id)
        .eq('user_id', user.id)
        .single();
      if (existingConv && Array.isArray(existingConv.messages)) {
        historyMessages = (existingConv.messages as ChatMsg[]).slice(-10);
      }
    }

    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.4,
      max_tokens: 700,
      messages: [
        { role: 'system', content: systemPrompt },
        ...historyMessages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: parsed.data.message },
      ],
    });

    replyText =
      completion.choices[0]?.message?.content?.trim() ||
      'I could not generate a response right now. Please try again.';
  }

  const nowIso = new Date().toISOString();
  const newEntries: ChatMsg[] = [
    { role: 'user', content: parsed.data.message, created_at: nowIso },
    { role: 'assistant', content: replyText, created_at: nowIso },
  ];

  let conversationId = parsed.data.conversation_id ?? null;

  if (conversationId) {
    const { data: existing } = await supabase
      .from('ai_conversations')
      .select('messages')
      .eq('id', conversationId)
      .eq('user_id', user.id)
      .single();

    const merged = [...((existing?.messages as ChatMsg[]) ?? []), ...newEntries];
    await supabase
      .from('ai_conversations')
      .update({ messages: merged })
      .eq('id', conversationId)
      .eq('user_id', user.id);
  } else {
    const { data: created } = await supabase
      .from('ai_conversations')
      .insert({
        user_id: user.id,
        title: parsed.data.message.slice(0, 60),
        messages: newEntries,
      })
      .select('id')
      .single();
    conversationId = created?.id ?? null;
  }

  return NextResponse.json({
    conversation_id: conversationId,
    reply: replyText,
    messages: newEntries,
  });
}
