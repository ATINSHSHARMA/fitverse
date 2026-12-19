import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';

const UpdateSettingsSchema = z.object({
  profile: z
    .object({
      full_name: z.string().min(1).max(100),
      age: z.coerce.number().int().min(13).max(110).nullable().optional(),
      height_cm: z.coerce.number().min(80).max(260).nullable().optional(),
      target_weight_kg: z.coerce.number().min(25).max(350).nullable().optional(),
      primary_goal: z.enum([
        'muscle_gain',
        'fat_loss',
        'weight_maintenance',
        'strength_improvement',
        'general_fitness',
      ]),
      dietary_preference: z.enum(['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan', 'jain']),
      workout_days_per_week: z.coerce.number().int().min(1).max(7),
      workout_duration_min: z.coerce.number().int().min(15).max(180),
      preferred_language: z.enum(['en', 'hi']).optional(),
      ai_image_retention: z.enum(['discard_after_analysis', 'keep_30_days']).optional(),
    })
    .optional(),
  preferences: z
    .object({
      theme: z.enum(['dark', 'light', 'system']),
      unit_system: z.enum(['metric', 'imperial']),
      currency: z.enum(['INR', 'USD']),
      water_goal_ml: z.coerce.number().int().min(500).max(10000),
      sleep_goal_hours: z.coerce.number().min(4).max(14),
      step_goal: z.coerce.number().int().min(1000).max(50000),
      calorie_goal: z.coerce.number().int().min(1000).max(8000),
      protein_goal_g: z.coerce.number().int().min(30).max(500),
      carbs_goal_g: z.coerce.number().int().min(20).max(1000),
      fat_goal_g: z.coerce.number().int().min(15).max(300),
      fibre_goal_g: z.coerce.number().int().min(10).max(150),
      notify_workout_reminders: z.boolean(),
      notify_hydration: z.boolean(),
      notify_achievements: z.boolean(),
      privacy_hide_photos: z.boolean(),
    })
    .optional(),
});

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [{ data: profile }, { data: preferences }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('user_preferences').select('*').eq('user_id', user.id).single(),
  ]);

  return NextResponse.json({ profile, preferences });
}

export async function PATCH(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const body = await request.json();
  const parsed = UpdateSettingsSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: 'Invalid settings input', details: parsed.error.flatten() }, { status: 400 });
  }

  if (parsed.data.profile) {
    const { error } = await supabase
      .from('profiles')
      .update(parsed.data.profile)
      .eq('id', user.id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  if (parsed.data.preferences) {
    const { error } = await supabase
      .from('user_preferences')
      .upsert({ user_id: user.id, ...parsed.data.preferences });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}

export async function DELETE() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        error:
          'Account deletion requires SUPABASE_SERVICE_ROLE_KEY on the server. Add it to .env.local or delete your account via Supabase Auth.',
      },
      { status: 503 }
    );
  }

  // Delete storage objects first
  const { data: photos } = await supabase
    .from('progress_photos')
    .select('storage_path')
    .eq('user_id', user.id);
  if (photos && photos.length > 0) {
    await admin.storage
      .from('progress-photos')
      .remove(photos.map((p) => p.storage_path));
  }

  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  await supabase.auth.signOut();
  return NextResponse.json({ success: true });
}
