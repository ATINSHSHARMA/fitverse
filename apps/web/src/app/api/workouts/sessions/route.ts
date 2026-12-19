import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { estimateOneRepMax } from '@/lib/fitness-math';
import { evaluateAndUnlockAchievements } from '@/lib/gamification';

const StartSessionSchema = z.object({
  workout_day_id: z.string().uuid().nullable().optional(),
  name: z.string().min(1).max(120),
});

const SessionActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('pause'),
    session_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('resume'),
    session_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('update_notes'),
    session_id: z.string().uuid(),
    notes: z.string().max(2000),
  }),
  z.object({
    action: z.literal('upsert_set'),
    session_id: z.string().uuid(),
    set_id: z.string().uuid().optional(),
    exercise_id: z.string().uuid(),
    set_number: z.coerce.number().int().min(1).max(50),
    reps: z.coerce.number().int().min(0).max(500),
    weight_kg: z.coerce.number().min(0).max(1000),
    rpe: z.coerce.number().min(1).max(10).nullable().optional(),
    is_warmup: z.boolean().default(false),
    completed: z.boolean().default(true),
  }),
  z.object({
    action: z.literal('delete_set'),
    session_id: z.string().uuid(),
    set_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('finish'),
    session_id: z.string().uuid(),
    notes: z.string().max(2000).optional(),
  }),
  z.object({
    action: z.literal('delete_session'),
    session_id: z.string().uuid(),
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
  const sessionId = searchParams.get('id');

  if (sessionId) {
    const { data: session, error } = await supabase
      .from('workout_sessions')
      .select('*, workout_sets(*, exercise:exercises(*))')
      .eq('id', sessionId)
      .eq('user_id', user.id)
      .single();

    if (error || !session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

    let dayExercises: unknown[] = [];
    if (session.workout_day_id) {
      const { data: wex } = await supabase
        .from('workout_exercises')
        .select('*, exercise:exercises(*)')
        .eq('workout_day_id', session.workout_day_id)
        .order('exercise_order', { ascending: true });
      dayExercises = wex ?? [];
    }

    return NextResponse.json({ session, dayExercises });
  }

  const { data, error } = await supabase
    .from('workout_sessions')
    .select('*, workout_sets(*, exercise:exercises(*))')
    .eq('user_id', user.id)
    .order('started_at', { ascending: false })
    .limit(50);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ sessions: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = StartSessionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid session start payload' }, { status: 400 });
  }

  const { data: session, error } = await supabase
    .from('workout_sessions')
    .insert({
      user_id: user.id,
      workout_day_id: parsed.data.workout_day_id ?? null,
      name: parsed.data.name,
      status: 'in_progress',
      started_at: new Date().toISOString(),
    })
    .select()
    .single();

  if (error || !session) {
    return NextResponse.json({ error: error?.message ?? 'Failed to start session' }, { status: 500 });
  }

  return NextResponse.json({ session }, { status: 201 });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = SessionActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid session action', details: parsed.error.flatten() }, { status: 400 });
  }

  const input = parsed.data;

  const { data: session } = await supabase
    .from('workout_sessions')
    .select('*')
    .eq('id', input.session_id)
    .eq('user_id', user.id)
    .single();

  if (!session) return NextResponse.json({ error: 'Session not found' }, { status: 404 });

  if (input.action === 'pause') {
    if (session.status !== 'in_progress') return NextResponse.json({ session });
    const { data: updated } = await supabase
      .from('workout_sessions')
      .update({ status: 'paused', paused_at: new Date().toISOString() })
      .eq('id', session.id)
      .eq('user_id', user.id)
      .select()
      .single();
    return NextResponse.json({ session: updated });
  }

  if (input.action === 'resume') {
    let extraPaused = 0;
    if (session.paused_at) {
      extraPaused = Math.max(0, Math.floor((Date.now() - new Date(session.paused_at).getTime()) / 1000));
    }
    const { data: updated } = await supabase
      .from('workout_sessions')
      .update({
        status: 'in_progress',
        paused_at: null,
        total_paused_sec: (session.total_paused_sec ?? 0) + extraPaused,
      })
      .eq('id', session.id)
      .eq('user_id', user.id)
      .select()
      .single();
    return NextResponse.json({ session: updated });
  }

  if (input.action === 'update_notes') {
    const { error } = await supabase
      .from('workout_sessions')
      .update({ notes: input.notes })
      .eq('id', session.id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (input.action === 'upsert_set') {
    const payload = {
      session_id: session.id,
      exercise_id: input.exercise_id,
      user_id: user.id,
      set_number: input.set_number,
      reps: input.reps,
      weight_kg: input.weight_kg,
      rpe: input.rpe ?? null,
      is_warmup: input.is_warmup,
      completed: input.completed,
    };

    if (input.set_id) {
      const { data: updatedSet, error } = await supabase
        .from('workout_sets')
        .update(payload)
        .eq('id', input.set_id)
        .eq('user_id', user.id)
        .select('*, exercise:exercises(*)')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ set: updatedSet });
    } else {
      const { data: createdSet, error } = await supabase
        .from('workout_sets')
        .insert(payload)
        .select('*, exercise:exercises(*)')
        .single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ set: createdSet }, { status: 201 });
    }
  }

  if (input.action === 'delete_set') {
    const { error } = await supabase
      .from('workout_sets')
      .delete()
      .eq('id', input.set_id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (input.action === 'delete_session') {
    const { error } = await supabase
      .from('workout_sessions')
      .delete()
      .eq('id', session.id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (input.action === 'finish') {
    const now = new Date();
    let extraPaused = 0;
    if (session.status === 'paused' && session.paused_at) {
      extraPaused = Math.max(0, Math.floor((now.getTime() - new Date(session.paused_at).getTime()) / 1000));
    }
    const totalPaused = (session.total_paused_sec ?? 0) + extraPaused;
    const rawDuration = Math.floor((now.getTime() - new Date(session.started_at).getTime()) / 1000);
    const durationSec = Math.max(60, rawDuration - totalPaused);

    const { data: sets } = await supabase
      .from('workout_sets')
      .select('*, exercise:exercises(name)')
      .eq('session_id', session.id)
      .eq('user_id', user.id);

    const completedWorkingSets = (sets ?? []).filter((s) => s.completed && !s.is_warmup);
    const totalSets = completedWorkingSets.length;
    const totalReps = completedWorkingSets.reduce((acc, s) => acc + s.reps, 0);
    const totalVolume = completedWorkingSets.reduce(
      (acc, s) => acc + Number(s.weight_kg) * s.reps,
      0
    );

    // Check and update Personal Records
    const newPrExercises: string[] = [];
    const byExercise = new Map<string, typeof completedWorkingSets>();
    for (const s of completedWorkingSets) {
      const arr = byExercise.get(s.exercise_id) ?? [];
      arr.push(s);
      byExercise.set(s.exercise_id, arr);
    }

    for (const [exerciseId, exSets] of byExercise.entries()) {
      const bestSet = exSets.reduce((best, curr) => {
        const curr1RM = estimateOneRepMax(Number(curr.weight_kg), curr.reps);
        const best1RM = estimateOneRepMax(Number(best.weight_kg), best.reps);
        return curr1RM > best1RM ? curr : best;
      }, exSets[0]);

      const est1RM = estimateOneRepMax(Number(bestSet.weight_kg), bestSet.reps);
      const { data: existingPr } = await supabase
        .from('personal_records')
        .select('*')
        .eq('user_id', user.id)
        .eq('exercise_id', exerciseId)
        .maybeSingle();

      if (
        !existingPr ||
        est1RM > Number(existingPr.estimated_1rm_kg) ||
        Number(bestSet.weight_kg) > Number(existingPr.max_weight_kg)
      ) {
        await supabase.from('personal_records').upsert(
          {
            user_id: user.id,
            exercise_id: exerciseId,
            session_id: session.id,
            max_weight_kg: Math.max(Number(bestSet.weight_kg), Number(existingPr?.max_weight_kg ?? 0)),
            max_reps: Math.max(bestSet.reps, existingPr?.max_reps ?? 0),
            estimated_1rm_kg: Math.max(est1RM, Number(existingPr?.estimated_1rm_kg ?? 0)),
            achieved_at: now.toISOString(),
          },
          { onConflict: 'user_id,exercise_id' }
        );

        await supabase
          .from('workout_sets')
          .update({ is_pr: true })
          .eq('id', bestSet.id)
          .eq('user_id', user.id);

        const exName = (bestSet.exercise as { name?: string } | null)?.name ?? 'Exercise';
        newPrExercises.push(exName);
      }
    }

    if (newPrExercises.length > 0) {
      await supabase.from('notifications').insert({
        user_id: user.id,
        title: `New Personal Record${newPrExercises.length > 1 ? 's' : ''}!`,
        body: `You set a new PR on ${newPrExercises.join(', ')}.`,
        type: 'pr',
        action_url: '/workout/history',
      });
    }

    const { data: finished, error } = await supabase
      .from('workout_sessions')
      .update({
        status: 'completed',
        completed_at: now.toISOString(),
        paused_at: null,
        total_paused_sec: totalPaused,
        duration_sec: durationSec,
        total_sets: totalSets,
        total_reps: totalReps,
        total_volume_kg: Number(totalVolume.toFixed(2)),
        notes: input.notes ?? session.notes,
      })
      .eq('id', session.id)
      .eq('user_id', user.id)
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    const unlocked = await evaluateAndUnlockAchievements(supabase, user.id);

    return NextResponse.json({
      session: finished,
      newPrs: newPrExercises,
      unlockedAchievements: unlocked,
    });
  }

  return NextResponse.json({ error: 'Invalid action' }, { status: 400 });
}
