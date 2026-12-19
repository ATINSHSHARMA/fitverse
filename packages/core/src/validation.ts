import { z } from 'zod';

export const DetectedMealItemSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1).max(140),
  ingredients: z.array(z.string()).default([]),
  estimatedPortionLabel: z.string().min(1).max(120),
  grams: z.coerce.number().positive().max(5000),
  servings: z.coerce.number().positive().max(50).default(1),
  cookingMethod: z.string().max(100).default('Standard home preparation'),
  oilOrSauceEstimate: z.string().max(120).default('Minimal / unconfirmed'),
  calories: z.coerce.number().min(0).max(5000),
  protein_g: z.coerce.number().min(0).max(500),
  carbs_g: z.coerce.number().min(0).max(500),
  fat_g: z.coerce.number().min(0).max(500),
  fibre_g: z.coerce.number().min(0).max(200).default(0),
  confidence: z.enum(['high', 'medium', 'low']).default('medium'),
  uncertainIngredients: z.array(z.string()).default([]),
});

export const ConfirmScannedMealSchema = z.object({
  meal_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  meal_type: z.enum(['breakfast', 'lunch', 'evening_snacks', 'dinner', 'custom']),
  scan_mode: z.enum(['camera', 'voice', 'barcode', 'label']).default('camera'),
  items: z.array(DetectedMealItemSchema).min(1),
});

export const VoiceParseRequestSchema = z.object({
  transcript: z.string().min(2).max(1000),
  language: z.enum(['en', 'hi']).default('en'),
});

export const DailyJournalUpsertSchema = z.object({
  journal_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  mood: z.enum(['great', 'good', 'neutral', 'tired', 'stressed']).nullable().optional(),
  energy_level: z.coerce.number().int().min(1).max(5).nullable().optional(),
  notes: z.string().max(2000).default(''),
  custom_metrics: z.record(z.string(), z.union([z.string(), z.number()])).default({}),
});
