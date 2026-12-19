import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const PlanActionSchema = z.discriminatedUnion('action', [
  z.object({
    action: z.literal('create_plan'),
    name: z.string().min(2).max(100),
    description: z.string().max(400).default(''),
    split_type: z.enum(['push_pull_legs', 'upper_lower', 'bro_split', 'full_body', 'beginner', 'custom']).default('custom'),
    difficulty: z.enum(['beginner', 'intermediate', 'advanced']).default('intermediate'),
    days_per_week: z.coerce.number().int().min(1).max(7).default(4),
    day_name: z.string().min(1).max(80).default('Day 1'),
    focus_area: z.string().max(100).default('Full Body'),
  }),
  z.object({
    action: z.literal('clone_plan'),
    plan_id: z.string().uuid(),
    activate: z.boolean().default(true),
  }),
  z.object({
    action: z.literal('activate_plan'),
    plan_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('update_plan'),
    plan_id: z.string().uuid(),
    name: z.string().min(2).max(100),
    description: z.string().max(400).default(''),
  }),
  z.object({
    action: z.literal('delete_plan'),
    plan_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('add_day'),
    plan_id: z.string().uuid(),
    name: z.string().min(1).max(80),
    focus_area: z.string().max(100).default(''),
  }),
  z.object({
    action: z.literal('add_exercise_to_day'),
    workout_day_id: z.string().uuid(),
    exercise_id: z.string().uuid(),
    target_sets: z.coerce.number().int().min(1).max(20).default(3),
    target_reps: z.string().min(1).max(30).default('8-12'),
    rest_sec: z.coerce.number().int().min(15).max(600).default(90),
  }),
  z.object({
    action: z.literal('remove_exercise_from_day'),
    workout_exercise_id: z.string().uuid(),
  }),
  z.object({
    action: z.literal('reorder_day_exercises'),
    workout_day_id: z.string().uuid(),
    ordered_ids: z.array(z.string().uuid()).min(1),
  }),
  z.object({
    action: z.literal('update_day_exercise'),
    workout_exercise_id: z.string().uuid(),
    target_sets: z.coerce.number().int().min(1).max(20),
    target_reps: z.string().min(1).max(30),
    rest_sec: z.coerce.number().int().min(15).max(600),
  }),
]);

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { data, error } = await supabase
    .from('workout_plans')
    .select(
      '*, workout_days(*, workout_exercises(*, exercise:exercises(*)))'
    )
    .or(`user_id.is.null,user_id.eq.${user.id}`)
    .order('created_at', { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  // Sort nested days and exercises deterministically
  const plans = (data ?? []).map((plan) => ({
    ...plan,
    workout_days: (plan.workout_days ?? [])
      .sort((a: { day_order: number }, b: { day_order: number }) => a.day_order - b.day_order)
      .map((day: { workout_exercises?: Array<{ exercise_order: number }> }) => ({
        ...day,
        workout_exercises: (day.workout_exercises ?? []).sort(
          (a, b) => a.exercise_order - b.exercise_order
        ),
      })),
  }));

  return NextResponse.json({ plans });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = PlanActionSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid workout plan payload', details: parsed.error.flatten() }, { status: 400 });
  }

  const input = parsed.data;

  if (input.action === 'create_plan') {
    const { data: plan, error } = await supabase
      .from('workout_plans')
      .insert({
        user_id: user.id,
        name: input.name,
        description: input.description,
        split_type: input.split_type,
        difficulty: input.difficulty,
        days_per_week: input.days_per_week,
        is_template: false,
        is_active: true,
      })
      .select()
      .single();

    if (error || !plan) return NextResponse.json({ error: error?.message ?? 'Failed to create plan' }, { status: 500 });

    await supabase
      .from('workout_plans')
      .update({ is_active: false })
      .eq('user_id', user.id)
      .neq('id', plan.id);

    await supabase.from('workout_days').insert({
      plan_id: plan.id,
      user_id: user.id,
      name: input.day_name,
      day_order: 1,
      focus_area: input.focus_area,
    });

    return NextResponse.json({ plan }, { status: 201 });
  }

  if (input.action === 'clone_plan') {
    const { data: source } = await supabase
      .from('workout_plans')
      .select('*, workout_days(*, workout_exercises(*))')
      .eq('id', input.plan_id)
      .single();

    if (!source) return NextResponse.json({ error: 'Source plan not found' }, { status: 404 });

    if (input.activate) {
      await supabase.from('workout_plans').update({ is_active: false }).eq('user_id', user.id);
    }

    const cloneName = source.user_id === user.id ? `${source.name} (Copy)` : source.name;
    const { data: cloned, error } = await supabase
      .from('workout_plans')
      .insert({
        user_id: user.id,
        name: cloneName,
        description: source.description,
        split_type: source.split_type,
        difficulty: source.difficulty,
        days_per_week: source.days_per_week,
        is_template: false,
        is_active: input.activate,
      })
      .select()
      .single();

    if (error || !cloned) return NextResponse.json({ error: error?.message ?? 'Clone failed' }, { status: 500 });

    for (const day of source.workout_days ?? []) {
      const { data: newDay } = await supabase
        .from('workout_days')
        .insert({
          plan_id: cloned.id,
          user_id: user.id,
          name: day.name,
          day_order: day.day_order,
          focus_area: day.focus_area,
          notes: day.notes ?? '',
        })
        .select()
        .single();

      if (newDay && (day.workout_exercises?.length ?? 0) > 0) {
        await supabase.from('workout_exercises').insert(
          day.workout_exercises.map((ex: {
            exercise_id: string;
            exercise_order: number;
            target_sets: number;
            target_reps: string;
            target_weight_kg: number | null;
            rest_sec: number;
            notes: string;
          }) => ({
            workout_day_id: newDay.id,
            exercise_id: ex.exercise_id,
            user_id: user.id,
            exercise_order: ex.exercise_order,
            target_sets: ex.target_sets,
            target_reps: ex.target_reps,
            target_weight_kg: ex.target_weight_kg,
            rest_sec: ex.rest_sec,
            notes: ex.notes ?? '',
          }))
        );
      }
    }

    return NextResponse.json({ plan: cloned }, { status: 201 });
  }

  if (input.action === 'activate_plan') {
    await supabase.from('workout_plans').update({ is_active: false }).eq('user_id', user.id);
    const { error } = await supabase
      .from('workout_plans')
      .update({ is_active: true })
      .eq('id', input.plan_id)
      .eq('user_id', user.id);

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (input.action === 'update_plan') {
    const { error } = await supabase
      .from('workout_plans')
      .update({ name: input.name, description: input.description })
      .eq('id', input.plan_id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (input.action === 'delete_plan') {
    const { error } = await supabase
      .from('workout_plans')
      .delete()
      .eq('id', input.plan_id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (input.action === 'add_day') {
    const { count } = await supabase
      .from('workout_days')
      .select('id', { count: 'exact', head: true })
      .eq('plan_id', input.plan_id)
      .eq('user_id', user.id);

    const { data, error } = await supabase
      .from('workout_days')
      .insert({
        plan_id: input.plan_id,
        user_id: user.id,
        name: input.name,
        focus_area: input.focus_area,
        day_order: (count ?? 0) + 1,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ day: data }, { status: 201 });
  }

  if (input.action === 'add_exercise_to_day') {
    const { count } = await supabase
      .from('workout_exercises')
      .select('id', { count: 'exact', head: true })
      .eq('workout_day_id', input.workout_day_id)
      .eq('user_id', user.id);

    const { data, error } = await supabase
      .from('workout_exercises')
      .insert({
        workout_day_id: input.workout_day_id,
        exercise_id: input.exercise_id,
        user_id: user.id,
        exercise_order: (count ?? 0) + 1,
        target_sets: input.target_sets,
        target_reps: input.target_reps,
        rest_sec: input.rest_sec,
      })
      .select('*, exercise:exercises(*)')
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ workout_exercise: data }, { status: 201 });
  }

  if (input.action === 'remove_exercise_from_day') {
    const { error } = await supabase
      .from('workout_exercises')
      .delete()
      .eq('id', input.workout_exercise_id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (input.action === 'reorder_day_exercises') {
    await Promise.all(
      input.ordered_ids.map((id, idx) =>
        supabase
          .from('workout_exercises')
          .update({ exercise_order: idx + 1 })
          .eq('id', id)
          .eq('workout_day_id', input.workout_day_id)
          .eq('user_id', user.id)
      )
    );
    return NextResponse.json({ success: true });
  }

  if (input.action === 'update_day_exercise') {
    const { error } = await supabase
      .from('workout_exercises')
      .update({
        target_sets: input.target_sets,
        target_reps: input.target_reps,
        rest_sec: input.rest_sec,
      })
      .eq('id', input.workout_exercise_id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
