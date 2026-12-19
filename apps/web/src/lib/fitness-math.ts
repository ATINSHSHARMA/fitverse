import type { PrimaryGoal, UnitSystem } from '@/types/database';

/**
 * Pure fitness and nutrition calculations.
 * Note: All computed targets, calorie burn estimates, and the Daily Fitness Score
 * are non-medical behavioral/fitness metrics intended for general wellness tracking.
 */

export function calculateBMI(weightKg: number, heightCm: number): number {
  if (weightKg <= 0 || heightCm <= 0) return 0;
  const heightM = heightCm / 100;
  return Number((weightKg / (heightM * heightM)).toFixed(1));
}

export function getBMICategory(bmi: number): string {
  if (bmi <= 0) return 'Unknown';
  if (bmi < 18.5) return 'Underweight';
  if (bmi < 25) return 'Normal range';
  if (bmi < 30) return 'Overweight';
  return 'Obese range';
}

export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Number(weightKg.toFixed(1));
  // Epley formula
  return Number((weightKg * (1 + reps / 30)).toFixed(1));
}

export interface MacroTargets {
  calorie_goal: number;
  protein_goal_g: number;
  carbs_goal_g: number;
  fat_goal_g: number;
  fibre_goal_g: number;
  water_goal_ml: number;
}

export function computeInitialTargets(params: {
  age: number;
  gender: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say' | null;
  heightCm: number;
  weightKg: number;
  workoutDaysPerWeek: number;
  primaryGoal: PrimaryGoal;
}): MacroTargets {
  const { age, gender, heightCm, weightKg, workoutDaysPerWeek, primaryGoal } = params;
  // Mifflin-St Jeor estimate
  const baseBmr = 10 * weightKg + 6.25 * heightCm - 5 * age;
  const genderOffset = gender === 'male' ? 5 : gender === 'female' ? -161 : -78;
  const bmr = Math.max(1100, baseBmr + genderOffset);

  let activityFactor = 1.25;
  if (workoutDaysPerWeek >= 6) activityFactor = 1.65;
  else if (workoutDaysPerWeek >= 4) activityFactor = 1.5;
  else if (workoutDaysPerWeek >= 2) activityFactor = 1.375;

  const tdee = bmr * activityFactor;

  let calorieGoal = Math.round(tdee);
  if (primaryGoal === 'fat_loss') {
    // Safe moderate deficit (~400 kcal, never below 1300 kcal floor)
    calorieGoal = Math.max(1300, Math.round(tdee - 400));
  } else if (primaryGoal === 'muscle_gain') {
    calorieGoal = Math.round(tdee + 250);
  } else if (primaryGoal === 'strength_improvement') {
    calorieGoal = Math.round(tdee + 150);
  }

  // Protein: 1.6g to 2.0g per kg depending on goal
  const proteinMultiplier =
    primaryGoal === 'muscle_gain' || primaryGoal === 'fat_loss' ? 1.8 : 1.5;
  const proteinGoal = Math.max(60, Math.round(weightKg * proteinMultiplier));
  const fatGoal = Math.max(40, Math.round((calorieGoal * 0.25) / 9));
  const remainingCals = Math.max(200, calorieGoal - proteinGoal * 4 - fatGoal * 9);
  const carbsGoal = Math.round(remainingCals / 4);
  const waterGoalMl = Math.min(4500, Math.max(2200, Math.round(weightKg * 38)));

  return {
    calorie_goal: calorieGoal,
    protein_goal_g: proteinGoal,
    carbs_goal_g: carbsGoal,
    fat_goal_g: fatGoal,
    fibre_goal_g: Math.max(25, Math.round((calorieGoal / 1000) * 14)),
    water_goal_ml: waterGoalMl,
  };
}

export interface DailyFitnessScoreInput {
  workoutCompletedToday: boolean;
  caloriesLogged: number;
  calorieGoal: number;
  proteinLoggedG: number;
  proteinGoalG: number;
  waterMl: number;
  waterGoalMl: number;
  steps: number;
  stepGoal: number;
  sleepHours: number;
  sleepGoalHours: number;
}

export interface DailyFitnessScoreResult {
  score: number;
  breakdown: {
    label: string;
    points: number;
    maxPoints: number;
  }[];
}

/**
 * Composite behavioral consistency score (0-100) across 5 pillars.
 * Clearly presented as a non-medical habit tracker metric.
 */
export function calculateDailyFitnessScore(input: DailyFitnessScoreInput): DailyFitnessScoreResult {
  const workoutPts = input.workoutCompletedToday ? 25 : 0;

  // Protein adherence (up to 20 pts)
  const proteinRatio = input.proteinGoalG > 0 ? Math.min(1, input.proteinLoggedG / input.proteinGoalG) : 0;
  const proteinPts = Math.round(proteinRatio * 20);

  // Calorie balance adherence (up to 15 pts if logged and within reasonable range)
  let caloriePts = 0;
  if (input.caloriesLogged > 0 && input.calorieGoal > 0) {
    const diffRatio = Math.abs(input.caloriesLogged - input.calorieGoal) / input.calorieGoal;
    caloriePts = Math.max(4, Math.round(15 * Math.max(0, 1 - diffRatio)));
  }

  // Hydration (up to 15 pts)
  const waterRatio = input.waterGoalMl > 0 ? Math.min(1, input.waterMl / input.waterGoalMl) : 0;
  const waterPts = Math.round(waterRatio * 15);

  // Steps (up to 15 pts)
  const stepRatio = input.stepGoal > 0 ? Math.min(1, input.steps / input.stepGoal) : 0;
  const stepPts = Math.round(stepRatio * 15);

  // Sleep (up to 10 pts)
  const sleepRatio = input.sleepGoalHours > 0 ? Math.min(1, input.sleepHours / input.sleepGoalHours) : 0;
  const sleepPts = Math.round(sleepRatio * 10);

  const score = Math.min(100, workoutPts + proteinPts + caloriePts + waterPts + stepPts + sleepPts);

  return {
    score,
    breakdown: [
      { label: 'Workout', points: workoutPts, maxPoints: 25 },
      { label: 'Protein', points: proteinPts, maxPoints: 20 },
      { label: 'Calories', points: caloriePts, maxPoints: 15 },
      { label: 'Hydration', points: waterPts, maxPoints: 15 },
      { label: 'Steps', points: stepPts, maxPoints: 15 },
      { label: 'Sleep', points: sleepPts, maxPoints: 10 },
    ],
  };
}

export function scaleNutrition(
  base: {
    serving_size_g: number;
    calories: number;
    protein_g: number;
    carbs_g: number;
    fat_g: number;
    fibre_g: number;
  },
  grams: number
) {
  const ratio = grams / Math.max(1, base.serving_size_g);
  return {
    calories: Math.round(base.calories * ratio),
    protein_g: Number((base.protein_g * ratio).toFixed(1)),
    carbs_g: Number((base.carbs_g * ratio).toFixed(1)),
    fat_g: Number((base.fat_g * ratio).toFixed(1)),
    fibre_g: Number((base.fibre_g * ratio).toFixed(1)),
  };
}

export function calculateStreakDays(activeDates: string[], todayIso: string): number {
  const unique = new Set(activeDates);
  if (unique.size === 0) return 0;

  const cursor = new Date(`${todayIso}T00:00:00`);
  // Allow streak to continue if user hasn't logged yet today but logged yesterday
  if (!unique.has(todayIso)) {
    cursor.setDate(cursor.getDate() - 1);
    const yesterday = cursor.toISOString().slice(0, 10);
    if (!unique.has(yesterday)) return 0;
  }

  let streak = 0;
  while (true) {
    const iso = `${cursor.getFullYear()}-${String(cursor.getMonth() + 1).padStart(2, '0')}-${String(cursor.getDate()).padStart(2, '0')}`;
    if (!unique.has(iso)) break;
    streak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }
  return streak;
}

export function formatWeight(weightKg: number | null | undefined, unit: UnitSystem): string {
  if (weightKg == null || Number.isNaN(weightKg)) return '--';
  if (unit === 'imperial') {
    return `${(weightKg * 2.20462).toFixed(1)} lb`;
  }
  return `${Number(weightKg).toFixed(1)} kg`;
}

export function formatHeight(heightCm: number | null | undefined, unit: UnitSystem): string {
  if (heightCm == null || Number.isNaN(heightCm)) return '--';
  if (unit === 'imperial') {
    const totalIn = heightCm / 2.54;
    const ft = Math.floor(totalIn / 12);
    const inches = Math.round(totalIn % 12);
    return `${ft}'${inches}"`;
  }
  return `${Math.round(heightCm)} cm`;
}

export function formatDistance(distanceKm: number, unit: UnitSystem): string {
  if (unit === 'imperial') {
    return `${(distanceKm * 0.621371).toFixed(2)} mi`;
  }
  return `${distanceKm.toFixed(2)} km`;
}

export function estimateActivityCalories(
  type: 'steps' | 'walking' | 'running' | 'cycling' | 'other',
  durationMinutes: number,
  steps: number,
  weightKg: number = 70
): number {
  if (type === 'steps' && durationMinutes === 0) {
    return Math.round(steps * 0.04 * (weightKg / 70));
  }
  const metMap: Record<string, number> = {
    steps: 3.3,
    walking: 3.8,
    running: 9.0,
    cycling: 7.5,
    other: 5.0,
  };
  const met = metMap[type] ?? 4.0;
  return Math.max(0, Math.round((met * 3.5 * weightKg * durationMinutes) / 200));
}
