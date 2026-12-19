export type PrimaryGoal =
  | 'muscle_gain'
  | 'fat_loss'
  | 'weight_maintenance'
  | 'strength_improvement'
  | 'general_fitness';

export type FitnessExperience = 'beginner' | 'intermediate' | 'advanced';
export type GymAvailability = 'full_gym' | 'home_basic' | 'bodyweight_only' | 'hybrid';
export type DietaryPreference = 'vegetarian' | 'eggetarian' | 'non_vegetarian' | 'vegan' | 'jain';
export type WorkoutLocation = 'gym' | 'home' | 'outdoor' | 'hybrid';
export type UnitSystem = 'metric' | 'imperial';
export type ThemeMode = 'dark' | 'light' | 'system';
export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
export type SupportedLanguage = 'en' | 'hi';

export type MuscleGroup =
  | 'chest'
  | 'back'
  | 'shoulders'
  | 'biceps'
  | 'triceps'
  | 'legs'
  | 'glutes'
  | 'core'
  | 'cardio'
  | 'full_body';

export type MealType = 'breakfast' | 'lunch' | 'evening_snacks' | 'dinner' | 'custom';
export type FoodSourceType = 'verified_label' | 'estimated_standard';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  age: number | null;
  date_of_birth?: string | null;
  gender: 'male' | 'female' | 'non_binary' | 'prefer_not_to_say' | null;
  height_cm: number | null;
  current_weight_kg: number | null;
  target_weight_kg: number | null;
  fitness_experience: FitnessExperience;
  primary_goal: PrimaryGoal;
  activity_level?: ActivityLevel | null;
  gym_availability: GymAvailability;
  workout_days_per_week: number;
  workout_duration_min: number;
  dietary_preference: DietaryPreference;
  food_allergies: string[];
  food_preferences?: string[];
  equipment_availability: string[];
  preferred_workout_location: WorkoutLocation;
  preferred_language?: SupportedLanguage;
  privacy_consent_at?: string | null;
  ai_image_retention?: 'discard_after_analysis' | 'keep_30_days';
  onboarding_completed: boolean;
  created_at: string;
  updated_at: string;
}

export interface UserPreferences {
  user_id: string;
  theme: ThemeMode;
  unit_system: UnitSystem;
  currency: 'INR' | 'USD';
  water_goal_ml: number;
  sleep_goal_hours: number;
  step_goal: number;
  calorie_goal: number;
  protein_goal_g: number;
  carbs_goal_g: number;
  fat_goal_g: number;
  fibre_goal_g: number;
  notify_workout_reminders: boolean;
  notify_hydration: boolean;
  notify_achievements: boolean;
  privacy_hide_photos: boolean;
}

export interface Exercise {
  id: string;
  user_id: string | null;
  name: string;
  slug: string;
  muscle_group: MuscleGroup;
  secondary_muscles: string[];
  equipment: string;
  difficulty: FitnessExperience;
  instructions: string[];
  default_sets: number;
  default_reps: string;
  default_rest_sec: number;
  media_url: string | null;
  is_custom: boolean;
  common_mistakes?: string[];
  substitutions?: string[];
}

export interface WorkoutPlan {
  id: string;
  user_id: string | null;
  name: string;
  description: string;
  split_type: 'push_pull_legs' | 'upper_lower' | 'bro_split' | 'full_body' | 'beginner' | 'custom';
  difficulty: FitnessExperience;
  days_per_week: number;
  is_template: boolean;
  is_active: boolean;
  created_at: string;
  workout_days?: WorkoutDay[];
}

export interface WorkoutDay {
  id: string;
  plan_id: string;
  user_id: string | null;
  name: string;
  day_order: number;
  focus_area: string;
  notes: string;
  workout_exercises?: WorkoutExercise[];
}

export interface WorkoutExercise {
  id: string;
  workout_day_id: string;
  exercise_id: string;
  user_id: string | null;
  exercise_order: number;
  target_sets: number;
  target_reps: string;
  target_weight_kg: number | null;
  rest_sec: number;
  notes: string;
  exercise?: Exercise;
}

export interface WorkoutSession {
  id: string;
  user_id: string;
  workout_day_id: string | null;
  name: string;
  status: 'in_progress' | 'paused' | 'completed' | 'cancelled';
  started_at: string;
  paused_at: string | null;
  completed_at: string | null;
  total_paused_sec: number;
  duration_sec: number;
  total_sets: number;
  total_reps: number;
  total_volume_kg: number;
  notes: string;
  workout_sets?: WorkoutSet[];
}

export interface WorkoutSet {
  id: string;
  session_id: string;
  exercise_id: string;
  user_id: string;
  set_number: number;
  reps: number;
  weight_kg: number;
  rpe: number | null;
  is_warmup: boolean;
  is_pr: boolean;
  completed: boolean;
  created_at: string;
  exercise?: Exercise;
}

export interface PersonalRecord {
  id: string;
  user_id: string;
  exercise_id: string;
  session_id: string | null;
  max_weight_kg: number;
  max_reps: number;
  estimated_1rm_kg: number;
  achieved_at: string;
  exercise?: Exercise;
}

export interface FoodItem {
  id: string;
  user_id: string | null;
  name: string;
  brand_or_region: string;
  category: string;
  serving_size_g: number;
  serving_label: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
  source_type: FoodSourceType;
  is_indian_food: boolean;
  is_recipe: boolean;
  recipe_ingredients?: Array<{ name: string; grams: number }> | null;
}

export interface Meal {
  id: string;
  user_id: string;
  meal_date: string;
  meal_type: MealType;
  name: string;
  is_planned: boolean;
  is_favorite: boolean;
  notes: string;
  meal_entries?: MealEntry[];
}

export interface MealEntry {
  id: string;
  meal_id: string;
  food_item_id: string | null;
  user_id: string;
  food_name: string;
  quantity: number;
  grams: number;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
  source_type: FoodSourceType;
  logged_at: string;
}

export interface WeightLog {
  id: string;
  user_id: string;
  weight_kg: number;
  body_fat_pct: number | null;
  bmi: number | null;
  logged_date: string;
  notes: string;
  created_at: string;
}

export interface BodyMeasurement {
  id: string;
  user_id: string;
  measured_date: string;
  chest_cm: number | null;
  waist_cm: number | null;
  hip_cm: number | null;
  arm_cm: number | null;
  thigh_cm: number | null;
  neck_cm?: number | null;
  notes: string;
}

export interface ProgressPhoto {
  id: string;
  user_id: string;
  storage_path: string;
  signed_url?: string;
  photo_date: string;
  pose: 'front' | 'side' | 'back' | 'other';
  weight_kg: number | null;
  notes: string;
}

export interface WaterLog {
  id: string;
  user_id: string;
  amount_ml: number;
  logged_date: string;
  logged_at: string;
}

export interface SleepLog {
  id: string;
  user_id: string;
  sleep_date: string;
  bedtime: string;
  wake_time: string;
  duration_minutes: number;
  quality_rating: number | null;
  notes: string;
}

export interface ActivityLog {
  id: string;
  user_id: string;
  activity_date: string;
  activity_type: 'steps' | 'walking' | 'running' | 'cycling' | 'other';
  steps: number;
  duration_minutes: number;
  distance_km: number;
  calories_burned_est: number;
  source: 'manual' | 'health_connect' | 'apple_health';
  notes: string;
}

export interface Achievement {
  id: string;
  code: string;
  title: string;
  description: string;
  icon: string;
  category: string;
  threshold: number;
  xp: number;
}

export interface UserAchievement {
  id: string;
  user_id: string;
  achievement_id: string;
  unlocked_at: string;
  achievement?: Achievement;
}

export interface NotificationItem {
  id: string;
  user_id: string;
  title: string;
  body: string;
  type: 'streak' | 'pr' | 'reminder' | 'ai' | 'system';
  is_read: boolean;
  action_url: string | null;
  created_at: string;
}
