import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { calculateBMI } from '@/lib/fitness-math';
import { formatLocalDate } from '@/lib/utils';

const WeightLogSchema = z.object({
  action: z.literal('log_weight'),
  weight_kg: z.coerce.number().min(25).max(350),
  body_fat_pct: z.coerce.number().min(2).max(70).nullable().optional(),
  logged_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default(formatLocalDate()),
  notes: z.string().max(400).default(''),
});

const MeasurementSchema = z.object({
  action: z.literal('log_measurement'),
  measured_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).default(formatLocalDate()),
  chest_cm: z.coerce.number().min(30).max(250).nullable().optional(),
  waist_cm: z.coerce.number().min(30).max(250).nullable().optional(),
  hip_cm: z.coerce.number().min(30).max(250).nullable().optional(),
  arm_cm: z.coerce.number().min(10).max(100).nullable().optional(),
  thigh_cm: z.coerce.number().min(20).max(150).nullable().optional(),
  neck_cm: z.coerce.number().min(20).max(80).nullable().optional(),
  notes: z.string().max(400).default(''),
});

const DeleteProgressSchema = z.object({
  action: z.enum(['delete_weight', 'delete_measurement']),
  id: z.string().uuid(),
});

const ProgressSchema = z.discriminatedUnion('action', [
  WeightLogSchema,
  MeasurementSchema,
  DeleteProgressSchema,
]);

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: profile }, { data: weights }, { data: measurements }, { data: photos }] =
    await Promise.all([
      supabase
        .from('profiles')
        .select('age, date_of_birth, height_cm, current_weight_kg, target_weight_kg')
        .eq('id', user.id)
        .single(),
      supabase
        .from('weight_logs')
        .select('*')
        .eq('user_id', user.id)
        .order('logged_date', { ascending: true }),
      supabase
        .from('body_measurements')
        .select('*')
        .eq('user_id', user.id)
        .order('measured_date', { ascending: false }),
      supabase
        .from('progress_photos')
        .select('*')
        .eq('user_id', user.id)
        .order('photo_date', { ascending: false }),
    ]);

  // Generate 1-hour private signed URLs for user's progress photos
  const photosWithSigned = await Promise.all(
    (photos ?? []).map(async (p) => {
      const { data: signed } = await supabase.storage
        .from('progress-photos')
        .createSignedUrl(p.storage_path, 3600);
      return { ...p, signed_url: signed?.signedUrl ?? null };
    })
  );

  return NextResponse.json({
    profile,
    weights: weights ?? [],
    measurements: measurements ?? [],
    photos: photosWithSigned,
  });
}

export async function POST(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = ProgressSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid progress payload', details: parsed.error.flatten() }, { status: 400 });
  }

  const input = parsed.data;

  if (input.action === 'log_weight') {
    const { data: profile } = await supabase
      .from('profiles')
      .select('height_cm')
      .eq('id', user.id)
      .single();

    const bmi = profile?.height_cm ? calculateBMI(input.weight_kg, Number(profile.height_cm)) : null;

    const { data: weightLog, error } = await supabase
      .from('weight_logs')
      .upsert(
        {
          user_id: user.id,
          weight_kg: input.weight_kg,
          body_fat_pct: input.body_fat_pct ?? null,
          bmi,
          logged_date: input.logged_date,
          notes: input.notes,
        },
        { onConflict: 'user_id,logged_date' }
      )
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    await supabase
      .from('profiles')
      .update({ current_weight_kg: input.weight_kg })
      .eq('id', user.id);

    return NextResponse.json({ weightLog }, { status: 201 });
  }

  if (input.action === 'log_measurement') {
    const { data: measurement, error } = await supabase
      .from('body_measurements')
      .insert({
        user_id: user.id,
        measured_date: input.measured_date,
        chest_cm: input.chest_cm ?? null,
        waist_cm: input.waist_cm ?? null,
        hip_cm: input.hip_cm ?? null,
        arm_cm: input.arm_cm ?? null,
        thigh_cm: input.thigh_cm ?? null,
        neck_cm: input.neck_cm ?? null,
        notes: input.notes,
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ measurement }, { status: 201 });
  }

  if (input.action === 'delete_weight') {
    const { error } = await supabase
      .from('weight_logs')
      .delete()
      .eq('id', input.id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  if (input.action === 'delete_measurement') {
    const { error } = await supabase
      .from('body_measurements')
      .delete()
      .eq('id', input.id)
      .eq('user_id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: 'Unsupported action' }, { status: 400 });
}
