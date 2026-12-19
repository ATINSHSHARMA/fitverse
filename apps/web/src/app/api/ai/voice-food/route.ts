import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import {
  estimateMealCalorieRange,
  VoiceParseRequestSchema,
  type DetectedMealItem,
  type MealType,
  type VoiceFoodParseResult,
} from '@fitverse/core';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rl = checkRateLimit(`voice-food:${user.id}`, 20, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const body = await request.json();
  const parsed = VoiceParseRequestSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid voice transcript' }, { status: 400 });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey.includes('your-openai-api-key')) {
    return NextResponse.json(
      {
        error:
          'OPENAI_API_KEY is not configured on the server. Add it to .env.local to parse voice meals.',
      },
      { status: 503 }
    );
  }

  try {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.2,
      max_tokens: 800,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: [
            'You parse English or Hindi spoken meal logs (e.g. "I ate two eggs, two slices of bread and one banana" or "दो रोटी और एक कटोरी दाल") into structured nutrition estimates.',
            'Return JSON: { "meal_type": "breakfast"|"lunch"|"evening_snacks"|"dinner"|"custom", "items": [{ "name": string, "estimatedPortionLabel": string, "grams": number, "servings": number, "cookingMethod": string, "oilOrSauceEstimate": string, "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number, "fibre_g": number }] }',
            'Use realistic Indian & standard nutrition values. Clearly represent standard portion assumptions.',
          ].join('\n'),
        },
        {
          role: 'user',
          content: `Language: ${parsed.data.language}. Transcript: "${parsed.data.transcript}"`,
        },
      ],
    });

    const raw = completion.choices[0]?.message?.content;
    if (!raw) return NextResponse.json({ error: 'Empty AI parser response' }, { status: 502 });

    const aiJson = JSON.parse(raw) as {
      meal_type?: MealType;
      items?: Array<Partial<DetectedMealItem>>;
    };

    const items: DetectedMealItem[] = (aiJson.items ?? []).map((item, idx) => ({
      id: `voice-${Date.now()}-${idx}`,
      name: String(item.name || 'Food item'),
      ingredients: [],
      estimatedPortionLabel: String(item.estimatedPortionLabel || '1 serving'),
      grams: Math.max(1, Number(item.grams) || 100),
      servings: Math.max(0.25, Number(item.servings) || 1),
      cookingMethod: String(item.cookingMethod || 'Standard preparation'),
      oilOrSauceEstimate: String(item.oilOrSauceEstimate || 'Standard estimate'),
      calories: Math.max(0, Math.round(Number(item.calories) || 0)),
      protein_g: Math.max(0, Number((Number(item.protein_g) || 0).toFixed(1))),
      carbs_g: Math.max(0, Number((Number(item.carbs_g) || 0).toFixed(1))),
      fat_g: Math.max(0, Number((Number(item.fat_g) || 0).toFixed(1))),
      fibre_g: Math.max(0, Number((Number(item.fibre_g) || 0).toFixed(1))),
      confidence: 'medium',
      uncertainIngredients: [],
    }));

    const totalCals = items.reduce((a, i) => a + i.calories, 0);
    const range = estimateMealCalorieRange(totalCals, 'medium');

    await supabase.from('meal_scan_logs').insert({
      user_id: user.id,
      scan_mode: 'voice',
      detected_items: items,
      confidence: 'medium',
      estimated_min_kcal: range.min,
      estimated_max_kcal: range.max,
      confirmed: false,
    });

    const result: VoiceFoodParseResult = {
      transcript: parsed.data.transcript,
      meal_type: aiJson.meal_type || 'custom',
      items,
      estimated_calorie_range: range,
      disclaimer:
        'Voice-parsed macros are standard estimates. Confirm or adjust quantities before saving.',
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error('Voice food parse error:', err);
    return NextResponse.json({ error: 'Failed to parse spoken meal' }, { status: 500 });
  }
}
