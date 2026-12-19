import type { SupabaseClient } from '@supabase/supabase-js';
import { calculateStreakDays } from './fitness-math';
import { formatLocalDate } from './utils';

export async function evaluateAndUnlockAchievements(
  supabase: SupabaseClient,
  userId: string
): Promise<string[]> {
  const unlockedNames: string[] = [];

  const [
    { data: catalog },
    { data: alreadyUnlocked },
    { data: sessions },
    { count: prCount },
    { data: prefs },
    { data: waterLogs },
    { data: sleepLogs },
    { data: mealEntries },
  ] = await Promise.all([
    supabase.from('achievements').select('*'),
    supabase.from('user_achievements').select('achievement_id').eq('user_id', userId),
    supabase
      .from('workout_sessions')
      .select('started_at, total_volume_kg')
      .eq('user_id', userId)
      .eq('status', 'completed'),
    supabase.from('personal_records').select('id', { count: 'exact', head: true }).eq('user_id', userId),
    supabase.from('user_preferences').select('water_goal_ml, protein_goal_g').eq('user_id', userId).maybeSingle(),
    supabase.from('water_logs').select('logged_date, amount_ml').eq('user_id', userId),
    supabase.from('sleep_logs').select('sleep_date').eq('user_id', userId),
    supabase.from('meal_entries').select('logged_at, protein_g').eq('user_id', userId),
  ]);

  if (!catalog) return unlockedNames;

  const unlockedSet = new Set((alreadyUnlocked ?? []).map((u) => u.achievement_id));
  const completedCount = sessions?.length ?? 0;
  const totalVolume = (sessions ?? []).reduce((sum, s) => sum + Number(s.total_volume_kg ?? 0), 0);

  const activeDates = (sessions ?? []).map((s) => s.started_at.slice(0, 10));
  const streak = calculateStreakDays(activeDates, formatLocalDate());

  const waterByDate = new Map<string, number>();
  for (const w of waterLogs ?? []) {
    waterByDate.set(w.logged_date, (waterByDate.get(w.logged_date) ?? 0) + w.amount_ml);
  }
  const waterGoal = prefs?.water_goal_ml ?? 3000;
  const hydrationGoalDays = Array.from(waterByDate.values()).filter((ml) => ml >= waterGoal).length;

  const sleepDays = new Set((sleepLogs ?? []).map((s) => s.sleep_date)).size;

  const proteinByDate = new Map<string, number>();
  for (const m of mealEntries ?? []) {
    const d = m.logged_at.slice(0, 10);
    proteinByDate.set(d, (proteinByDate.get(d) ?? 0) + Number(m.protein_g ?? 0));
  }
  const proteinTarget = (prefs?.protein_goal_g ?? 140) * 0.9;
  const proteinHitDays = Array.from(proteinByDate.values()).filter((g) => g >= proteinTarget).length;

  for (const ach of catalog) {
    if (unlockedSet.has(ach.id)) continue;

    let earned = false;
    if (ach.code === 'first_workout' && completedCount >= 1) earned = true;
    else if (ach.code === 'workouts_10' && completedCount >= 10) earned = true;
    else if (ach.code === 'workouts_25' && completedCount >= 25) earned = true;
    else if (ach.code === 'first_pr' && (prCount ?? 0) >= 1) earned = true;
    else if (ach.code === 'streak_7' && streak >= 7) earned = true;
    else if (ach.code === 'streak_30' && streak >= 30) earned = true;
    else if (ach.code === 'hydration_7' && hydrationGoalDays >= 7) earned = true;
    else if (ach.code === 'sleep_7' && sleepDays >= 7) earned = true;
    else if (ach.code === 'protein_7' && proteinHitDays >= 7) earned = true;
    else if (ach.code === 'volume_10000' && totalVolume >= 10000) earned = true;

    if (earned) {
      const { error } = await supabase.from('user_achievements').insert({
        user_id: userId,
        achievement_id: ach.id,
      });
      if (!error) {
        unlockedNames.push(ach.title);
        await supabase.from('notifications').insert({
          user_id: userId,
          title: `Badge Unlocked: ${ach.title}`,
          body: ach.description,
          type: 'streak',
          action_url: '/analytics',
        });
      }
    }
  }

  return unlockedNames;
}
