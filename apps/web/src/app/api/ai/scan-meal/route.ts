import { NextResponse } from 'next/server';
import OpenAI from 'openai';
import { estimateMealCalorieRange, type DetectedMealItem, type MealScanResult } from '@fitverse/core';
import { createClient } from '@/lib/supabase/server';
import { checkRateLimit } from '@/lib/rate-limit';

const ALLOWED_MIME = new Set(['image/jpeg', 'image/png', 'image/webp']);
const MAX_BYTES = 5 * 1024 * 1024;

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const rl = checkRateLimit(`scan-meal:${user.id}`, 12, 60_000);
  if (!rl.allowed) {
    return NextResponse.json(
      { error: `Rate limit exceeded. Try again in ${rl.retryAfterSec}s.` },
      { status: 429 }
    );
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey.includes('your-openai-api-key')) {
    return NextResponse.json(
      {
        error:
          'OPENAI_API_KEY is not configured on the server. Add it to .env.local to use AI Meal Vision scanning.',
      },
      { status: 503 }
    );
  }

  let dataUrl = '';
  let scanMode: 'camera' | 'label' = 'camera';

  const contentType = request.headers.get('content-type') || '';
  if (contentType.includes('multipart/form-data')) {
    const fd = await request.formData();
    const file = fd.get('image') as File | null;
    const mode = (fd.get('mode') as string) || 'camera';
    scanMode = mode === 'label' ? 'label' : 'camera';

    if (!file) return NextResponse.json({ error: 'Image file is required' }, { status: 400 });
    if (!ALLOWED_MIME.has(file.type)) {
      return NextResponse.json({ error: 'Only JPEG, PNG, and WEBP images are allowed' }, { status: 400 });
    }
    if (file.size > MAX_BYTES) {
      return NextResponse.json({ error: 'Image must be under 5 MB' }, { status: 400 });
    }
    const buf = Buffer.from(await file.arrayBuffer());
    dataUrl = `data:${file.type};base64,${buf.toString('base64')}`;
  } else {
    const body = await request.json();
    scanMode = body.mode === 'label' ? 'label' : 'camera';
    const raw = String(body.image_base64 || '');
    if (!raw.startsWith('data:image/')) {
      return NextResponse.json({ error: 'Valid base64 image data URL is required' }, { status: 400 });
    }
    dataUrl = raw;
  }

  const systemPrompt =
    scanMode === 'label'
      ? [
          'You are a nutrition label OCR assistant.',
          'Read the packaged food nutrition facts label in the image and return valid JSON matching this schema:',
          '{ "meal_summary": string, "confidence": "high"|"medium"|"low", "portion_assumptions": string[], "uncertain_ingredients": string[], "items": [{ "name": string, "ingredients": string[], "estimatedPortionLabel": string, "grams": number, "servings": number, "cookingMethod": string, "oilOrSauceEstimate": string, "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number, "fibre_g": number, "confidence": "high"|"medium"|"low", "uncertainIngredients": string[] }] }',
          'If any field is illegible, lower confidence and list it in uncertain_ingredients. Never invent unreadable figures.',
        ].join('\n')
      : [
          'You are FITVERSE AI Meal Vision Assistant specialized in Indian and global foods (roti, chapati, paratha, rice, dal, rajma, chole, paneer sabzi, idli, dosa, poha, eggs, chicken, curd, snacks, restaurant dishes).',
          'Analyze the food photo and return valid JSON matching this exact structure:',
          '{ "meal_summary": string, "confidence": "high"|"medium"|"low", "portion_assumptions": string[], "uncertain_ingredients": string[], "items": [{ "name": string, "ingredients": string[], "estimatedPortionLabel": string, "grams": number, "servings": number, "cookingMethod": string, "oilOrSauceEstimate": string, "calories": number, "protein_g": number, "carbs_g": number, "fat_g": number, "fibre_g": number, "confidence": "high"|"medium"|"low", "uncertainIngredients": string[] }] }',
          'RULES: Visual estimates are approximate. Always state hidden oil/ghee/sauce assumptions in oilOrSauceEstimate and portion_assumptions, and list ambiguous items in uncertain_ingredients.',
        ].join('\n');

  try {
    const openai = new OpenAI({ apiKey });
    const completion = await openai.chat.completions.create({
      model: process.env.OPENAI_VISION_MODEL || process.env.OPENAI_MODEL || 'gpt-4o-mini',
      temperature: 0.2,
      max_tokens: 1100,
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: systemPrompt },
        {
          role: 'user',
          content: [
            {
              type: 'text',
              text:
                scanMode === 'label'
                  ? 'Extract the nutrition label facts into the JSON schema.'
                  : 'Identify all visible foods, estimated Indian/standard portions, cooking method, oil/sauces, and macros into the JSON schema.',
            },
            { type: 'image_url', image_url: { url: dataUrl, detail: 'high' } },
          ],
        },
      ],
    });

    const rawJson = completion.choices[0]?.message?.content;
    if (!rawJson) {
      return NextResponse.json({ error: 'Vision model returned empty output' }, { status: 502 });
    }

    const parsed = JSON.parse(rawJson) as {
      meal_summary?: string;
      confidence?: 'high' | 'medium' | 'low';
      portion_assumptions?: string[];
      uncertain_ingredients?: string[];
      items?: Array<Partial<DetectedMealItem>>;
    };

    const items: DetectedMealItem[] = (parsed.items ?? []).map((item, idx) => ({
      id: `scan-${Date.now()}-${idx}`,
      name: String(item.name || 'Detected Item'),
      ingredients: Array.isArray(item.ingredients) ? item.ingredients.map(String) : [],
      estimatedPortionLabel: String(item.estimatedPortionLabel || '1 serving'),
      grams: Math.max(1, Number(item.grams) || 100),
      servings: Math.max(0.25, Number(item.servings) || 1),
      cookingMethod: String(item.cookingMethod || 'Home / standard preparation'),
      oilOrSauceEstimate: String(item.oilOrSauceEstimate || 'Estimated ~1 tsp oil/ghee'),
      calories: Math.max(0, Math.round(Number(item.calories) || 0)),
      protein_g: Math.max(0, Number((Number(item.protein_g) || 0).toFixed(1))),
      carbs_g: Math.max(0, Number((Number(item.carbs_g) || 0).toFixed(1))),
      fat_g: Math.max(0, Number((Number(item.fat_g) || 0).toFixed(1))),
      fibre_g: Math.max(0, Number((Number(item.fibre_g) || 0).toFixed(1))),
      confidence: item.confidence === 'high' || item.confidence === 'low' ? item.confidence : 'medium',
      uncertainIngredients: Array.isArray(item.uncertainIngredients)
        ? item.uncertainIngredients.map(String)
        : [],
    }));

    const totalCals = items.reduce((acc, i) => acc + i.calories, 0);
    const overallConfidence =
      parsed.confidence === 'high' || parsed.confidence === 'low' ? parsed.confidence : 'medium';
    const range = estimateMealCalorieRange(totalCals, overallConfidence);

    const { data: scanRecord } = await supabase
      .from('meal_scan_logs')
      .insert({
        user_id: user.id,
        scan_mode: scanMode,
        detected_items: items,
        confidence: overallConfidence,
        estimated_min_kcal: range.min,
        estimated_max_kcal: range.max,
        confirmed: false,
      })
      .select('id')
      .single();

    const result: MealScanResult = {
      scan_id: scanRecord?.id,
      meal_summary: parsed.meal_summary || 'Scanned Meal',
      confidence: overallConfidence,
      estimated_calorie_range: range,
      portion_assumptions: parsed.portion_assumptions ?? [
        'Portion weights and added cooking oil are visually estimated.',
      ],
      uncertain_ingredients: parsed.uncertain_ingredients ?? [],
      items,
      disclaimer:
        'Photographic nutrition values are visual estimates, not exact measurements. Please review and adjust portions, oil, and ingredients before saving.',
    };

    return NextResponse.json(result);
  } catch (err) {
    console.error('AI scan meal error:', err);
    return NextResponse.json({ error: 'Failed to analyze meal image' }, { status: 500 });
  }
}
