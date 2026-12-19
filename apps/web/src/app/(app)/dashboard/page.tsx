import { requireAppSession } from '@/lib/auth-context';
import { createClient } from '@/lib/supabase/server';
import { calculateDailyFitnessScore, calculateStreakDays } from '@/lib/fitness-math';
import { formatLocalDate } from '@/lib/utils';
import { DashboardClient } from '@/components/dashboard/dashboard-client';

export default async function DashboardPage() {
  const session = await requireAppSession();
  const supabase = await createClient();
  const today = formatLocalDate();
  const sevenDaysAgo = formatLocalDate(new Date(Date.now() - 6 * 86400000));
  const thirtyDaysAgo = formatLocalDate(new Date(Date.now() - 29 * 86400000));

  const todayFormatted = new Date().toLocaleDateString('en-IN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });

  const last7Dates: string[] = [];
  for (let i = 6; i >= 0; i--) {
    last7Dates.push(formatLocalDate(new Date(Date.now() - i * 86400000)));
  }

  if (!supabase || session.isPreviewMode) {
    const emptyScore = calculateDailyFitnessScore({
      workoutCompletedToday: false,
      caloriesLogged: 0,
      calorieGoal: session.preferences.calorie_goal,
      proteinLoggedG: 0,
      proteinGoalG: session.preferences.protein_goal_g,
      waterMl: 0,
      waterGoalMl: session.preferences.water_goal_ml,
      steps: 0,
      stepGoal: session.preferences.step_goal,
      sleepHours: 0,
      sleepGoalHours: session.preferences.sleep_goal_hours,
    });

    const empty7Days = last7Dates.map((iso) => ({
      day: new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' }),
      sessions: 0,
      minutes: 0,
      calories: 0,
      protein: 0,
    }));

    return (
      <DashboardClient
        userName={session.profile.full_name}
        todayFormatted={todayFormatted}
        unreadNotifications={0}
        isPreviewMode={true}
        todayWorkout={{
          planName: 'Connect Supabase to activate your split',
          dayId: null,
          dayName: 'No workout logged yet',
          focusArea: 'Upper / Lower / PPL',
          exerciseCount: 0,
          completedToday: false,
          inProgressSessionId: null,
        }}
        metrics={{
          caloriesToday: 0,
          calorieGoal: session.preferences.calorie_goal,
          proteinToday: 0,
          proteinGoal: session.preferences.protein_goal_g,
          waterTodayMl: 0,
          waterGoalMl: session.preferences.water_goal_ml,
          stepsToday: 0,
          stepGoal: session.preferences.step_goal,
          sleepHoursToday: 0,
          sleepGoalHours: session.preferences.sleep_goal_hours,
          currentWeightKg: null,
          targetWeightKg: session.profile.target_weight_kg,
          streakDays: 0,
        }}
        fitnessScore={emptyScore}
        charts={{
          weeklyWorkouts: empty7Days.map(({ day, sessions, minutes }) => ({ day, sessions, minutes })),
          weightTrend: [],
          nutritionTrend: empty7Days.map(({ day, calories, protein }) => ({ day, calories, protein })),
        }}
      />
    );
  }

  const [
    { data: activePlan },
    { data: sessions },
    { data: mealEntries },
    { data: waterLogs },
    { data: activityLogs },
    { data: sleepLogs },
    { data: weightLogs },
  ] = await Promise.all([
    supabase
      .from('workout_plans')
      .select('*, workout_days(*, workout_exercises(id))')
      .eq('user_id', session.userId)
      .eq('is_active', true)
      .limit(1)
      .maybeSingle(),
    supabase
      .from('workout_sessions')
      .select('id, status, started_at, duration_sec, workout_day_id')
      .eq('user_id', session.userId)
      .order('started_at', { ascending: false })
      .limit(90),
    supabase
      .from('meal_entries')
      .select('calories, protein_g, logged_at')
      .eq('user_id', session.userId)
      .gte('logged_at', `${sevenDaysAgo}T00:00:00`),
    supabase
      .from('water_logs')
      .select('amount_ml, logged_date')
      .eq('user_id', session.userId)
      .eq('logged_date', today),
    supabase
      .from('activity_logs')
      .select('steps, activity_date')
      .eq('user_id', session.userId)
      .eq('activity_date', today),
    supabase
      .from('sleep_logs')
      .select('duration_minutes, sleep_date')
      .eq('user_id', session.userId)
      .eq('sleep_date', today),
    supabase
      .from('weight_logs')
      .select('weight_kg, logged_date')
      .eq('user_id', session.userId)
      .gte('logged_date', thirtyDaysAgo)
      .order('logged_date', { ascending: true }),
  ]);

  const allSessions = sessions ?? [];
  const completedSessions = allSessions.filter((s) => s.status === 'completed');
  const inProgressSession = allSessions.find((s) => s.status === 'in_progress' || s.status === 'paused');
  const completedToday = completedSessions.some((s) => s.started_at.slice(0, 10) === today);

  const days = (activePlan?.workout_days ?? []).sort(
    (a: { day_order: number }, b: { day_order: number }) => a.day_order - b.day_order
  );
  let nextDay = days[0] ?? null;
  if (days.length > 0 && completedSessions.length > 0) {
    const lastDayId = completedSessions[0].workout_day_id;
    const lastIdx = days.findIndex((d: { id: string }) => d.id === lastDayId);
    if (lastIdx >= 0) {
      nextDay = days[(lastIdx + 1) % days.length];
    }
  }

  const todayMeals = (mealEntries ?? []).filter((m) => m.logged_at.slice(0, 10) === today);
  const caloriesToday = Math.round(todayMeals.reduce((acc, m) => acc + Number(m.calories), 0));
  const proteinToday = Math.round(todayMeals.reduce((acc, m) => acc + Number(m.protein_g), 0));
  const waterTodayMl = (waterLogs ?? []).reduce((acc, w) => acc + w.amount_ml, 0);
  const stepsToday = (activityLogs ?? []).reduce((acc, a) => acc + a.steps, 0);
  const sleepMinutesToday = (sleepLogs ?? []).reduce((acc, s) => acc + s.duration_minutes, 0);
  const sleepHoursToday = Number((sleepMinutesToday / 60).toFixed(1));

  const latestWeightKg =
    weightLogs && weightLogs.length > 0
      ? Number(weightLogs[weightLogs.length - 1].weight_kg)
      : session.profile.current_weight_kg;

  const streakDays = calculateStreakDays(
    completedSessions.map((s) => s.started_at.slice(0, 10)),
    today
  );

  const fitnessScore = calculateDailyFitnessScore({
    workoutCompletedToday: completedToday,
    caloriesLogged: caloriesToday,
    calorieGoal: session.preferences.calorie_goal,
    proteinLoggedG: proteinToday,
    proteinGoalG: session.preferences.protein_goal_g,
    waterMl: waterTodayMl,
    waterGoalMl: session.preferences.water_goal_ml,
    steps: stepsToday,
    stepGoal: session.preferences.step_goal,
    sleepHours: sleepHoursToday,
    sleepGoalHours: session.preferences.sleep_goal_hours,
  });

  const weeklyWorkouts = last7Dates.map((iso) => {
    const daySessions = completedSessions.filter((s) => s.started_at.slice(0, 10) === iso);
    const label = new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });
    return {
      day: label,
      sessions: daySessions.length,
      minutes: Math.round(daySessions.reduce((acc, s) => acc + (s.duration_sec ?? 0), 0) / 60),
    };
  });

  const nutritionTrend = last7Dates.map((iso) => {
    const entries = (mealEntries ?? []).filter((m) => m.logged_at.slice(0, 10) === iso);
    const label = new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', { weekday: 'short' });
    return {
      day: label,
      calories: Math.round(entries.reduce((acc, e) => acc + Number(e.calories), 0)),
      protein: Math.round(entries.reduce((acc, e) => acc + Number(e.protein_g), 0)),
    };
  });

  const isImperial = session.preferences.unit_system === 'imperial';
  const weightTrend = (weightLogs ?? []).map((w) => ({
    date: w.logged_date.slice(5),
    weight: Number((isImperial ? Number(w.weight_kg) * 2.20462 : Number(w.weight_kg)).toFixed(1)),
  }));

  return (
    <DashboardClient
      userName={session.profile.full_name}
      todayFormatted={todayFormatted}
      unreadNotifications={session.unreadNotifications}
      isPreviewMode={false}
      todayWorkout={{
        planName: activePlan?.name ?? 'Freestyle Training',
        dayId: nextDay?.id ?? null,
        dayName: nextDay?.name ?? 'Freestyle Workout',
        focusArea: nextDay?.focus_area ?? 'Full Body',
        exerciseCount: nextDay?.workout_exercises?.length ?? 0,
        completedToday,
        inProgressSessionId: inProgressSession?.id ?? null,
      }}
      metrics={{
        caloriesToday,
        calorieGoal: session.preferences.calorie_goal,
        proteinToday,
        proteinGoal: session.preferences.protein_goal_g,
        waterTodayMl,
        waterGoalMl: session.preferences.water_goal_ml,
        stepsToday,
        stepGoal: session.preferences.step_goal,
        sleepHoursToday,
        sleepGoalHours: session.preferences.sleep_goal_hours,
        currentWeightKg: latestWeightKg,
        targetWeightKg: session.profile.target_weight_kg,
        streakDays,
      }}
      fitnessScore={fitnessScore}
      charts={{
        weeklyWorkouts,
        weightTrend,
        nutritionTrend,
      }}
    />
  );
}
