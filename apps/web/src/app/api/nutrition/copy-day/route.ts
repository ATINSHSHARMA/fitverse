import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const CopyDaySchema = z.object({
  from_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  to_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = CopyDaySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid dates' }, { status: 400 });
  }

  const { data: sourceMeals } = await supabase
    .from('meals')
    .select('*, meal_entries(*)')
    .eq('user_id', user.id)
    .eq('meal_date', parsed.data.from_date)
    .eq('is_planned', false);

  if (!sourceMeals || sourceMeals.length === 0) {
    return NextResponse.json({ error: 'No logged meals found on source date' }, { status: 404 });
  }

  let copiedCount = 0;

  for (const src of sourceMeals) {
    const entries = src.meal_entries ?? [];
    if (entries.length === 0) continue;

    let { data: targetMeal } = await supabase
      .from('meals')
      .select('id')
      .eq('user_id', user.id)
      .eq('meal_date', parsed.data.to_date)
      .eq('meal_type', src.meal_type)
      .eq('is_planned', false)
      .limit(1)
      .maybeSingle();

    if (!targetMeal) {
      const { data: created } = await supabase
        .from('meals')
        .insert({
          user_id: user.id,
          meal_date: parsed.data.to_date,
          meal_type: src.meal_type,
          name: src.name,
          is_planned: false,
        })
        .select('id')
        .single();
      targetMeal = created;
    }

    if (targetMeal) {
      await supabase.from('meal_entries').insert(
        entries.map((e: {
          food_item_id: string | null;
          food_name: string;
          quantity: number;
          grams: number;
          calories: number;
          protein_g: number;
          carbs_g: number;
          fat_g: number;
          fibre_g: number;
          source_type: string;
        }) => ({
          meal_id: targetMeal.id,
          food_item_id: e.food_item_id,
          user_id: user.id,
          food_name: e.food_name,
          quantity: e.quantity,
          grams: e.grams,
          calories: e.calories,
          protein_g: e.protein_g,
          carbs_g: e.carbs_g,
          fat_g: e.fat_g,
          fibre_g: e.fibre_g,
          source_type: e.source_type,
          logged_at: `${parsed.data.to_date}T12:00:00.000Z`,
        }))
      );
      copiedCount += entries.length;
    }
  }

  return NextResponse.json({ success: true, copiedEntries: copiedCount });
}
