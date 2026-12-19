import { NextResponse } from 'next/server';
import { z } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { calculateBMI, calculateAgeFromDob, computeInitialTargets } from '@fitverse/core';
import { formatLocalDate } from '@/lib/utils';

const OnboardingSchema = z.object({
  full_name: z.string().min(1).max(100),
  age: z.coerce.number().int().min(13).max(100).optional(),
  date_of_birth: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional(),
  gender: z.enum(['male', 'female', 'non_binary', 'prefer_not_to_say']).nullable().optional(),
  height_cm: z.coerce.number().min(80).max(260),
  current_weight_kg: z.coerce.number().min(25).max(350),
  target_weight_kg: z.coerce.number().min(25).max(350),
  fitness_experience: z.enum(['beginner', 'intermediate', 'advanced']),
  primary_goal: z.enum([
    'muscle_gain',
    'fat_loss',
    'weight_maintenance',
    'strength_improvement',
    'general_fitness',
  ]),
  activity_level: z.enum(['sedentary', 'lightly_active', 'moderately_active', 'very_active']).default('moderately_active'),
  gym_availability: z.enum(['full_gym', 'home_basic', 'bodyweight_only', 'hybrid']),
  workout_days_per_week: z.coerce.number().int().min(1).max(7),
  workout_duration_min: z.coerce.number().int().min(15).max(180),
  dietary_preference: z.enum(['vegetarian', 'eggetarian', 'non_vegetarian', 'vegan', 'jain']),
  food_allergies: z.array(z.string()).default([]),
  food_preferences: z.array(z.string()).default([]),
  equipment_availability: z.array(z.string()).default([]),
  preferred_workout_location: z.enum(['gym', 'home', 'outdoor', 'hybrid']),
  preferred_language: z.enum(['en', 'hi']).default('en'),
  privacy_consent: z.boolean().default(true),
});

export async function POST(request: Request) {
  try {
    const supabase = await createClient();
    if (!supabase) {
      return NextResponse.json({ error: 'Supabase not configured' }, { status: 503 });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const json = await request.json();
    const parsed = OnboardingSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Invalid onboarding details', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const resolvedAge =
      calculateAgeFromDob(input.date_of_birth) ?? input.age ?? 25;

    const targets = computeInitialTargets({
      age: resolvedAge,
      gender: input.gender ?? 'prefer_not_to_say',
      heightCm: input.height_cm,
      weightKg: input.current_weight_kg,
      workoutDaysPerWeek: input.workout_days_per_week,
      primaryGoal: input.primary_goal,
    });

    const { error: profileError } = await supabase.from('profiles').upsert({
      id: user.id,
      email: user.email ?? '',
      full_name: input.full_name,
      age: resolvedAge,
      date_of_birth: input.date_of_birth ?? null,
      gender: input.gender ?? null,
      height_cm: input.height_cm,
      current_weight_kg: input.current_weight_kg,
      target_weight_kg: input.target_weight_kg,
      fitness_experience: input.fitness_experience,
      primary_goal: input.primary_goal,
      activity_level: input.activity_level,
      gym_availability: input.gym_availability,
      workout_days_per_week: input.workout_days_per_week,
      workout_duration_min: input.workout_duration_min,
      dietary_preference: input.dietary_preference,
      food_allergies: input.food_allergies,
      food_preferences: input.food_preferences,
      equipment_availability: input.equipment_availability,
      preferred_workout_location: input.preferred_workout_location,
      preferred_language: input.preferred_language,
      privacy_consent_at: input.privacy_consent ? new Date().toISOString() : null,
      onboarding_completed: true,
    });

    if (profileError) {
      return NextResponse.json({ error: profileError.message }, { status: 500 });
    }

    const { error: prefError } = await supabase.from('user_preferences').upsert({
      user_id: user.id,
      calorie_goal: targets.calorie_goal,
      protein_goal_g: targets.protein_goal_g,
      carbs_goal_g: targets.carbs_goal_g,
      fat_goal_g: targets.fat_goal_g,
      fibre_goal_g: targets.fibre_goal_g,
      water_goal_ml: targets.water_goal_ml,
    });

    if (prefError) {
      return NextResponse.json({ error: prefError.message }, { status: 500 });
    }

    // Seed initial weight log for today
    const today = formatLocalDate();
    await supabase.from('weight_logs').upsert(
      {
        user_id: user.id,
        weight_kg: input.current_weight_kg,
        bmi: calculateBMI(input.current_weight_kg, input.height_cm),
        logged_date: today,
        notes: 'Initial onboarding weight',
      },
      { onConflict: 'user_id,logged_date' }
    );

    // Provision a recommended starter workout plan if user has none yet
    const { data: existingPlans } = await supabase
      .from('workout_plans')
      .select('id')
      .eq('user_id', user.id)
      .limit(1);

    if (!existingPlans || existingPlans.length === 0) {
      let splitType: string = 'beginner';
      if (input.fitness_experience !== 'beginner') {
        if (input.workout_days_per_week >= 5) splitType = 'push_pull_legs';
        else if (input.workout_days_per_week === 4) splitType = 'upper_lower';
        else splitType = 'full_body';
      } else if (input.workout_days_per_week >= 4) {
        splitType = 'upper_lower';
      }

      const { data: template } = await supabase
        .from('workout_plans')
        .select('*, workout_days(*, workout_exercises(*))')
        .is('user_id', null)
        .eq('split_type', splitType)
        .limit(1)
        .maybeSingle();

      if (template) {
        const { data: clonedPlan } = await supabase
          .from('workout_plans')
          .insert({
            user_id: user.id,
            name: template.name,
            description: template.description,
            split_type: template.split_type,
            difficulty: template.difficulty,
            days_per_week: input.workout_days_per_week,
            is_template: false,
            is_active: true,
          })
          .select()
          .single();

        if (clonedPlan && Array.isArray(template.workout_days)) {
          for (const day of template.workout_days) {
            const { data: clonedDay } = await supabase
              .from('workout_days')
              .insert({
                plan_id: clonedPlan.id,
                user_id: user.id,
                name: day.name,
                day_order: day.day_order,
                focus_area: day.focus_area,
                notes: day.notes ?? '',
              })
              .select()
              .single();

            if (clonedDay && Array.isArray(day.workout_exercises) && day.workout_exercises.length > 0) {
              await supabase.from('workout_exercises').insert(
                day.workout_exercises.map((ex: {
                  exercise_id: string;
                  exercise_order: number;
                  target_sets: number;
                  target_reps: string;
                  target_weight_kg: number | null;
                  rest_sec: number;
                  notes: string;
                }) => ({
                  workout_day_id: clonedDay.id,
                  exercise_id: ex.exercise_id,
                  user_id: user.id,
                  exercise_order: ex.exercise_order,
                  target_sets: ex.target_sets,
                  target_reps: ex.target_reps,
                  target_weight_kg: ex.target_weight_kg,
                  rest_sec: ex.rest_sec,
                  notes: ex.notes ?? '',
                }))
              );
            }
          }
        }
      }
    }

    // Create initial fitness goal & welcome notification
    await supabase.from('fitness_goals').insert({
      user_id: user.id,
      title: 'Target Body Weight',
      goal_type: 'weight',
      target_value: input.target_weight_kg,
      current_value: input.current_weight_kg,
      unit: 'kg',
      status: 'active',
    });

    await supabase.from('notifications').insert({
      user_id: user.id,
      title: 'Welcome to FITVERSE',
      body: `Your personalized daily target is ${targets.calorie_goal} kcal and ${targets.protein_goal_g}g protein.`,
      type: 'system',
      action_url: '/dashboard',
    });

    return NextResponse.json({ success: true, targets });
  } catch (err) {
    console.error('Onboarding error:', err);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}
