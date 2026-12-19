import type { BMIAssessment, PrimaryGoal, UnitSystem } from './types';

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
  return 'Obesity';
}

export function assessBMI(
  weightKg: number,
  heightCm: number,
  ageYears?: number | null
): BMIAssessment {
  const bmi = calculateBMI(weightKg, heightCm);
  const isAdult = ageYears == null || ageYears >= 18;

  if (!isAdult) {
    return {
      bmi,
      isAdult: false,
      category: 'Pediatric / Youth (Under 18)',
      healthyRangeLabel: 'WHO / CDC Age & Sex Growth Percentiles',
      guidance:
        'Adult WHO BMI categories do not apply under age 18. Please interpret BMI using age- and sex-specific growth percentiles with a pediatrician or qualified clinician.',
    };
  }

  return {
    bmi,
    isAdult: true,
    category: getBMICategory(bmi),
    healthyRangeLabel: '18.5 – 24.9 kg/m² (Adult WHO Reference)',
    guidance:
      'BMI is a population screening indicator derived from height and weight—it does not directly measure body fat, muscle mass, or medical health.',
  };
}

export function calculateAgeFromDob(dobIso: string | null | undefined, refDate: Date = new Date()): number | null {
  if (!dobIso) return null;
  const dob = new Date(`${dobIso}T00:00:00`);
  if (Number.isNaN(dob.getTime())) return null;
  let age = refDate.getFullYear() - dob.getFullYear();
  const m = refDate.getMonth() - dob.getMonth();
  if (m < 0 || (m === 0 && refDate.getDate() < dob.getDate())) {
    age -= 1;
  }
  return age >= 0 ? age : null;
}

export function estimateOneRepMax(weightKg: number, reps: number): number {
  if (weightKg <= 0 || reps <= 0) return 0;
  if (reps === 1) return Number(weightKg.toFixed(1));
  return Number((weightKg * (1 + reps / 30)).toFixed(1));
}

export function computeInitialTargets(params: {
  age: number;
  gender: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say' | null;
  heightCm: number;
  weightKg: number;
  workoutDaysPerWeek: number;
  primaryGoal: PrimaryGoal;
}) {
  const { age, gender, heightCm, weightKg, workoutDaysPerWeek, primaryGoal } = params;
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
    calorieGoal = Math.max(1300, Math.round(tdee - 400));
  } else if (primaryGoal === 'muscle_gain') {
    calorieGoal = Math.round(tdee + 250);
  } else if (primaryGoal === 'strength_improvement') {
    calorieGoal = Math.round(tdee + 150);
  }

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

export function estimateMealCalorieRange(totalCalories: number, confidence: 'high' | 'medium' | 'low') {
  const margin = confidence === 'high' ? 0.1 : confidence === 'medium' ? 0.18 : 0.28;
  return {
    min: Math.max(0, Math.round(totalCalories * (1 - margin))),
    max: Math.round(totalCalories * (1 + margin)),
  };
}

export function calculateStreakDays(activeDates: string[], todayIso: string): number {
  const unique = new Set(activeDates);
  if (unique.size === 0) return 0;

  const cursor = new Date(`${todayIso}T00:00:00`);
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
  if (unit === 'imperial') return `${(weightKg * 2.20462).toFixed(1)} lb`;
  return `${Number(weightKg).toFixed(1)} kg`;
}
