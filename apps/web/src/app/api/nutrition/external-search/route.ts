import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const q = (searchParams.get('q') || '').trim();
  if (q.length < 2) {
    return NextResponse.json({ error: 'Search query must be at least 2 characters' }, { status: 400 });
  }

  const results: Array<Record<string, unknown>> = [];

  // Query USDA FoodData Central when configured (or DEMO_KEY with low rate limit)
  const usdaKey = process.env.USDA_FDC_API_KEY || 'DEMO_KEY';
  try {
    const usdaRes = await fetch(
      `https://api.nal.usda.gov/fdc/v1/foods/search?api_key=${encodeURIComponent(usdaKey)}&query=${encodeURIComponent(q)}&pageSize=6`,
      { signal: AbortSignal.timeout(5000) }
    );
    if (usdaRes.ok) {
      const usdaData = await usdaRes.json();
      for (const item of usdaData.foods ?? []) {
        const nutrients = (item.foodNutrients ?? []) as Array<{ nutrientName?: string; value?: number }>;
        const findVal = (name: string) =>
          nutrients.find((n) => n.nutrientName?.toLowerCase().includes(name))?.value ?? 0;
        results.push({
          id: `usda-${item.fdcId}`,
          name: item.description,
          brand_or_region: item.brandOwner || 'USDA FoodData Central',
          serving_size_g: 100,
          serving_label: '100g (USDA Ref)',
          calories: Math.round(findVal('energy')),
          protein_g: Number(findVal('protein').toFixed(1)),
          carbs_g: Number(findVal('carbohydrate').toFixed(1)),
          fat_g: Number(findVal('total lipid').toFixed(1)),
          fibre_g: Number(findVal('fiber').toFixed(1)),
          source_type: 'verified_label',
          external_source: 'usda_fdc',
        });
      }
    }
  } catch {
    // Graceful fallback if USDA is rate-limited or offline
  }

  // Query Open Food Facts search
  try {
    const offRes = await fetch(
      `https://world.openfoodfacts.org/cgi/search.pl?search_terms=${encodeURIComponent(q)}&search_simple=1&action=process&json=1&page_size=6`,
      {
        headers: { 'User-Agent': 'FITVERSE/2.0 (fitness-tracker)' },
        signal: AbortSignal.timeout(5000),
      }
    );
    if (offRes.ok) {
      const offData = await offRes.json();
      for (const p of offData.products ?? []) {
        if (!p.product_name) continue;
        const nut = p.nutriments || {};
        results.push({
          id: `off-${p.code || Math.random()}`,
          name: p.product_name,
          brand_or_region: p.brands || 'Open Food Facts',
          serving_size_g: 100,
          serving_label: p.serving_size || '100g',
          calories: Math.round(Number(nut['energy-kcal_100g'] ?? 0)),
          protein_g: Number(Number(nut.proteins_100g ?? 0).toFixed(1)),
          carbs_g: Number(Number(nut.carbohydrates_100g ?? 0).toFixed(1)),
          fat_g: Number(Number(nut.fat_100g ?? 0).toFixed(1)),
          fibre_g: Number(Number(nut.fiber_100g ?? 0).toFixed(1)),
          source_type: 'verified_label',
          external_source: 'open_food_facts',
          barcode: p.code ?? null,
        });
      }
    }
  } catch {
    // Graceful fallback
  }

  return NextResponse.json({ results });
}
