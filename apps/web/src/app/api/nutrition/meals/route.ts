import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { formatLocalDate } from '@/lib/utils';
import { evaluateAndUnlockAchievements } from '@/lib/gamification';

const LogEntrySchema = z.object({
  action: z.literal('log_entry'),
  meal_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  meal_type: z.enum(['breakfast', 'lunch', 'evening_snacks', 'dinner', 'custom']),
  meal_name: z.string().max(100).optional(),
  is_planned: z.boolean().default(false),
  food_item_id: z.string().uuid().nullable().optional(),
  food_name: z.string().min(1).max(120),
  quantity: z.coerce.number().positive().max(100),
  grams: z.coerce.number().positive().max(10000),
  calories: z.coerce.number().min(0).max(10000),
  protein_g: z.coerce.number().min(0).max(1000),
  carbs_g: z.coerce.number().min(0).max(1000),
  fat_g: z.coerce.number().min(0).max(1000),
  fibre_g: z.coerce.number().min(0).max(500).default(0),
  source_type: z.enum(['verified_label', 'estimated_standard']).default('estimated_standard'),
});

const UpdateEntrySchema = z.object({
  action: z.literal('update_entry'),
  entry_id: z.string().uuid(),
  quantity: z.coerce.number().positive().max(100),
  grams: z.coerce.number().positive().max(10000),
  calories: z.coerce.number().min(0).max(10000),
  protein_g: z.coerce.number().min(0).max(1000),
  carbs_g: z.coerce.number().min(0).max(1000),
  fat_g: z.coerce.number().min(0).max(1000),
  fibre_g: z.coerce.number().min(0).max(500).default(0),
});

const MealActionSchema = z.discriminatedUnion('action', [
  LogEntrySchema,
  UpdateEntrySchema,
  z.object({
    action: z.literal('delete_entry'),
    entry_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('toggle_meal_favorite'),
    meal_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('convert_planned_to_logged'),
    meal_id: z.string().uuid(),
  }),
]);

export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date') ?? formatLocalDate();

  const [{ data: meals, error }, { data: prefs }] = await Promise.all([
    supabase
      .from('meals')
      .select('*, meal_entries(*)')
      .eq('user_id', user.id)
      .eq('meal_date', date)
      .order('created_at', { ascending: true }),
    supabase
      .from('user_preferences')
      .select('calorie_goal, protein_goal_g, carbs_goal_g, fat_goal_g, fibre_goal_g')
      .eq('user_id', user.id)
      .maybeSingle(),
  ]);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ meals: meals ?? [], targets: prefs });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = MealActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid meal payload', details: parsed.error.flatten() }, { status: 400 });
  }

  const input = parsed.data;

  if (input.action === 'log_entry') {
    // Find or create meal container for date + type + planned flag
    let { data: meal } = await supabase
      .from('meals')
      .select('id')
      .eq('user_id', user.id)
      .eq('meal_date', input.meal_date)
      .eq('meal_type', input.meal_type)
      .eq('is_planned', input.is_planned)
      .limit(1)
      .maybeSingle();

    if (!meal) {
      const { data: createdMeal, error: mealErr } = await supabase
        .from('meals')
        .insert({
          user_id: user.id,
          meal_date: input.meal_date,
          meal_type: input.meal_type,
          name: input.meal_name ?? input.meal_type.replace('_', ' '),
          is_planned: input.is_planned,
        })
        .select('id')
        .single();
      if (mealErr || !createdMeal) {
        return NextResponse.json({ error: mealErr?.message ?? 'Could not create meal' }, { status: 500 });
      }
      meal = createdMeal;
    }

    const { data: entry, error } = await supabase
      .from('meal_entries')
      .insert({
        meal_id: meal.id,
        food_item_id: input.food_item_id ?? null,
        user_id: user.id,
        food_name: input.food_name,
        quantity: input.quantity,
        grams: input.grams,
        calories: input.calories,
        protein_g: input.protein_g,
        carbs_g: input.carbs_g,
        fat_g: input.fat_g,
        fibre_g: input.fibre_g,
        source_type: input.source_type,
        logged_at: `${input.meal_date}T12:00:00.000Z`,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    if (!input.is_planned) {
      await evaluateAndUnlockAchievements(supabase, user.id);
    }

    return NextResponse.json({ entry }, { status: 201 });
  }

  if (input.action === 'update_entry') {
    const { data: entry, error } = await supabase
      .from('meal_entries')
      .update({
        quantity: input.quantity,
        grams: input.grams,
        calories: input.calories,
        protein_g: input.protein_g,
        carbs_g: input.carbs_g,
        fat_g: input.fat_g,
        fibre_g: input.fibre_g,
      })
      .eq('id', input.entry_id)
      .eq('user_id', user.id)
      .select()
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ entry });
  }

  if (input.action === 'delete_entry') {
    const { error } = await supabase
      .from('meal_entries')
      .delete()
      .eq('id', input.entry_id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (input.action === 'toggle_meal_favorite') {
    const { data: existing } = await supabase
      .from('meals')
      .select('is_favorite')
      .eq('id', input.meal_id)
      .eq('user_id', user.id)
      .single();
    if (!existing) return NextResponse.json({ error: 'Meal not found' }, { status: 404 });

    await supabase
      .from('meals')
      .update({ is_favorite: !existing.is_favorite })
      .eq('id', input.meal_id)
      .eq('user_id', user.id);

    return NextResponse.json({ is_favorite: !existing.is_favorite });
  }

  if (input.action === 'convert_planned_to_logged') {
    const { error } = await supabase
      .from('meals')
      .update({ is_planned: false })
      .eq('id', input.meal_id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
