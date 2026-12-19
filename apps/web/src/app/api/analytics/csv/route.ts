import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

function csvEscape(val: unknown): string {
  const s = String(val ?? '');
  if (s.includes(',') || s.includes('"') || s.includes('\n')) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: sessions }, { data: weights }, { data: meals }, { data: water }, { data: sleep }] =
    await Promise.all([
      supabase
        .from('workout_sessions')
        .select('started_at, name, status, duration_sec, total_sets, total_reps, total_volume_kg')
        .eq('user_id', user.id)
        .order('started_at', { ascending: false }),
      supabase
        .from('weight_logs')
        .select('logged_date, weight_kg, bmi, body_fat_pct')
        .eq('user_id', user.id)
        .order('logged_date', { ascending: false }),
      supabase
        .from('meal_entries')
        .select('logged_at, food_name, grams, calories, protein_g, carbs_g, fat_g, source_type')
        .eq('user_id', user.id)
        .order('logged_at', { ascending: false }),
      supabase
        .from('water_logs')
        .select('logged_date, amount_ml')
        .eq('user_id', user.id)
        .order('logged_date', { ascending: false }),
      supabase
        .from('sleep_logs')
        .select('sleep_date, duration_minutes, quality_rating')
        .eq('user_id', user.id)
        .order('sleep_date', { ascending: false }),
    ]);

  const rows: string[] = ['record_type,date,label,metric_1,metric_2,metric_3,metric_4'];

  for (const s of sessions ?? []) {
    rows.push(
      ['workout', s.started_at.slice(0, 10), s.name, `${Math.round(s.duration_sec / 60)}m`, `${s.total_sets} sets`, `${s.total_volume_kg} kg`, s.status]
        .map(csvEscape)
        .join(',')
    );
  }
  for (const w of weights ?? []) {
    rows.push(
      ['weight', w.logged_date, 'Body Weight', `${w.weight_kg} kg`, `BMI ${w.bmi ?? ''}`, `${w.body_fat_pct ?? ''}%`, '']
        .map(csvEscape)
        .join(',')
    );
  }
  for (const m of meals ?? []) {
    rows.push(
      ['nutrition', m.logged_at.slice(0, 10), m.food_name, `${m.calories} kcal`, `P:${m.protein_g}g`, `C:${m.carbs_g}g`, m.source_type]
        .map(csvEscape)
        .join(',')
    );
  }
  for (const h of water ?? []) {
    rows.push(['water', h.logged_date, 'Hydration', `${h.amount_ml} ml`, '', '', ''].map(csvEscape).join(','));
  }
  for (const sl of sleep ?? []) {
    rows.push(
      ['sleep', sl.sleep_date, 'Sleep', `${(sl.duration_minutes / 60).toFixed(1)}h`, `Quality:${sl.quality_rating ?? ''}`, '', '']
        .map(csvEscape)
        .join(',')
    );
  }

  return new NextResponse(rows.join('\n'), {
    status: 200,
    headers: {
      'Content-Type': 'text/csv; charset=utf-8',
      'Content-Disposition': 'attachment; filename="fitverse-export.csv"',
    },
  });
}
