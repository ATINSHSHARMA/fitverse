import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import type { Profile, UserPreferences } from '@/types/database';

export interface AuthSessionData {
  userId: string;
  email: string;
  isPreviewMode: boolean;
  profile: Profile;
  preferences: UserPreferences;
  unreadNotifications: number;
}

const DEFAULT_PREFERENCES: Omit<UserPreferences, 'user_id'> = {
  theme: 'dark',
  unit_system: 'metric',
  currency: 'INR',
  water_goal_ml: 3000,
  sleep_goal_hours: 8,
  step_goal: 8000,
  calorie_goal: 2200,
  protein_goal_g: 140,
  carbs_goal_g: 240,
  fat_goal_g: 65,
  fibre_goal_g: 30,
  notify_workout_reminders: true,
  notify_hydration: true,
  notify_achievements: true,
  privacy_hide_photos: true,
};

export async function requireAppSession(): Promise<AuthSessionData> {
  if (!isSupabaseConfigured()) {
    const nowIso = new Date().toISOString();
    return {
      userId: 'local-preview',
      email: 'preview@fitverse.local',
      isPreviewMode: true,
      profile: {
        id: 'local-preview',
        email: 'preview@fitverse.local',
        full_name: 'FITVERSE Preview',
        avatar_url: null,
        age: 26,
        date_of_birth: '2000-01-01',
        gender: 'prefer_not_to_say',
        height_cm: 174,
        current_weight_kg: 72,
        target_weight_kg: 70,
        fitness_experience: 'intermediate',
        primary_goal: 'muscle_gain',
        activity_level: 'moderately_active',
        gym_availability: 'full_gym',
        workout_days_per_week: 4,
        workout_duration_min: 45,
        dietary_preference: 'vegetarian',
        food_allergies: [],
        food_preferences: [],
        equipment_availability: ['Dumbbells', 'Barbell', 'Cable Machine'],
        preferred_workout_location: 'gym',
        preferred_language: 'en',
        onboarding_completed: true,
        created_at: nowIso,
        updated_at: nowIso,
      },
      preferences: { user_id: 'local-preview', ...DEFAULT_PREFERENCES },
      unreadNotifications: 0,
    };
  }

  const supabase = await createClient();
  if (!supabase) {
    redirect('/login');
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect('/login');
  }

  const [{ data: profile }, { data: prefs }, { count: unreadCount }] = await Promise.all([
    supabase.from('profiles').select('*').eq('id', user.id).maybeSingle(),
    supabase.from('user_preferences').select('*').eq('user_id', user.id).maybeSingle(),
    supabase
      .from('notifications')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', user.id)
      .eq('is_read', false),
  ]);

  if (!profile || !profile.onboarding_completed) {
    redirect('/onboarding');
  }

  return {
    userId: user.id,
    email: user.email ?? profile.email,
    isPreviewMode: false,
    profile: profile as Profile,
    preferences: (prefs as UserPreferences) ?? { user_id: user.id, ...DEFAULT_PREFERENCES },
    unreadNotifications: unreadCount ?? 0,
  };
}
