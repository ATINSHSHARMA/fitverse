import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { formatLocalDate } from '@/lib/utils';
import { evaluateAndUnlockAchievements } from '@/lib/gamification';

const WaterSchema = z.object({
  amount_ml: z.coerce.number().int().min(50).max(5000),
  logged_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const date = searchParams.get('date') ?? formatLocalDate();

  const [{ data: logs }, { data: history }] = await Promise.all([
    supabase
      .from('water_logs')
      .select('*')
      .eq('user_id', user.id)
      .eq('logged_date', date)
      .order('logged_at', { ascending: false }),
    supabase
      .from('water_logs')
      .select('logged_date, amount_ml')
      .eq('user_id', user.id)
      .gte('logged_date', formatLocalDate(new Date(Date.now() - 13 * 86400000)))
      .order('logged_date', { ascending: true }),
  ]);

  return NextResponse.json({ logs: logs ?? [], history: history ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = WaterSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid water amount (50–5000 ml)' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('water_logs')
    .insert({
      user_id: user.id,
      amount_ml: parsed.data.amount_ml,
      logged_date: parsed.data.logged_date ?? formatLocalDate(),
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await evaluateAndUnlockAchievements(supabase, user.id);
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

  const { error } = await supabase.from('water_logs').delete().eq('id', id).eq('user_id', user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
