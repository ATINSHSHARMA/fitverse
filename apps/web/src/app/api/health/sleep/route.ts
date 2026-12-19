import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { formatLocalDate } from '@/lib/utils';
import { evaluateAndUnlockAchievements } from '@/lib/gamification';

const SleepSchema = z.object({
  sleep_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default(formatLocalDate()),
  bedtime: z.string().min(1),
  wake_time: z.string().min(1),
  quality_rating: z.coerce.number().int().min(1).max(5).optional(),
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
      .from('sleep_logs')
      .select('*')
      .eq('user_id', user.id)
      .order('sleep_date', { ascending: false })
      .limit(30),
    supabase
      .from('user_preferences')
      .select('sleep_goal_hours')
      .eq('user_id', user.id)
      .maybeSingle(),
  ]);

  return NextResponse.json({ logs: logs ?? [], sleepGoalHours: prefs?.sleep_goal_hours ?? 8 });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = SleepSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid sleep log payload' }, { status: 400 });
  }

  const start = new Date(parsed.data.bedtime);
  const end = new Date(parsed.data.wake_time);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    return NextResponse.json({ error: 'Invalid bedtime or wake time' }, { status: 400 });
  }

  let diffMin = Math.round((end.getTime() - start.getTime()) / 60000);
  if (diffMin <= 0) diffMin += 24 * 60;
  if (diffMin <= 0 || diffMin > 1440) {
    return NextResponse.json({ error: 'Sleep duration must be between 1 min and 24 hours' }, { status: 400 });
  }

  const { data, error } = await supabase
    .from('sleep_logs')
    .insert({
      user_id: user.id,
      sleep_date: parsed.data.sleep_date,
      bedtime: start.toISOString(),
      wake_time: end.toISOString(),
      duration_minutes: diffMin,
      quality_rating: parsed.data.quality_rating ?? null,
      notes: parsed.data.notes,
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

  await supabase.from('sleep_logs').delete().eq('id', id).eq('user_id', user.id);
  return NextResponse.json({ success: true });
}
