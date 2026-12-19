import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';

const CreateExerciseSchema = z.object({
  name: z.string().min(2).max(100),
  muscle_group: z.enum([
    'chest',
    'back',
    'shoulders',
    'biceps',
    'triceps',
    'legs',
    'glutes',
    'core',
    'cardio',
    'full_body',
  ]),
  secondary_muscles: z.array(z.string()).default([]),
  equipment: z.string().min(1).max(60),
  difficulty: z.enum(['beginner', 'intermediate', 'advanced']),
  instructions: z.array(z.string()).default([]),
  default_sets: z.coerce.number().int().min(1).max(20).default(3),
  default_reps: z.string().min(1).max(30).default('10-12'),
  default_rest_sec: z.coerce.number().int().min(15).max(600).default(90),
});

export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const muscle = searchParams.get('muscle');
  const q = searchParams.get('q');

  let query = supabase
    .from('exercises')
    .select('*')
    .or(`user_id.is.null,user_id.eq.${user.id}`)
    .order('name', { ascending: true });

  if (muscle && muscle !== 'all') {
    query = query.eq('muscle_group', muscle);
  }
  if (q && q.trim()) {
    query = query.ilike('name', `%${q.trim()}%`);
  }

  const { data, error } = await query;
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ exercises: data ?? [] });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = CreateExerciseSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid exercise input', details: parsed.error.flatten() }, { status: 400 });
  }

  const slug =
    parsed.data.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '') +
    '-' +
    Date.now().toString(36);

  const { data, error } = await supabase
    .from('exercises')
    .insert({
      user_id: user.id,
      slug,
      is_custom: true,
      ...parsed.data,
    })
    .select()
    .single();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ exercise: data }, { status: 201 });
}
