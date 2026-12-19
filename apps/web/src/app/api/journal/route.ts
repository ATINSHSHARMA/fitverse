import { NextResponse } from 'next/server';
import { DailyJournalUpsertSchema } from '@fitverse/core';
import { createClient } from '@/lib/supabase/server';
import { formatLocalDate } from '@/lib/utils';

export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date') || formatLocalDate();

  const [
    { data: journal },
    { data: meals },
    { data: workouts },
    { data: weights },
    { data: water },
    { data: sleep },
    { data: activity },
    { data: recentJournals },
  ] = await Promise.all([
    supabase
      .from('daily_journals')
      .select('*')
      .eq('user_id', user.id)
      .eq('journal_date', date)
      .maybeSingle(),
    supabase
      .from('meals')
      .select('id, meal_type, name, is_planned, meal_entries(*)')
      .eq('user_id', user.id)
      .eq('meal_date', date)
      .eq('is_planned', false),
    supabase
      .from('workout_sessions')
      .select('id, name, status, started_at, duration_sec, total_sets, total_reps, total_volume_kg')
      .eq('user_id', user.id)
      .gte('started_at', `${date}T00:00:00`)
      .lte('started_at', `${date}T23:59:59`),
    supabase
      .from('weight_logs')
      .select('*')
      .eq('user_id', user.id)
      .eq('logged_date', date)
      .maybeSingle(),
    supabase
      .from('water_logs')
      .select('*')
      .eq('user_id', user.id)
      .eq('logged_date', date)
      .order('logged_at', { ascending: true }),
    supabase
      .from('sleep_logs')
      .select('*')
      .eq('user_id', user.id)
      .eq('sleep_date', date),
    supabase
      .from('activity_logs')
      .select('*')
      .eq('user_id', user.id)
      .eq('activity_date', date),
    supabase
      .from('daily_journals')
      .select('journal_date, mood, energy_level')
      .eq('user_id', user.id)
      .order('journal_date', { ascending: false })
      .limit(14),
  ]);

  return NextResponse.json({
    date,
    journal,
    recentJournals: recentJournals ?? [],
    summary: {
      meals: meals ?? [],
      workouts: workouts ?? [],
      weight: weights ?? null,
      waterLogs: water ?? [],
      sleepLogs: sleep ?? [],
      activityLogs: activity ?? [],
    },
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
  const parsed = DailyJournalUpsertSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid journal payload', details: parsed.error.flatten() }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('daily_journals')
    .upsert(
      {
        user_id: user.id,
        journal_date: parsed.data.journal_date,
        mood: parsed.data.mood ?? null,
        energy_level: parsed.data.energy_level ?? null,
        notes: parsed.data.notes,
        custom_metrics: parsed.data.custom_metrics,
      },
      { onConflict: 'user_id,journal_date' }
    )
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ journal: data });
}
