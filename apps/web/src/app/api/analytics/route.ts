import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { calculateStreakDays, estimateOneRepMax } from '@/lib/fitness-math';
import { formatLocalDate } from '@/lib/utils';

export async function GET(request: Request) {
  const supabase = await createClient();
  if (!supabase) return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const to = searchParams.get('to') || formatLocalDate();
  const from =
    searchParams.get('from') ||
    formatLocalDate(new Date(Date.now() - 29 * 86400000));

  const [
    { data: profile },
    { data: prefs },
    { data: sessions },
    { data: sets },
    { data: prs },
    { data: mealEntries },
    { data: weights },
    { data: waterLogs },
    { data: sleepLogs },
    { data: activityLogs },
    { data: achievements },
    { data: userAchievements },
    { data: goals },
  ] = await Promise.all([
    supabase.from('profiles').select('full_name, current_weight_kg, target_weight_kg, primary_goal, workout_days_per_week').eq('id', user.id).single(),
    supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('workout_sessions')
      .select('id, name, started_at, duration_sec, total_sets, total_reps, total_volume_kg, status')
      .eq('user_id', user.id)
      .eq('status', 'completed')
      .gte('started_at', `${from}T00:00:00`)
      .lte('started_at', `${to}T23:59:59`)
      .order('started_at', { ascending: true }),
    supabase
      .from('workout_sets')
      .select('created_at, weight_kg, reps, is_warmup, exercise:exercises(name)')
      .eq('user_id', user.id)
      .eq('is_warmup', false)
      .gte('created_at', `${from}T00:00:00`)
      .lte('created_at', `${to}T23:59:59`)
      .order('created_at', { ascending: true }),
    supabase
      .from('personal_records')
      .select('*, exercise:exercises(name, muscle_group)')
      .eq('user_id', user.id)
      .order('estimated_1rm_kg', { ascending: false }),
    supabase
      .from('meal_entries')
      .select('logged_at, calories, protein_g, carbs_g, fat_g')
      .eq('user_id', user.id)
      .gte('logged_at', `${from}T00:00:00`)
      .lte('logged_at', `${to}T23:59:59`),
    supabase
      .from('weight_logs')
      .select('logged_date, weight_kg, bmi')
      .eq('user_id', user.id)
      .gte('logged_date', from)
      .lte('logged_date', to)
      .order('logged_date', { ascending: true }),
    supabase
      .from('water_logs')
      .select('logged_date, amount_ml')
      .eq('user_id', user.id)
      .gte('logged_date', from)
      .lte('logged_date', to),
    supabase
      .from('sleep_logs')
      .select('sleep_date, duration_minutes, quality_rating')
      .eq('user_id', user.id)
      .gte('sleep_date', from)
      .lte('sleep_date', to)
      .order('sleep_date', { ascending: true }),
    supabase
      .from('activity_logs')
      .select('activity_date, steps, calories_burned_est')
      .eq('user_id', user.id)
      .gte('activity_date', from)
      .lte('activity_date', to),
    supabase.from('achievements').select('*').order('xp', { ascending: true }),
    supabase.from('user_achievements').select('*').eq('user_id', user.id),
    supabase.from('fitness_goals').select('*').eq('user_id', user.id),
  ]);

  const completedSessions = sessions ?? [];
  const totalSessions = completedSessions.length;
  const totalHours = Number(
    (completedSessions.reduce((a, s) => a + (s.duration_sec ?? 0), 0) / 3600).toFixed(1)
  );
  const totalVolumeKg = Math.round(
    completedSessions.reduce((a, s) => a + Number(s.total_volume_kg ?? 0), 0)
  );

  // Aggregate daily nutrition
  const nutritionMap = new Map<string, { calories: number; protein: number }>();
  for (const m of mealEntries ?? []) {
    const d = m.logged_at.slice(0, 10);
    const cur = nutritionMap.get(d) ?? { calories: 0, protein: 0 };
    cur.calories += Number(m.calories);
    cur.protein += Number(m.protein_g);
    nutritionMap.set(d, cur);
  }
  const nutritionSeries = Array.from(nutritionMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, val]) => ({
      date: date.slice(5),
      calories: Math.round(val.calories),
      protein: Math.round(val.protein),
    }));

  // Aggregate daily hydration
  const waterMap = new Map<string, number>();
  for (const w of waterLogs ?? []) {
    waterMap.set(w.logged_date, (waterMap.get(w.logged_date) ?? 0) + w.amount_ml);
  }
  const waterSeries = Array.from(waterMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, ml]) => ({ date: date.slice(5), ml }));

  // Strength progression (max est 1RM per date across compound lifts)
  const strengthMap = new Map<string, number>();
  for (const s of sets ?? []) {
    const d = s.created_at.slice(0, 10);
    const est = estimateOneRepMax(Number(s.weight_kg), s.reps);
    strengthMap.set(d, Math.max(strengthMap.get(d) ?? 0, est));
  }
  const strengthSeries = Array.from(strengthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, est1rm]) => ({ date: date.slice(5), est1rm }));

  // Sleep series
  const sleepSeries = (sleepLogs ?? []).map((s) => ({
    date: s.sleep_date.slice(5),
    hours: Number((s.duration_minutes / 60).toFixed(1)),
  }));

  // Streaks
  const today = formatLocalDate();
  const workoutStreak = calculateStreakDays(
    completedSessions.map((s) => s.started_at.slice(0, 10)),
    today
  );
  const activeDatesAll = [
    ...completedSessions.map((s) => s.started_at.slice(0, 10)),
    ...(waterLogs ?? []).map((w) => w.logged_date),
    ...(mealEntries ?? []).map((m) => m.logged_at.slice(0, 10)),
    ...(activityLogs ?? []).map((a) => a.activity_date),
  ];
  const dailyFitnessStreak = calculateStreakDays(activeDatesAll, today);

  // Weekly challenges (computed dynamically from real logs in last 7 days)
  const sevenAgo = formatLocalDate(new Date(Date.now() - 6 * 86400000));
  const workoutsThisWeek = completedSessions.filter((s) => s.started_at.slice(0, 10) >= sevenAgo).length;
  const targetWorkoutsPerWeek = profile?.workout_days_per_week ?? 4;
  const waterGoal = prefs?.water_goal_ml ?? 3000;
  const hydratedDaysThisWeek = Array.from(waterMap.entries()).filter(
    ([d, ml]) => d >= sevenAgo && ml >= waterGoal
  ).length;
  const stepsThisWeek = (activityLogs ?? [])
    .filter((a) => a.activity_date >= sevenAgo)
    .reduce((acc, a) => acc + a.steps, 0);

  return NextResponse.json({
    range: { from, to },
    profile,
    preferences: prefs,
    summary: {
      totalSessions,
      totalHours,
      totalVolumeKg,
      workoutStreak,
      dailyFitnessStreak,
    },
    charts: {
      weightSeries: (weights ?? []).map((w) => ({
        date: w.logged_date.slice(5),
        weight: Number(w.weight_kg),
      })),
      nutritionSeries,
      waterSeries,
      sleepSeries,
      strengthSeries,
    },
    personalRecords: prs ?? [],
    achievements: achievements ?? [],
    userAchievements: userAchievements ?? [],
    goals: goals ?? [],
    challenges: [
      {
        title: `Complete ${targetWorkoutsPerWeek} workouts this week`,
        current: workoutsThisWeek,
        target: targetWorkoutsPerWeek,
        unit: 'sessions',
      },
      {
        title: 'Hit daily hydration goal 5 times this week',
        current: hydratedDaysThisWeek,
        target: 5,
        unit: 'days',
      },
      {
        title: 'Log 50,000 steps this week',
        current: stepsThisWeek,
        target: 50000,
        unit: 'steps',
      },
    ],
  });
}
