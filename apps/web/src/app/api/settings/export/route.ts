import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export async function GET() {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const [
    profile,
    preferences,
    fitnessGoals,
    workoutPlans,
    workoutSessions,
    personalRecords,
    meals,
    weightLogs,
    bodyMeasurements,
    waterLogs,
    sleepLogs,
    activityLogs,
    userAchievements,
  ] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).single(),
    supabase.from('user_preferences').select('*').eq('user_id', user.id).single(),
    supabase.from('fitness_goals').select('*').eq('user_id', user.id),
    supabase.from('workout_plans').select('*, workout_days(*, workout_exercises(*))').eq('user_id', user.id),
    supabase.from('workout_sessions').select('*, workout_sets(*)').eq('user_id', user.id),
    supabase.from('personal_records').select('*').eq('user_id', user.id),
    supabase.from('meals').select('*, meal_entries(*)').eq('user_id', user.id),
    supabase.from('weight_logs').select('*').eq('user_id', user.id),
    supabase.from('body_measurements').select('*').eq('user_id', user.id),
    supabase.from('water_logs').select('*').eq('user_id', user.id),
    supabase.from('sleep_logs').select('*').eq('user_id', user.id),
    supabase.from('activity_logs').select('*').eq('user_id', user.id),
    supabase.from('user_achievements').select('*, achievement:achievements(*)').eq('user_id', user.id),
  ]);

  const exportPayload = {
    exported_at: new Date().toISOString(),
    app: 'FITVERSE',
    profile: profile.data,
    preferences: preferences.data,
    fitness_goals: fitnessGoals.data ?? [],
    workout_plans: workoutPlans.data ?? [],
    workout_sessions: workoutSessions.data ?? [],
    personal_records: personalRecords.data ?? [],
    meals: meals.data ?? [],
    weight_logs: weightLogs.data ?? [],
    body_measurements: bodyMeasurements.data ?? [],
    water_logs: waterLogs.data ?? [],
    sleep_logs: sleepLogs.data ?? [],
    activity_logs: activityLogs.data ?? [],
    achievements: userAchievements.data ?? [],
  };

  return new NextResponse(JSON.stringify(exportPayload, null, 2), {
    status: 200,
    headers: {
      'Content-Type': 'application/json',
      'Content-Disposition': 'attachment; filename="fitverse-data-export.json"',
    },
  });
}
