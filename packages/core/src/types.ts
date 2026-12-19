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
export type ActivityLevel = 'sedentary' | 'lightly_active' | 'moderately_active' | 'very_active';
export type UnitSystem = 'metric' | 'imperial';
export type ThemeMode = 'dark' | 'light' | 'system';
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

export interface BMIAssessment {
  bmi: number;
  isAdult: boolean;
  category: string;
  healthyRangeLabel: string;
  guidance: string;
}

export interface DetectedMealItem {
  id: string;
  name: string;
  ingredients: string[];
  estimatedPortionLabel: string;
  grams: number;
  servings: number;
  cookingMethod: string;
  oilOrSauceEstimate: string;
  calories: number;
  protein_g: number;
  carbs_g: number;
  fat_g: number;
  fibre_g: number;
  confidence: 'high' | 'medium' | 'low';
  uncertainIngredients: string[];
}

export interface MealScanResult {
  scan_id?: string;
  meal_summary: string;
  confidence: 'high' | 'medium' | 'low';
  estimated_calorie_range: {
    min: number;
    max: number;
  };
  portion_assumptions: string[];
  uncertain_ingredients: string[];
  items: DetectedMealItem[];
  disclaimer: string;
}

export interface VoiceFoodParseResult {
  transcript: string;
  meal_type: MealType;
  items: DetectedMealItem[];
  estimated_calorie_range: {
    min: number;
    max: number;
  };
  disclaimer: string;
}

export interface DailyJournalEntry {
  id?: string;
  user_id?: string;
  journal_date: string;
  mood: 'great' | 'good' | 'neutral' | 'tired' | 'stressed' | null;
  energy_level: number | null;
  notes: string;
  custom_metrics: Record<string, string | number>;
}
