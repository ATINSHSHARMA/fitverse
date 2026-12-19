-- FITVERSE 2.0 Schema Upgrade Migration
-- Adds DOB/activity/privacy consent, neck measurement, exercise substitutions/mistakes,
-- barcode/external food metadata, daily_journals, and meal_scan_logs with strict RLS.

alter table public.profiles
  add column if not exists date_of_birth date,
  add column if not exists activity_level text default 'moderately_active'
    check (activity_level is null or activity_level in ('sedentary', 'lightly_active', 'moderately_active', 'very_active')),
  add column if not exists food_preferences text[] not null default '{}',
  add column if not exists preferred_language text not null default 'en'
    check (preferred_language in ('en', 'hi')),
  add column if not exists privacy_consent_at timestamptz,
  add column if not exists ai_image_retention text not null default 'discard_after_analysis'
    check (ai_image_retention in ('discard_after_analysis', 'keep_30_days'));

alter table public.user_preferences
  drop constraint if exists user_preferences_theme_check;
alter table public.user_preferences
  add constraint user_preferences_theme_check check (theme in ('dark', 'light', 'system'));

alter table public.exercises
  add column if not exists common_mistakes text[] not null default '{}',
  add column if not exists substitutions text[] not null default '{}';

alter table public.body_measurements
  add column if not exists neck_cm numeric(5,1);

alter table public.food_items
  add column if not exists barcode text,
  add column if not exists external_source text not null default 'curated_indian'
    check (external_source in ('curated_indian', 'usda_fdc', 'open_food_facts', 'custom'));

create index if not exists idx_food_items_barcode on public.food_items(barcode) where barcode is not null;

-- Daily Self-Tracking Journal
create table if not exists public.daily_journals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  journal_date date not null default current_date,
  mood text check (mood is null or mood in ('great', 'good', 'neutral', 'tired', 'stressed')),
  energy_level integer check (energy_level is null or (energy_level between 1 and 5)),
  notes text not null default '',
  custom_metrics jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, journal_date)
);

create index if not exists idx_daily_journals_user_date on public.daily_journals(user_id, journal_date desc);
create trigger set_daily_journals_updated_at
before update on public.daily_journals
for each row execute function public.set_updated_at();

alter table public.daily_journals enable row level security;
create policy "daily_journals_all_own"
on public.daily_journals for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- AI Meal Scanner & Voice Log Audit Trail (metadata only; no raw photo retention by default)
create table if not exists public.meal_scan_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  scan_mode text not null check (scan_mode in ('camera', 'voice', 'barcode', 'label')),
  detected_items jsonb not null default '[]'::jsonb,
  confidence text not null default 'medium' check (confidence in ('high', 'medium', 'low')),
  estimated_min_kcal integer not null default 0,
  estimated_max_kcal integer not null default 0,
  confirmed boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_meal_scan_logs_user on public.meal_scan_logs(user_id, created_at desc);
alter table public.meal_scan_logs enable row level security;
create policy "meal_scan_logs_all_own"
on public.meal_scan_logs for all
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

-- Enrich key seeded exercises with common mistakes and substitutions
update public.exercises
set
  common_mistakes = array['Flaring elbows out to 90 degrees', 'Bouncing the bar off the chest', 'Lifting hips off the bench'],
  substitutions = array['Incline Dumbbell Press', 'Push-Ups']
where id = '10000000-0000-0000-0000-000000000001';

update public.exercises
set
  common_mistakes = array['Knees caving inward on ascent', 'Rounding lower back at depth', 'Cutting depth too high'],
  substitutions = array['Goblet Squat', 'Leg Press']
where id = '10000000-0000-0000-0000-000000000018';

update public.exercises
set
  common_mistakes = array['Rounding lumbar spine on setup', 'Jerking the bar instead of pulling slack', 'Letting bar drift away from shins'],
  substitutions = array['Romanian Deadlift', 'Barbell Hip Thrust']
where id = '10000000-0000-0000-0000-000000000033';

update public.exercises
set
  common_mistakes = array['Swinging torso violently backward', 'Shrugging shoulders up toward ears', 'Pulling behind the neck'],
  substitutions = array['Pull-Ups', 'Single-Arm Dumbbell Row']
where id = '10000000-0000-0000-0000-000000000005';
