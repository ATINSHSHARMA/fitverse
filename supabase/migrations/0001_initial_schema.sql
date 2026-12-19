-- FITVERSE PostgreSQL Schema & Row Level Security
-- Migration 0001: Core tables, indexes, triggers, RLS policies, and Storage bucket

create extension if not exists "pgcrypto";

-- ============================================================================
-- HELPER FUNCTIONS
-- ============================================================================
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- 1. PROFILES & USER PREFERENCES & GOALS
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  full_name text not null default '',
  avatar_url text,
  age integer check (age is null or (age >= 13 and age <= 110)),
  gender text check (gender is null or gender in ('male', 'female', 'non_binary', 'prefer_not_to_say')),
  height_cm numeric(5,2) check (height_cm is null or (height_cm >= 80 and height_cm <= 260)),
  current_weight_kg numeric(5,2) check (current_weight_kg is null or (current_weight_kg >= 25 and current_weight_kg <= 350)),
  target_weight_kg numeric(5,2) check (target_weight_kg is null or (target_weight_kg >= 25 and target_weight_kg <= 350)),
  fitness_experience text default 'beginner' check (fitness_experience in ('beginner', 'intermediate', 'advanced')),
  primary_goal text default 'general_fitness' check (primary_goal in ('muscle_gain', 'fat_loss', 'weight_maintenance', 'strength_improvement', 'general_fitness')),
  gym_availability text default 'full_gym' check (gym_availability in ('full_gym', 'home_basic', 'bodyweight_only', 'hybrid')),
  workout_days_per_week integer default 4 check (workout_days_per_week between 1 and 7),
  workout_duration_min integer default 45 check (workout_duration_min between 15 and 180),
  dietary_preference text default 'non_vegetarian' check (dietary_preference in ('vegetarian', 'eggetarian', 'non_vegetarian', 'vegan', 'jain')),
  food_allergies text[] not null default '{}',
  equipment_availability text[] not null default '{}',
  preferred_workout_location text default 'gym' check (preferred_workout_location in ('gym', 'home', 'outdoor', 'hybrid')),
  onboarding_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create table if not exists public.user_preferences (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  theme text not null default 'dark' check (theme in ('dark', 'light')),
  unit_system text not null default 'metric' check (unit_system in ('metric', 'imperial')),
  currency text not null default 'INR' check (currency in ('INR', 'USD')),
  water_goal_ml integer not null default 3000 check (water_goal_ml between 500 and 10000),
  sleep_goal_hours numeric(3,1) not null default 8.0 check (sleep_goal_hours between 4.0 and 14.0),
  step_goal integer not null default 8000 check (step_goal between 1000 and 50000),
  calorie_goal integer not null default 2200 check (calorie_goal between 1000 and 8000),
  protein_goal_g integer not null default 140 check (protein_goal_g between 30 and 500),
  carbs_goal_g integer not null default 240 check (carbs_goal_g between 20 and 1000),
  fat_goal_g integer not null default 65 check (fat_goal_g between 15 and 300),
  fibre_goal_g integer not null default 30 check (fibre_goal_g between 10 and 150),
  notify_workout_reminders boolean not null default true,
  notify_hydration boolean not null default true,
  notify_achievements boolean not null default true,
  privacy_hide_photos boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger set_user_preferences_updated_at
before update on public.user_preferences
for each row execute function public.set_updated_at();

create table if not exists public.fitness_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  goal_type text not null check (goal_type in ('weight', 'workouts_per_week', 'strength', 'hydration', 'steps', 'sleep', 'custom')),
  target_value numeric(10,2) not null,
  current_value numeric(10,2) not null default 0,
  unit text not null,
  target_date date,
  status text not null default 'active' check (status in ('active', 'achieved', 'paused')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_fitness_goals_user on public.fitness_goals(user_id, status);
create trigger set_fitness_goals_updated_at
before update on public.fitness_goals
for each row execute function public.set_updated_at();

-- ============================================================================
-- 2. WORKOUT MANAGEMENT TABLES
-- ============================================================================
create table if not exists public.exercises (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  slug text not null,
  muscle_group text not null check (muscle_group in ('chest', 'back', 'shoulders', 'biceps', 'triceps', 'legs', 'glutes', 'core', 'cardio', 'full_body')),
  secondary_muscles text[] not null default '{}',
  equipment text not null default 'Bodyweight',
  difficulty text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  instructions text[] not null default '{}',
  default_sets integer not null default 3 check (default_sets between 1 and 20),
  default_reps text not null default '10-12',
  default_rest_sec integer not null default 90 check (default_rest_sec between 15 and 600),
  media_url text,
  is_custom boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_exercises_muscle_group on public.exercises(muscle_group);
create index if not exists idx_exercises_user on public.exercises(user_id);

create table if not exists public.workout_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  description text not null default '',
  split_type text not null default 'custom' check (split_type in ('push_pull_legs', 'upper_lower', 'bro_split', 'full_body', 'beginner', 'custom')),
  difficulty text not null default 'beginner' check (difficulty in ('beginner', 'intermediate', 'advanced')),
  days_per_week integer not null default 3 check (days_per_week between 1 and 7),
  is_template boolean not null default false,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workout_plans_user on public.workout_plans(user_id);
create trigger set_workout_plans_updated_at
before update on public.workout_plans
for each row execute function public.set_updated_at();

create table if not exists public.workout_days (
  id uuid primary key default gen_random_uuid(),
  plan_id uuid not null references public.workout_plans(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  day_order integer not null default 1,
  focus_area text not null default '',
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_days_plan on public.workout_days(plan_id, day_order);

create table if not exists public.workout_exercises (
  id uuid primary key default gen_random_uuid(),
  workout_day_id uuid not null references public.workout_days(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  user_id uuid references public.profiles(id) on delete cascade,
  exercise_order integer not null default 1,
  target_sets integer not null default 3 check (target_sets between 1 and 20),
  target_reps text not null default '10-12',
  target_weight_kg numeric(6,2),
  rest_sec integer not null default 90 check (rest_sec between 15 and 600),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_exercises_day on public.workout_exercises(workout_day_id, exercise_order);

create table if not exists public.workout_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  workout_day_id uuid references public.workout_days(id) on delete set null,
  name text not null,
  status text not null default 'in_progress' check (status in ('in_progress', 'paused', 'completed', 'cancelled')),
  started_at timestamptz not null default now(),
  paused_at timestamptz,
  completed_at timestamptz,
  total_paused_sec integer not null default 0,
  duration_sec integer not null default 0,
  total_sets integer not null default 0,
  total_reps integer not null default 0,
  total_volume_kg numeric(10,2) not null default 0,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_workout_sessions_user_date on public.workout_sessions(user_id, started_at desc);
create trigger set_workout_sessions_updated_at
before update on public.workout_sessions
for each row execute function public.set_updated_at();

create table if not exists public.workout_sets (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.workout_sessions(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  set_number integer not null check (set_number >= 1),
  reps integer not null check (reps >= 0 and reps <= 500),
  weight_kg numeric(6,2) not null default 0 check (weight_kg >= 0 and weight_kg <= 1000),
  rpe numeric(3,1) check (rpe is null or (rpe >= 1 and rpe <= 10)),
  is_warmup boolean not null default false,
  is_pr boolean not null default false,
  completed boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists idx_workout_sets_session on public.workout_sets(session_id, exercise_id, set_number);
create index if not exists idx_workout_sets_user on public.workout_sets(user_id, created_at desc);

create table if not exists public.personal_records (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  exercise_id uuid not null references public.exercises(id) on delete cascade,
  session_id uuid references public.workout_sessions(id) on delete set null,
  max_weight_kg numeric(6,2) not null default 0,
  max_reps integer not null default 0,
  estimated_1rm_kg numeric(6,2) not null default 0,
  achieved_at timestamptz not null default now(),
  unique(user_id, exercise_id)
);

create index if not exists idx_personal_records_user on public.personal_records(user_id, achieved_at desc);

-- ============================================================================
-- 3. NUTRITION & FOOD DATABASE TABLES
-- ============================================================================
create table if not exists public.food_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references public.profiles(id) on delete cascade,
  name text not null,
  brand_or_region text not null default 'Standard Indian',
  category text not null default 'general',
  serving_size_g numeric(7,2) not null default 100 check (serving_size_g > 0),
  serving_label text not null default '100g',
  calories numeric(7,2) not null check (calories >= 0),
  protein_g numeric(6,2) not null check (protein_g >= 0),
  carbs_g numeric(6,2) not null check (carbs_g >= 0),
  fat_g numeric(6,2) not null check (fat_g >= 0),
  fibre_g numeric(6,2) not null default 0 check (fibre_g >= 0),
  source_type text not null default 'estimated_standard' check (source_type in ('verified_label', 'estimated_standard')),
  is_indian_food boolean not null default false,
  is_recipe boolean not null default false,
  recipe_ingredients jsonb,
  created_at timestamptz not null default now()
);

create index if not exists idx_food_items_name on public.food_items(name);
create index if not exists idx_food_items_user on public.food_items(user_id);

create table if not exists public.favorite_foods (
  user_id uuid not null references public.profiles(id) on delete cascade,
  food_item_id uuid not null references public.food_items(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, food_item_id)
);

create table if not exists public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  meal_date date not null default current_date,
  meal_type text not null check (meal_type in ('breakfast', 'lunch', 'evening_snacks', 'dinner', 'custom')),
  name text not null default '',
  is_planned boolean not null default false,
  is_favorite boolean not null default false,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_meals_user_date on public.meals(user_id, meal_date desc);
create trigger set_meals_updated_at
before update on public.meals
for each row execute function public.set_updated_at();

create table if not exists public.meal_entries (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null references public.meals(id) on delete cascade,
  food_item_id uuid references public.food_items(id) on delete set null,
  user_id uuid not null references public.profiles(id) on delete cascade,
  food_name text not null,
  quantity numeric(7,2) not null default 1 check (quantity > 0),
  grams numeric(7,2) not null check (grams > 0),
  calories numeric(7,2) not null check (calories >= 0),
  protein_g numeric(6,2) not null check (protein_g >= 0),
  carbs_g numeric(6,2) not null check (carbs_g >= 0),
  fat_g numeric(6,2) not null check (fat_g >= 0),
  fibre_g numeric(6,2) not null default 0 check (fibre_g >= 0),
  source_type text not null default 'estimated_standard' check (source_type in ('verified_label', 'estimated_standard')),
  logged_at timestamptz not null default now()
);

create index if not exists idx_meal_entries_meal on public.meal_entries(meal_id);
create index if not exists idx_meal_entries_user_time on public.meal_entries(user_id, logged_at desc);

-- ============================================================================
-- 4. BODY TRANSFORMATION & PROGRESS PHOTOS
-- ============================================================================
create table if not exists public.weight_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  weight_kg numeric(5,2) not null check (weight_kg >= 25 and weight_kg <= 350),
  body_fat_pct numeric(4,1) check (body_fat_pct is null or (body_fat_pct >= 2 and body_fat_pct <= 70)),
  bmi numeric(4,1),
  logged_date date not null default current_date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  unique(user_id, logged_date)
);

create index if not exists idx_weight_logs_user_date on public.weight_logs(user_id, logged_date desc);

create table if not exists public.body_measurements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  measured_date date not null default current_date,
  chest_cm numeric(5,1),
  waist_cm numeric(5,1),
  hip_cm numeric(5,1),
  arm_cm numeric(5,1),
  thigh_cm numeric(5,1),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_body_measurements_user_date on public.body_measurements(user_id, measured_date desc);

create table if not exists public.progress_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  storage_path text not null,
  photo_date date not null default current_date,
  pose text not null default 'front' check (pose in ('front', 'side', 'back', 'other')),
  weight_kg numeric(5,2),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_progress_photos_user_date on public.progress_photos(user_id, photo_date desc);

-- ============================================================================
-- 5. WATER, SLEEP & ACTIVITY LOGS
-- ============================================================================
create table if not exists public.water_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  amount_ml integer not null check (amount_ml > 0 and amount_ml <= 5000),
  logged_date date not null default current_date,
  logged_at timestamptz not null default now()
);

create index if not exists idx_water_logs_user_date on public.water_logs(user_id, logged_date desc);

create table if not exists public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  sleep_date date not null default current_date,
  bedtime timestamptz not null,
  wake_time timestamptz not null,
  duration_minutes integer not null check (duration_minutes > 0 and duration_minutes <= 1440),
  quality_rating integer check (quality_rating is null or (quality_rating between 1 and 5)),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_sleep_logs_user_date on public.sleep_logs(user_id, sleep_date desc);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_date date not null default current_date,
  activity_type text not null check (activity_type in ('steps', 'walking', 'running', 'cycling', 'other')),
  steps integer not null default 0 check (steps >= 0 and steps <= 200000),
  duration_minutes integer not null default 0 check (duration_minutes >= 0 and duration_minutes <= 1440),
  distance_km numeric(6,2) not null default 0 check (distance_km >= 0),
  calories_burned_est integer not null default 0 check (calories_burned_est >= 0),
  source text not null default 'manual' check (source in ('manual', 'health_connect', 'apple_health')),
  notes text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_activity_logs_user_date on public.activity_logs(user_id, activity_date desc);

-- ============================================================================
-- 6. GAMIFICATION, NOTIFICATIONS & AI CONVERSATIONS
-- ============================================================================
create table if not exists public.achievements (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  title text not null,
  description text not null,
  icon text not null,
  category text not null,
  threshold integer not null default 1,
  xp integer not null default 50
);

create table if not exists public.user_achievements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  achievement_id uuid not null references public.achievements(id) on delete cascade,
  unlocked_at timestamptz not null default now(),
  unique(user_id, achievement_id)
);

create index if not exists idx_user_achievements_user on public.user_achievements(user_id);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null,
  body text not null,
  type text not null default 'system' check (type in ('streak', 'pr', 'reminder', 'ai', 'system')),
  is_read boolean not null default false,
  action_url text,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user on public.notifications(user_id, is_read, created_at desc);

create table if not exists public.ai_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null default 'FITVERSE Coach Session',
  messages jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_ai_conversations_user on public.ai_conversations(user_id, updated_at desc);
create trigger set_ai_conversations_updated_at
before update on public.ai_conversations
for each row execute function public.set_updated_at();

-- ============================================================================
-- 7. AUTH SIGNUP TRIGGER (Auto-provision profile & preferences)
-- ============================================================================
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, avatar_url)
  values (
    new.id,
    coalesce(new.email, ''),
    coalesce(new.raw_user_meta_data->>'full_name', new.raw_user_meta_data->>'name', ''),
    new.raw_user_meta_data->>'avatar_url'
  )
  on conflict (id) do nothing;

  insert into public.user_preferences (user_id)
  values (new.id)
  on conflict (user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

-- ============================================================================
-- 8. ROW LEVEL SECURITY (RLS) POLICIES
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.user_preferences enable row level security;
alter table public.fitness_goals enable row level security;
alter table public.exercises enable row level security;
alter table public.workout_plans enable row level security;
alter table public.workout_days enable row level security;
alter table public.workout_exercises enable row level security;
alter table public.workout_sessions enable row level security;
alter table public.workout_sets enable row level security;
alter table public.personal_records enable row level security;
alter table public.food_items enable row level security;
alter table public.favorite_foods enable row level security;
alter table public.meals enable row level security;
alter table public.meal_entries enable row level security;
alter table public.weight_logs enable row level security;
alter table public.body_measurements enable row level security;
alter table public.progress_photos enable row level security;
alter table public.water_logs enable row level security;
alter table public.sleep_logs enable row level security;
alter table public.activity_logs enable row level security;
alter table public.achievements enable row level security;
alter table public.user_achievements enable row level security;
alter table public.notifications enable row level security;
alter table public.ai_conversations enable row level security;

-- Profiles: own data only
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = id);
create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = id);

-- User preferences: own data only
create policy "prefs_all_own" on public.user_preferences for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Fitness goals: own data only
create policy "goals_all_own" on public.fitness_goals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Exercises: readable if global (user_id is null) or owned by user; writable only if owned by user
create policy "exercises_select" on public.exercises for select using (user_id is null or auth.uid() = user_id);
create policy "exercises_insert_own" on public.exercises for insert with check (auth.uid() = user_id);
create policy "exercises_update_own" on public.exercises for update using (auth.uid() = user_id);
create policy "exercises_delete_own" on public.exercises for delete using (auth.uid() = user_id);

-- Workout plans: readable if template (user_id is null) or owned by user; writable only if owned by user
create policy "plans_select" on public.workout_plans for select using (user_id is null or auth.uid() = user_id);
create policy "plans_insert_own" on public.workout_plans for insert with check (auth.uid() = user_id);
create policy "plans_update_own" on public.workout_plans for update using (auth.uid() = user_id);
create policy "plans_delete_own" on public.workout_plans for delete using (auth.uid() = user_id);

-- Workout days: readable if template day (user_id is null) or owned by user; writable only if owned by user
create policy "days_select" on public.workout_days for select using (user_id is null or auth.uid() = user_id);
create policy "days_insert_own" on public.workout_days for insert with check (auth.uid() = user_id);
create policy "days_update_own" on public.workout_days for update using (auth.uid() = user_id);
create policy "days_delete_own" on public.workout_days for delete using (auth.uid() = user_id);

-- Workout exercises: readable if template (user_id is null) or owned by user; writable only if owned by user
create policy "wex_select" on public.workout_exercises for select using (user_id is null or auth.uid() = user_id);
create policy "wex_insert_own" on public.workout_exercises for insert with check (auth.uid() = user_id);
create policy "wex_update_own" on public.workout_exercises for update using (auth.uid() = user_id);
create policy "wex_delete_own" on public.workout_exercises for delete using (auth.uid() = user_id);

-- Strictly user-owned operational tables
create policy "sessions_all_own" on public.workout_sessions for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "sets_all_own" on public.workout_sets for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "prs_all_own" on public.personal_records for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Food items: readable if global (user_id is null) or owned; writable only if owned
create policy "foods_select" on public.food_items for select using (user_id is null or auth.uid() = user_id);
create policy "foods_insert_own" on public.food_items for insert with check (auth.uid() = user_id);
create policy "foods_update_own" on public.food_items for update using (auth.uid() = user_id);
create policy "foods_delete_own" on public.food_items for delete using (auth.uid() = user_id);

create policy "fav_foods_all_own" on public.favorite_foods for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "meals_all_own" on public.meals for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "meal_entries_all_own" on public.meal_entries for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "weight_logs_all_own" on public.weight_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "body_measurements_all_own" on public.body_measurements for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "progress_photos_all_own" on public.progress_photos for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "water_logs_all_own" on public.water_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "sleep_logs_all_own" on public.sleep_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "activity_logs_all_own" on public.activity_logs for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- Achievements: catalog readable by all authenticated users; user_achievements own only
create policy "achievements_select_all" on public.achievements for select to authenticated using (true);
create policy "user_achievements_select_own" on public.user_achievements for select using (auth.uid() = user_id);
create policy "user_achievements_insert_own" on public.user_achievements for insert with check (auth.uid() = user_id);

create policy "notifications_all_own" on public.notifications for all using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "ai_conversations_all_own" on public.ai_conversations for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

-- ============================================================================
-- 9. SUPABASE STORAGE BUCKET FOR PRIVATE PROGRESS PHOTOS
-- ============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'progress-photos',
  'progress-photos',
  false,
  5242880,
  array['image/jpeg', 'image/png', 'image/webp']
)
on conflict (id) do nothing;

create policy "progress_photos_bucket_select_own"
on storage.objects for select
using (
  bucket_id = 'progress-photos'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "progress_photos_bucket_insert_own"
on storage.objects for insert
with check (
  bucket_id = 'progress-photos'
  and auth.uid()::text = (storage.foldername(name))[1]
);

create policy "progress_photos_bucket_delete_own"
on storage.objects for delete
using (
  bucket_id = 'progress-photos'
  and auth.uid()::text = (storage.foldername(name))[1]
);
