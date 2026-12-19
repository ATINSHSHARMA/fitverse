import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { estimateActivityCalories } from '@/lib/fitness-math';
import { formatLocalDate } from '@/lib/utils';

const ActivitySchema = z.object({
  activity_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default(formatLocalDate()),
  activity_type: z.enum(['steps', 'walking', 'running', 'cycling', 'other']),
  steps: z.coerce.number().int().min(0).max(200000).default(0),
  duration_minutes: z.coerce.number().int().min(0).max(1440).default(0),
  distance_km: z.coerce.number().min(0).max(500).default(0),
  calories_burned_est: z.coerce.number().int().min(0).max(10000).optional(),
  notes: z.string().max(300).default(''),
});

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: logs }, { data: prefs }] = await Promise.all([
    supabase
      .from('activity_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('activity_date', { ascending: false })
      .limit(30),
    supabase.from('user_preferences').select('step_goal').eq('user_id', user.id).maybeSingle(),
  ]);

  return NextResponse.json({ logs: logs ?? [], stepGoal: prefs?.step_goal ?? 8000 });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = ActivitySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid activity payload' }, { status: 400 });
  }

  const { data: profile } = await supabase
    .from('profiles')
    .select('current_weight_kg')
    .eq('id', user.id)
    .maybeSingle();

  const weightKg = Number(profile?.current_weight_kg ?? 70);
  const caloriesEst =
    parsed.data.calories_burned_est ??
    estimateActivityCalories(
      parsed.data.activity_type,
      parsed.data.duration_minutes,
      parsed.data.steps,
      weightKg
    );

  const { data, error } = await supabase
    .from('activity_logs')
    .insert({
      user_id: user.id,
      activity_date: parsed.data.activity_date,
      activity_type: parsed.data.activity_type,
      steps: parsed.data.steps,
      duration_minutes: parsed.data.duration_minutes,
      distance_km: parsed.data.distance_km,
      calories_burned_est: caloriesEst,
      source: 'manual',
      notes: parsed.data.notes,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ log: data }, { status: 201 });
}

export async function DELETE(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Missing id' }, { status: 400 });

  await supabase.from('activity_logs').delete().eq('id', id).eq('user_id', user.id);
  return NextResponse.json({ success: true });
}
