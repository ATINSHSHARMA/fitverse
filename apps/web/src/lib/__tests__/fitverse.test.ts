import { describe, expect, it } from 'vitest';
import {
  assessBMI,
  calculateAgeFromDob,
  ConfirmScannedMealSchema,
  DailyJournalUpsertSchema,
  estimateMealCalorieRange,
  VoiceParseRequestSchema,
} from '@fitverse/core';
import {
  calculateBMI,
  calculateDailyFitnessScore,
  calculateStreakDays,
  computeInitialTargets,
  estimateActivityCalories,
  estimateOneRepMax,
  scaleNutrition,
} from '../fitness-math';
import { buildCoachSystemPrompt, evaluatePromptSafety } from '../ai-guardrails';
import { checkRateLimit } from '../rate-limit';

describe('FITVERSE Fitness & Nutrition Math', () => {
  it('computes BMI accurately in metric units', () => {
    expect(calculateBMI(70, 175)).toBe(22.9);
    expect(calculateBMI(0, 175)).toBe(0);
  });

  it('applies WHO adult BMI categories and guards under-18 users', () => {
    const adult = assessBMI(70, 175, 25);
    expect(adult.isAdult).toBe(true);
    expect(adult.category).toBe('Normal range');

    const youth = assessBMI(50, 160, 15);
    expect(youth.isAdult).toBe(false);
    expect(youth.category).toContain('Under 18');
    expect(youth.guidance).toContain('growth percentiles');
  });

  it('calculates age accurately from date of birth', () => {
    expect(calculateAgeFromDob('2000-05-10', new Date('2026-12-19T00:00:00'))).toBe(26);
    expect(calculateAgeFromDob('2012-12-25', new Date('2026-12-19T00:00:00'))).toBe(13);
  });

  it('estimates 1RM using Epley formula', () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
    expect(estimateOneRepMax(100, 10)).toBe(133.3);
  });

  it('enforces safe calorie floor for fat loss targets', () => {
    const targets = computeInitialTargets({
      age: 45,
      gender: 'female',
      heightCm: 150,
      weightKg: 48,
      workoutDaysPerWeek: 2,
      primaryGoal: 'fat_loss',
    });
    expect(targets.calorie_goal).toBeGreaterThanOrEqual(1300);
    expect(targets.protein_goal_g).toBeGreaterThanOrEqual(60);
    expect(targets.water_goal_ml).toBeGreaterThanOrEqual(2200);
  });

  it('scales Indian food nutrition linearly by grams', () => {
    const roti = {
      serving_size_g: 40,
      calories: 110,
      protein_g: 3.6,
      carbs_g: 22,
      fat_g: 0.8,
      fibre_g: 3.2,
    };
    const twoRotis = scaleNutrition(roti, 80);
    expect(twoRotis.calories).toBe(220);
    expect(twoRotis.protein_g).toBe(7.2);
    expect(twoRotis.carbs_g).toBe(44);
  });

  it('computes photo meal calorie uncertainty ranges', () => {
    const med = estimateMealCalorieRange(500, 'medium');
    expect(med.min).toBe(410);
    expect(med.max).toBe(590);
  });

  it('computes composite Daily Fitness Score within 0-100', () => {
    const full = calculateDailyFitnessScore({
      workoutCompletedToday: true,
      caloriesLogged: 2200,
      calorieGoal: 2200,
      proteinLoggedG: 140,
      proteinGoalG: 140,
      waterMl: 3000,
      waterGoalMl: 3000,
      steps: 8000,
      stepGoal: 8000,
      sleepHours: 8,
      sleepGoalHours: 8,
    });
    expect(full.score).toBe(100);

    const zero = calculateDailyFitnessScore({
      workoutCompletedToday: false,
      caloriesLogged: 0,
      calorieGoal: 2200,
      proteinLoggedG: 0,
      proteinGoalG: 140,
      waterMl: 0,
      waterGoalMl: 3000,
      steps: 0,
      stepGoal: 8000,
      sleepHours: 0,
      sleepGoalHours: 8,
    });
    expect(zero.score).toBe(0);
  });

  it('calculates consecutive workout streaks allowing today to be pending if yesterday logged', () => {
    const streak = calculateStreakDays(['2026-12-16', '2026-12-17', '2026-12-18'], '2026-12-19');
    expect(streak).toBe(3);

    const broken = calculateStreakDays(['2026-12-15'], '2026-12-19');
    expect(broken).toBe(0);
  });

  it('estimates MET activity calories reasonably', () => {
    const kcal = estimateActivityCalories('running', 30, 4500, 70);
    expect(kcal).toBeGreaterThan(250);
  });
});

describe('FITVERSE 2.0 Validation, Rate Limiter & Guardrails', () => {
  it('validates meal scan confirmation, voice, and journal schemas', () => {
    expect(
      ConfirmScannedMealSchema.safeParse({
        meal_date: '2026-12-19',
        meal_type: 'lunch',
        scan_mode: 'camera',
        items: [
          {
            id: '1',
            name: '2 Rotis',
            grams: 80,
            servings: 2,
            estimatedPortionLabel: '2 rotis',
            calories: 220,
            protein_g: 7.2,
            carbs_g: 44,
            fat_g: 1.6,
          },
        ],
      }).success
    ).toBe(true);

    expect(
      VoiceParseRequestSchema.safeParse({
        transcript: 'I ate two eggs and one banana',
        language: 'en',
      }).success
    ).toBe(true);

    expect(
      DailyJournalUpsertSchema.safeParse({
        journal_date: '2026-12-19',
        mood: 'good',
        energy_level: 4,
        notes: 'Strong session',
        custom_metrics: { creatine_g: 5 },
      }).success
    ).toBe(true);
  });

  it('enforces sliding-window rate limits', () => {
    const key = `test-rl-${Date.now()}`;
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(true);
    expect(checkRateLimit(key, 2, 60_000).allowed).toBe(false);
  });

  it('blocks unsafe crash diets and injects medical guidance', () => {
    const crash = evaluatePromptSafety('Give me a 500 calorie diet to lose 10 kg in a week');
    expect(crash.safeToSendToModel).toBe(false);

    const med = evaluatePromptSafety('I feel sharp chest pain during bench press');
    expect(med.medicalWarning).toBe(true);
    expect(buildCoachSystemPrompt('{"workouts":[]}', med.medicalWarning)).toContain(
      'professional medical evaluation'
    );
  });
});
