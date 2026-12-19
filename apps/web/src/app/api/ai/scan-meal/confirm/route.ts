import { NextResponse } from 'next/server';
import { ConfirmScannedMealSchema } from '@fitverse/core';
import { createClient } from '@/lib/supabase/server';
import { evaluateAndUnlockAchievements } from '@/lib/gamification';

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = ConfirmScannedMealSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: 'Invalid confirmed meal payload', details: parsed.error.flatten() },
      { status: 400 }
    );
  }

  const { meal_date, meal_type, scan_mode, items } = parsed.data;

  let { data: meal } = await supabase
    .from('meals')
    .select('id')
    .eq('user_id', user.id)
    .eq('meal_date', meal_date)
    .eq('meal_type', meal_type)
    .eq('is_planned', false)
    .limit(1)
    .maybeSingle();

  if (!meal) {
    const { data: createdMeal, error: mealErr } = await supabase
      .from('meals')
      .insert({
        user_id: user.id,
        meal_date,
        meal_type,
        name: meal_type.replace('_', ' '),
        is_planned: false,
      })
      .select('id')
      .single();
    if (mealErr || !createdMeal) {
      return NextResponse.json({ error: mealErr?.message ?? 'Could not create meal' }, { status: 500 });
    }
    meal = createdMeal;
  }

  const sourceType = scan_mode === 'barcode' || scan_mode === 'label' ? 'verified_label' : 'estimated_standard';

  const { data: entries, error } = await supabase
    .from('meal_entries')
    .insert(
      items.map((item) => ({
        meal_id: meal.id,
        user_id: user.id,
        food_name: `${item.name} (${item.cookingMethod})`,
        quantity: item.servings,
        grams: item.grams,
        calories: item.calories,
        protein_g: item.protein_g,
        carbs_g: item.carbs_g,
        fat_g: item.fat_g,
        fibre_g: item.fibre_g,
        source_type: sourceType,
        logged_at: `${meal_date}T12:00:00.000Z`,
      }))
    )
    .select();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  if (body.scan_id) {
    await supabase
      .from('meal_scan_logs')
      .update({ confirmed: true, detected_items: items })
      .eq('id', body.scan_id)
      .eq('user_id', user.id);
  }

  await evaluateAndUnlockAchievements(supabase, user.id);

  return NextResponse.json({ success: true, entries }, { status: 201 });
}
