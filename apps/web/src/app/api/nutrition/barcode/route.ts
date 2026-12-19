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
  const code = (searchParams.get('code') || '').replace(/[^0-9A-Za-z-]/g, '').trim();
  if (!code) return NextResponse.json({ error: 'Barcode is required' }, { status: 400 });

  // 1. Check local food_items first
  const { data: local } = await supabase
    .from('food_items')
    .select('*')
    .eq('barcode', code)
    .or(`user_id.is.null,user_id.eq.${user.id}`)
    .limit(1)
    .maybeSingle();

  if (local) {
    return NextResponse.json({ source: 'local', product: local });
  }

  // 2. Query Open Food Facts v2 API (real external nutrition label data)
  try {
    const res = await fetch(`https://world.openfoodfacts.org/api/v2/product/${encodeURIComponent(code)}.json`, {
      headers: { 'User-Agent': 'FITVERSE/2.0 (fitness-tracker)' },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) {
      return NextResponse.json({ error: 'Barcode lookup unavailable' }, { status: 502 });
    }
    const json = await res.json();
    if (json.status !== 1 || !json.product) {
      return NextResponse.json({ error: 'Product not found for barcode' }, { status: 404 });
    }

    const p = json.product;
    const nut = p.nutriments || {};
    const product = {
      name: p.product_name || p.generic_name || `Product ${code}`,
      brand_or_region: p.brands || 'Open Food Facts',
      serving_size_g: 100,
      serving_label: p.serving_size || '100g',
      calories: Math.round(Number(nut['energy-kcal_100g'] ?? nut['energy-kcal'] ?? 0)),
      protein_g: Number((Number(nut.proteins_100g ?? 0)).toFixed(1)),
      carbs_g: Number((Number(nut.carbohydrates_100g ?? 0)).toFixed(1)),
      fat_g: Number((Number(nut.fat_100g ?? 0)).toFixed(1)),
      fibre_g: Number((Number(nut.fiber_100g ?? 0)).toFixed(1)),
      source_type: 'verified_label',
      external_source: 'open_food_facts',
      barcode: code,
    };

    return NextResponse.json({ source: 'open_food_facts', product });
  } catch {
    return NextResponse.json({ error: 'Barcode lookup timed out or failed' }, { status: 504 });
  }
}
