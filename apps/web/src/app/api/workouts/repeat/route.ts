import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const RepeatSchema = z.object({
  source_session_id: z.string().uuid(),
});

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = RepeatSchema.safeParse(body);
  if (!parsed.success) return NextResponse.json({ error: 'Invalid session id' }, { status: 400 });

  const { data: source } = await supabase
    .from('workout_sessions')
    .select('*, workout_sets(*)')
    .eq('id', parsed.data.source_session_id)
    .eq('user_id', user.id)
    .single();

  if (!source) return NextResponse.json({ error: 'Source workout not found' }, { status: 404 });

  const { data: newSession, error } = await supabase
    .from('workout_sessions')
    .insert({
      user_id: user.id,
      workout_day_id: source.workout_day_id,
      name: `${source.name} (Repeat)`,
      status: 'in_progress',
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error || !newSession) {
    return NextResponse.json({ error: error?.message ?? 'Could not repeat workout' }, { status: 500 });
  }

  const oldSets = (source.workout_sets ?? []) as Array<{
    exercise_id: string;
    set_number: number;
    reps: number;
    weight_kg: number;
    is_warmup: boolean;
  }>;

  if (oldSets.length > 0) {
    await supabase.from('workout_sets').insert(
      oldSets.map((s) => ({
        session_id: newSession.id,
        exercise_id: s.exercise_id,
        user_id: user.id,
        set_number: s.set_number,
        reps: s.reps,
        weight_kg: s.weight_kg,
        is_warmup: s.is_warmup,
        completed: false,
      }))
    );
  }

  return NextResponse.json({ session: newSession }, { status: 201 });
}
