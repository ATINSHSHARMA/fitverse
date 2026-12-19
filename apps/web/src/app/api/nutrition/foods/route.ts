import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const FoodCreateSchema = z.object({
  name: z.string().min(2).max(120),
  brand_or_region: z.string().max(100).default('Custom'),
  category: z.string().max(60).default('general'),
  serving_size_g: z.coerce.number().positive().max(5000),
  serving_label: z.string().min(1).max(80),
  calories: z.coerce.number().min(0).max(5000),
  protein_g: z.coerce.number().min(0).max(500),
  carbs_g: z.coerce.number().min(0).max(500),
  fat_g: z.coerce.number().min(0).max(500),
  fibre_g: z.coerce.number().min(0).max(200).default(0),
  source_type: z.enum(['verified_label', 'estimated_standard']).default('estimated_standard'),
  is_indian_food: z.boolean().default(true),
  is_recipe: z.boolean().default(false),
  recipe_ingredients: z
    .array(z.object({ name: z.string().min(1), grams: z.coerce.number().positive() }))
    .optional(),
});

const FavoriteToggleSchema = z.object({
  food_item_id: z.string().uuid(),
});

export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = searchParams.get('q');
  const indianOnly = searchParams.get('indian') === 'true';

  let query = supabase
    .from('food_items')
    .select('*')
    .or(`user_id.is.null,user_id.eq.${user.id}`)
    .order('is_indian_food', { ascending: false })
    .order('name', { ascending: true });

  if (indianOnly) {
    query = query.eq('is_indian_food', true);
  }
  if (q && q.trim()) {
    query = query.ilike('name', `%${q.trim()}%`);
  }

  const [{ data: foods, error }, { data: favs }] = await Promise.all([
    query,
    supabase.from('favorite_foods').select('food_item_id').eq('user_id', user.id),
  ]);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const favIds = new Set((favs ?? []).map((f) => f.food_item_id));
  return NextResponse.json({
    foods: (foods ?? []).map((f) => ({ ...f, is_favorite: favIds.has(f.id) })),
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

  if (body.action === 'toggle_favorite') {
    const parsedFav = FavoriteToggleSchema.safeParse(body);
    if (!parsedFav.success) return NextResponse.json({ error: 'Invalid food id' }, { status: 400 });

    const { data: existing } = await supabase
      .from('favorite_foods')
      .select('food_item_id')
      .eq('user_id', user.id)
      .eq('food_item_id', parsedFav.data.food_item_id)
      .maybeSingle();

    if (existing) {
      await supabase
        .from('favorite_foods')
        .delete()
        .eq('user_id', user.id)
        .eq('food_item_id', parsedFav.data.food_item_id);
      return NextResponse.json({ is_favorite: false });
    } else {
      await supabase.from('favorite_foods').insert({
        user_id: user.id,
        food_item_id: parsedFav.data.food_item_id,
      });
      return NextResponse.json({ is_favorite: true });
    }
  }

  const parsed = FoodCreateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid food item', details: parsed.error.flatten() }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('food_items')
    .insert({
      user_id: user.id,
      ...parsed.data,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ food: { ...data, is_favorite: false } }, { status: 201 });
}
