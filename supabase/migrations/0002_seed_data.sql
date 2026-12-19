-- FITVERSE Seed Data
-- Migration 0002: Exercises, Predefined Splits, Indian & Global Foods, Achievements

-- ============================================================================
-- 1. SEED EXERCISES (10 Muscle Groups)
-- ============================================================================
insert into public.exercises (id, user_id, name, slug, muscle_group, secondary_muscles, equipment, difficulty, instructions, default_sets, default_reps, default_rest_sec, is_custom)
values
  -- Chest
  ('10000000-0000-0000-0000-000000000001', null, 'Barbell Bench Press', 'barbell-bench-press', 'chest', array['triceps','shoulders'], 'Barbell', 'intermediate', array['Lie flat on bench with eyes under the bar.','Grip slightly wider than shoulder-width and retract shoulder blades.','Lower bar with control to mid-chest, then press back up explosively.'], 4, '6-8', 120, false),
  ('10000000-0000-0000-0000-000000000002', null, 'Incline Dumbbell Press', 'incline-dumbbell-press', 'chest', array['shoulders','triceps'], 'Dumbbells', 'beginner', array['Set bench to a 30-degree incline.','Press dumbbells up over upper chest without clanking them together.','Lower slowly until elbows are just below bench level.'], 3, '8-12', 90, false),
  ('10000000-0000-0000-0000-000000000003', null, 'Push-Ups', 'push-ups', 'chest', array['triceps','core','shoulders'], 'Bodyweight', 'beginner', array['Start in a high plank with hands under shoulders.','Brace core and lower chest near the floor with elbows at 45 degrees.','Push back up while keeping a straight body line.'], 3, '12-20', 60, false),
  ('10000000-0000-0000-0000-000000000004', null, 'Cable Chest Fly', 'cable-chest-fly', 'chest', array['shoulders'], 'Cable Machine', 'beginner', array['Set pulleys to chest height and step forward into a staggered stance.','Bring handles together in a wide hug arc with a slight elbow bend.','Squeeze chest at peak contraction and return slowly.'], 3, '12-15', 60, false),

  -- Back
  ('10000000-0000-0000-0000-000000000005', null, 'Lat Pulldown', 'lat-pulldown', 'back', array['biceps','shoulders'], 'Cable Machine', 'beginner', array['Grip the bar wider than shoulder-width with palms facing forward.','Pull the bar toward your upper chest by driving elbows down.','Control the bar back to full overhead extension.'], 4, '8-12', 90, false),
  ('10000000-0000-0000-0000-000000000006', null, 'Barbell Bent-Over Row', 'barbell-bent-over-row', 'back', array['biceps','core'], 'Barbell', 'intermediate', array['Hinge at hips until torso is roughly 45 degrees with flat back.','Pull barbell toward lower ribcage and squeeze lats.','Lower with control without rounding the lower back.'], 4, '8-10', 120, false),
  ('10000000-0000-0000-0000-000000000007', null, 'Single-Arm Dumbbell Row', 'single-arm-dumbbell-row', 'back', array['biceps','core'], 'Dumbbells', 'beginner', array['Support one hand and knee on a flat bench.','Pull dumbbell toward your hip pocket keeping torso stable.','Lower smoothly for a full lat stretch.'], 3, '10-12', 75, false),
  ('10000000-0000-0000-0000-000000000008', null, 'Pull-Ups', 'pull-ups', 'back', array['biceps','core'], 'Pull-Up Bar', 'intermediate', array['Hang from bar with overhand grip just outside shoulders.','Pull chest toward the bar until chin clears it.','Lower slowly to dead hang.'], 3, '6-10', 120, false),

  -- Shoulders
  ('10000000-0000-0000-0000-000000000009', null, 'Overhead Barbell Press', 'overhead-barbell-press', 'shoulders', array['triceps','core'], 'Barbell', 'intermediate', array['Stand tall holding bar at collarbone with core braced.','Press bar straight overhead while tucking head slightly back then through.','Lower with control to upper chest.'], 4, '6-10', 120, false),
  ('10000000-0000-0000-0000-000000000010', null, 'Dumbbell Lateral Raises', 'dumbbell-lateral-raises', 'shoulders', array['core'], 'Dumbbells', 'beginner', array['Stand with dumbbells at your sides and slight elbow bend.','Raise arms out to shoulder height leading with elbows.','Pause briefly and lower slowly over 2 seconds.'], 3, '12-15', 60, false),
  ('10000000-0000-0000-0000-000000000011', null, 'Face Pulls', 'face-pulls', 'shoulders', array['back'], 'Cable Machine', 'beginner', array['Set rope attachment at upper-chest to eye level.','Pull rope toward forehead while externally rotating shoulders.','Hold rear-delt squeeze for 1 second before returning.'], 3, '15', 60, false),

  -- Biceps
  ('10000000-0000-0000-0000-000000000012', null, 'EZ-Bar Bicep Curl', 'ez-bar-bicep-curl', 'biceps', array['core'], 'EZ Bar', 'beginner', array['Stand upright with elbows pinned to your sides.','Curl bar up without swinging hips.','Lower slowly to full arm extension.'], 3, '10-12', 60, false),
  ('10000000-0000-0000-0000-000000000013', null, 'Incline Dumbbell Curl', 'incline-dumbbell-curl', 'biceps', array['shoulders'], 'Dumbbells', 'intermediate', array['Sit on a 45-degree incline bench letting arms hang straight down.','Curl dumbbells up without letting elbows drift forward.','Lower with control for a deep bicep stretch.'], 3, '10-12', 60, false),
  ('10000000-0000-0000-0000-000000000014', null, 'Hammer Curls', 'hammer-curls', 'biceps', array['back'], 'Dumbbells', 'beginner', array['Hold dumbbells with neutral palms facing inward.','Curl up while keeping wrists neutral and elbows tucked.','Lower cleanly without momentum.'], 3, '12', 60, false),

  -- Triceps
  ('10000000-0000-0000-0000-000000000015', null, 'Rope Tricep Pushdown', 'rope-tricep-pushdown', 'triceps', array['shoulders'], 'Cable Machine', 'beginner', array['Stand slightly leaned forward with elbows pinned at ribs.','Extend forearms down and spread the rope ends at the bottom.','Return smoothly until forearms pass parallel.'], 3, '12-15', 60, false),
  ('10000000-0000-0000-0000-000000000016', null, 'Overhead Dumbbell Tricep Extension', 'overhead-tricep-extension', 'triceps', array['core'], 'Dumbbells', 'beginner', array['Hold one dumbbell overhead with both hands.','Lower behind head by bending elbows while keeping upper arms vertical.','Extend fully back to the top.'], 3, '10-12', 60, false),
  ('10000000-0000-0000-0000-000000000017', null, 'Parallel Bar Dips', 'parallel-bar-dips', 'triceps', array['chest','shoulders'], 'Bodyweight', 'intermediate', array['Support yourself on parallel bars with locked elbows.','Lower until shoulders are slightly below elbows.','Press back up powerfully.'], 3, '8-12', 90, false),

  -- Legs
  ('10000000-0000-0000-0000-000000000018', null, 'Barbell Back Squat', 'barbell-back-squat', 'legs', array['glutes','core'], 'Barbell', 'intermediate', array['Rest bar across upper traps with feet shoulder-width apart.','Brace core, sit hips back and down until thighs reach parallel.','Drive through midfoot to stand tall.'], 4, '6-8', 150, false),
  ('10000000-0000-0000-0000-000000000019', null, 'Goblet Squat', 'goblet-squat', 'legs', array['glutes','core'], 'Dumbbells', 'beginner', array['Hold a dumbbell vertically at chest height.','Squat down between your knees keeping torso upright.','Push through heels to stand.'], 3, '10-12', 90, false),
  ('10000000-0000-0000-0000-000000000020', null, 'Leg Press', 'leg-press', 'legs', array['glutes'], 'Machine', 'beginner', array['Place feet shoulder-width on sled without locking knees at top.','Lower sled until knees reach 90 degrees while keeping lower back flat on pad.','Press back up smoothly.'], 3, '10-12', 90, false),
  ('10000000-0000-0000-0000-000000000021', null, 'Romanian Deadlift', 'romanian-deadlift', 'legs', array['glutes','back'], 'Barbell', 'intermediate', array['Hold barbell at thighs with soft knee bend.','Push hips straight back lowering bar along shins until hamstring stretch.','Drive hips forward to stand.'], 3, '8-10', 120, false),
  ('10000000-0000-0000-0000-000000000022', null, 'Seated Leg Curl', 'seated-leg-curl', 'legs', array['glutes'], 'Machine', 'beginner', array['Adjust pad above heels and lock lap pad snug.','Curl legs back under the seat with control.','Return slowly to stretch hamstrings.'], 3, '12-15', 60, false),
  ('10000000-0000-0000-0000-000000000023', null, 'Standing Calf Raises', 'standing-calf-raises', 'legs', array[]::text[], 'Machine', 'beginner', array['Place balls of feet on edge of step or machine block.','Lower heels for a 2-second stretch.','Rise onto toes and squeeze calves at top.'], 4, '15-20', 45, false),

  -- Glutes
  ('10000000-0000-0000-0000-000000000024', null, 'Barbell Hip Thrust', 'barbell-hip-thrust', 'glutes', array['legs','core'], 'Barbell', 'intermediate', array['Rest upper back across a bench with padded barbell across hips.','Drive through heels to lift hips until torso is parallel to floor.','Pause and squeeze glutes at top for 1 second.'], 4, '8-12', 90, false),
  ('10000000-0000-0000-0000-000000000025', null, 'Bulgarian Split Squat', 'bulgarian-split-squat', 'glutes', array['legs','core'], 'Dumbbells', 'intermediate', array['Place rear foot on bench behind you and step front foot forward.','Lower back knee toward floor with slight forward torso lean.','Drive through front heel to rise.'], 3, '10 each', 90, false),
  ('10000000-0000-0000-0000-000000000026', null, 'Glute Bridge', 'glute-bridge', 'glutes', array['core','legs'], 'Bodyweight', 'beginner', array['Lie on back with knees bent and feet flat near glutes.','Press through heels to raise hips into a straight shoulder-to-knee line.','Lower slowly without resting fully between reps.'], 3, '15', 60, false),

  -- Core
  ('10000000-0000-0000-0000-000000000027', null, 'Forearm Plank', 'forearm-plank', 'core', array['shoulders','glutes'], 'Bodyweight', 'beginner', array['Place elbows directly under shoulders and extend legs back.','Tuck pelvis slightly and brace abs hard.','Hold steady without letting hips sag.'], 3, '45-60s', 45, false),
  ('10000000-0000-0000-0000-000000000028', null, 'Hanging Leg Raises', 'hanging-leg-raises', 'core', array['back'], 'Pull-Up Bar', 'intermediate', array['Hang from bar with straight arms and brace core.','Curl pelvis upward lifting legs toward horizontal or higher.','Lower slowly without swinging.'], 3, '10-15', 60, false),
  ('10000000-0000-0000-0000-000000000029', null, 'Cable Woodchoppers', 'cable-woodchoppers', 'core', array['shoulders'], 'Cable Machine', 'beginner', array['Set pulley high and stand sideways to the machine.','Rotate torso diagonally across body pulling handle toward opposite hip.','Control return without twisting lower back.'], 3, '12 each', 60, false),

  -- Cardio
  ('10000000-0000-0000-0000-000000000030', null, 'Incline Treadmill Walk', 'incline-treadmill-walk', 'cardio', array['legs','glutes'], 'Treadmill', 'beginner', array['Set incline to 6-10% and brisk pace (4.5-5.5 km/h).','Walk upright without holding onto handrails.','Maintain steady nasal or conversational breathing.'], 1, '20 min', 60, false),
  ('10000000-0000-0000-0000-000000000031', null, 'Stationary Bike Intervals', 'stationary-bike-intervals', 'cardio', array['legs'], 'Stationary Bike', 'beginner', array['Warm up 3 minutes at light resistance.','Alternate 30s high-effort sprint with 60s easy spin.','Cool down 3 minutes at low resistance.'], 1, '15 min', 60, false),
  ('10000000-0000-0000-0000-000000000032', null, 'Jump Rope', 'jump-rope', 'cardio', array['legs','core','shoulders'], 'Jump Rope', 'beginner', array['Keep elbows tucked close to sides and turn rope with wrists.','Jump 2-3 cm off ground on balls of feet.','Maintain steady rhythm for timed intervals.'], 3, '60s', 45, false),

  -- Full Body
  ('10000000-0000-0000-0000-000000000033', null, 'Conventional Deadlift', 'conventional-deadlift', 'full_body', array['back','legs','glutes','core'], 'Barbell', 'advanced', array['Stand with midfoot under barbell and grip just outside shins.','Pull slack out of bar, flatten back, and push floor away.','Lock out hips and shoulders together, then hinge back down safely.'], 3, '5', 180, false),
  ('10000000-0000-0000-0000-000000000034', null, 'Kettlebell Swings', 'kettlebell-swings', 'full_body', array['glutes','core','back','shoulders'], 'Kettlebell', 'intermediate', array['Hinge at hips and hike kettlebell between thighs.','Snap hips forward explosively to float bell to chest height.','Let gravity guide it back into the hinge.'], 3, '15', 60, false),
  ('10000000-0000-0000-0000-000000000035', null, 'Burpees', 'burpees', 'full_body', array['chest','legs','core','cardio'], 'Bodyweight', 'intermediate', array['Squat down, place hands on floor, and kick feet into plank.','Perform a push-up or chest touch, jump feet forward, and leap up.','Pace breathing evenly throughout.'], 3, '10-12', 60, false)
on conflict (id) do nothing;

-- ============================================================================
-- 2. PREDEFINED WORKOUT SPLITS (Templates)
-- ============================================================================
insert into public.workout_plans (id, user_id, name, description, split_type, difficulty, days_per_week, is_template, is_active)
values
  ('20000000-0000-0000-0000-000000000001', null, 'Push Pull Legs (PPL)', 'Classic 3-6 day hypertrophy split grouping pushing, pulling, and lower body movements.', 'push_pull_legs', 'intermediate', 6, true, false),
  ('20000000-0000-0000-0000-000000000002', null, 'Upper / Lower Split', 'Balanced 4-day strength & hypertrophy program alternating upper and lower body days.', 'upper_lower', 'intermediate', 4, true, false),
  ('20000000-0000-0000-0000-000000000003', null, 'Bro Split (5-Day)', 'Dedicated body-part focus across 5 days: Chest, Back, Shoulders, Arms, and Legs.', 'bro_split', 'intermediate', 5, true, false),
  ('20000000-0000-0000-0000-000000000004', null, 'Full Body Strength', 'Time-efficient 3-day compound-focused split hitting every major muscle group per session.', 'full_body', 'beginner', 3, true, false),
  ('20000000-0000-0000-0000-000000000005', null, 'Beginner Foundation Plan', 'Gentle 3-day gym or home starter routine focusing on form, core stability, and progressive habit building.', 'beginner', 'beginner', 3, true, false)
on conflict (id) do nothing;

-- Workout Days for PPL
insert into public.workout_days (id, plan_id, user_id, name, day_order, focus_area)
values
  ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', null, 'Push Day', 1, 'Chest, Shoulders & Triceps'),
  ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', null, 'Pull Day', 2, 'Back, Rear Delts & Biceps'),
  ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', null, 'Leg Day', 3, 'Quads, Hamstrings, Glutes & Core'),
  -- Upper / Lower
  ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000002', null, 'Upper Body A', 1, 'Chest, Back, Shoulders & Arms'),
  ('30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000002', null, 'Lower Body A', 2, 'Squats, Hinges, Glutes & Calves'),
  -- Bro Split
  ('30000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000003', null, 'Chest Day', 1, 'Upper, Mid & Lower Chest'),
  ('30000000-0000-0000-0000-000000000007', '20000000-0000-0000-0000-000000000003', null, 'Back Day', 2, 'Lats & Upper Back'),
  ('30000000-0000-0000-0000-000000000008', '20000000-0000-0000-0000-000000000003', null, 'Shoulders & Arms', 3, 'Delts, Biceps & Triceps'),
  ('30000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000003', null, 'Legs & Core', 4, 'Quads, Hamstrings & Abs'),
  -- Full Body
  ('30000000-0000-0000-0000-000000000010', '20000000-0000-0000-0000-000000000004', null, 'Full Body A', 1, 'Squat, Press, Row & Core'),
  ('30000000-0000-0000-0000-000000000011', '20000000-0000-0000-0000-000000000004', null, 'Full Body B', 2, 'Hinge, Incline Press, Pulldown & Glutes'),
  -- Beginner Plan
  ('30000000-0000-0000-0000-000000000012', '20000000-0000-0000-0000-000000000005', null, 'Starter Session A', 1, 'Movement Fundamentals & Conditioning'),
  ('30000000-0000-0000-0000-000000000013', '20000000-0000-0000-0000-000000000005', null, 'Starter Session B', 2, 'Posterior Chain, Core & Cardio')
on conflict (id) do nothing;

-- Workout Exercises for Template Days
insert into public.workout_exercises (workout_day_id, exercise_id, user_id, exercise_order, target_sets, target_reps, rest_sec)
values
  -- Push Day
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', null, 1, 4, '6-8', 120),
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000002', null, 2, 3, '8-12', 90),
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000009', null, 3, 3, '8-10', 90),
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000010', null, 4, 3, '12-15', 60),
  ('30000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000015', null, 5, 3, '12-15', 60),
  -- Pull Day
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000005', null, 1, 4, '8-12', 90),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000006', null, 2, 4, '8-10', 120),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000011', null, 3, 3, '15', 60),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000012', null, 4, 3, '10-12', 60),
  ('30000000-0000-0000-0000-000000000002', '10000000-0000-0000-0000-000000000014', null, 5, 3, '12', 60),
  -- Leg Day
  ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000018', null, 1, 4, '6-8', 150),
  ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000021', null, 2, 3, '8-10', 120),
  ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000020', null, 3, 3, '10-12', 90),
  ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000023', null, 4, 4, '15-20', 45),
  ('30000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000027', null, 5, 3, '45-60s', 45),
  -- Upper A
  ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000001', null, 1, 4, '6-8', 120),
  ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000006', null, 2, 4, '8-10', 120),
  ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000009', null, 3, 3, '8-10', 90),
  ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000012', null, 4, 3, '10-12', 60),
  ('30000000-0000-0000-0000-000000000004', '10000000-0000-0000-0000-000000000015', null, 5, 3, '12-15', 60),
  -- Lower A
  ('30000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000018', null, 1, 4, '6-8', 150),
  ('30000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000024', null, 2, 3, '8-12', 90),
  ('30000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000022', null, 3, 3, '12-15', 60),
  ('30000000-0000-0000-0000-000000000005', '10000000-0000-0000-0000-000000000023', null, 4, 4, '15-20', 45),
  -- Bro Split
  ('30000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000001', null, 1, 4, '8-10', 120),
  ('30000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000002', null, 2, 3, '10-12', 90),
  ('30000000-0000-0000-0000-000000000006', '10000000-0000-0000-0000-000000000004', null, 3, 3, '12-15', 60),
  ('30000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000008', null, 1, 3, '6-10', 120),
  ('30000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000005', null, 2, 4, '10-12', 90),
  ('30000000-0000-0000-0000-000000000007', '10000000-0000-0000-0000-000000000007', null, 3, 3, '10-12', 75),
  ('30000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000009', null, 1, 4, '8-10', 120),
  ('30000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000010', null, 2, 3, '12-15', 60),
  ('30000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000012', null, 3, 3, '10-12', 60),
  ('30000000-0000-0000-0000-000000000008', '10000000-0000-0000-0000-000000000015', null, 4, 3, '12-15', 60),
  ('30000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000018', null, 1, 4, '8-10', 150),
  ('30000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000022', null, 2, 3, '12-15', 60),
  ('30000000-0000-0000-0000-000000000009', '10000000-0000-0000-0000-000000000028', null, 3, 3, '12', 60),
  -- Full Body
  ('30000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000018', null, 1, 3, '8-10', 120),
  ('30000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000001', null, 2, 3, '8-10', 120),
  ('30000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000007', null, 3, 3, '10-12', 75),
  ('30000000-0000-0000-0000-000000000010', '10000000-0000-0000-0000-000000000027', null, 4, 3, '45-60s', 45),
  ('30000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000033', null, 1, 3, '5', 180),
  ('30000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000002', null, 2, 3, '10-12', 90),
  ('30000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000005', null, 3, 3, '10-12', 90),
  ('30000000-0000-0000-0000-000000000011', '10000000-0000-0000-0000-000000000024', null, 4, 3, '10-12', 90),
  -- Beginner Plan
  ('30000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000019', null, 1, 3, '10-12', 90),
  ('30000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000003', null, 2, 3, '10-15', 60),
  ('30000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000005', null, 3, 3, '10-12', 75),
  ('30000000-0000-0000-0000-000000000012', '10000000-0000-0000-0000-000000000027', null, 4, 3, '30-45s', 45),
  ('30000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000026', null, 1, 3, '15', 60),
  ('30000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000007', null, 2, 3, '10-12', 75),
  ('30000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000010', null, 3, 3, '12-15', 60),
  ('30000000-0000-0000-0000-000000000013', '10000000-0000-0000-0000-000000000030', null, 4, 1, '20 min', 60);

-- ============================================================================
-- 3. SEED INDIAN & GLOBAL FOOD DATABASE
-- ============================================================================
insert into public.food_items (id, user_id, name, brand_or_region, category, serving_size_g, serving_label, calories, protein_g, carbs_g, fat_g, fibre_g, source_type, is_indian_food)
values
  -- Indian Staples (Estimated standard IFCT/home values)
  ('40000000-0000-0000-0000-000000000001', null, 'Whole Wheat Roti / Phulka', 'Home-style Indian', 'grains', 40, '1 medium roti (40g)', 110, 3.6, 22.0, 0.8, 3.2, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000002', null, 'Tawa Paratha (Plain)', 'Home-style Indian', 'grains', 60, '1 paratha (60g)', 195, 4.5, 28.0, 7.2, 3.4, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000003', null, 'Steamed White Rice (Cooked)', 'Indian Kitchen', 'grains', 150, '1 katori / bowl (150g)', 195, 4.0, 42.5, 0.4, 0.6, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000004', null, 'Steamed Brown Rice (Cooked)', 'Indian Kitchen', 'grains', 150, '1 katori / bowl (150g)', 168, 3.9, 35.0, 1.4, 2.7, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000005', null, 'Toor Dal Tadka (Cooked)', 'Home-style Indian', 'dal_pulses', 150, '1 katori (150g)', 165, 8.2, 21.5, 4.8, 4.5, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000006', null, 'Moong Dal (Yellow, Cooked)', 'Home-style Indian', 'dal_pulses', 150, '1 katori (150g)', 145, 9.0, 20.0, 2.5, 4.2, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000007', null, 'Rajma Masala (Cooked)', 'North Indian', 'dal_pulses', 180, '1 bowl (180g)', 215, 10.5, 30.0, 5.5, 7.8, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000008', null, 'Chole / Chickpea Curry', 'North Indian', 'dal_pulses', 180, '1 bowl (180g)', 240, 10.0, 32.0, 7.5, 8.0, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000009', null, 'Paneer (Fresh Cottage Cheese)', 'Standard Indian Dairy', 'protein_dairy', 100, '100g cubes', 265, 18.3, 3.4, 20.8, 0.0, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000010', null, 'Amul Malai Paneer (Packaged)', 'Amul (Label)', 'protein_dairy', 100, '100g pack portion', 296, 20.0, 4.5, 22.0, 0.0, 'verified_label', true),
  ('40000000-0000-0000-0000-000000000011', null, 'Palak Paneer', 'Home-style Indian', 'meals', 200, '1 bowl (200g)', 285, 14.0, 9.5, 21.0, 3.8, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000012', null, 'Dahi / Plain Curd', 'Standard Indian Dairy', 'protein_dairy', 150, '1 katori (150g)', 95, 5.2, 7.0, 4.8, 0.0, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000013', null, 'Amul Taaza Toned Milk', 'Amul (Label)', 'protein_dairy', 250, '1 glass (250ml)', 145, 7.5, 11.8, 7.5, 0.0, 'verified_label', true),
  ('40000000-0000-0000-0000-000000000014', null, 'Full Cream Buffalo/Cow Milk', 'Standard Dairy', 'protein_dairy', 250, '1 glass (250ml)', 215, 8.5, 12.0, 15.0, 0.0, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000015', null, 'Poha (Kanda Poha)', 'Indian Breakfast', 'breakfast', 180, '1 plate (180g)', 250, 5.0, 42.0, 6.8, 3.0, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000016', null, 'Idli (Steamed Rice-Lentil Cake)', 'South Indian', 'breakfast', 80, '2 medium idlis (80g)', 116, 3.8, 23.0, 0.6, 1.4, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000017', null, 'Plain Dosa', 'South Indian', 'breakfast', 100, '1 medium dosa (100g)', 168, 4.2, 29.0, 3.7, 1.6, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000018', null, 'Vegetable Upma', 'South Indian', 'breakfast', 180, '1 bowl (180g)', 230, 5.8, 35.0, 7.2, 3.2, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000019', null, 'Moong Sprouts Chaat', 'Indian Snack', 'snacks', 120, '1 bowl (120g)', 135, 9.5, 20.0, 1.5, 5.4, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000020', null, 'Sattu Drink (Salted/Plain)', 'Regional Indian', 'protein_dairy', 30, '2 tbsp powder (30g)', 118, 6.8, 19.0, 1.6, 4.2, 'estimated_standard', true),

  -- Eggs, Poultry, Protein & Packaged Staples
  ('40000000-0000-0000-0000-000000000021', null, 'Boiled Whole Egg', 'Standard', 'eggs_meat', 50, '1 large egg (50g)', 72, 6.3, 0.4, 5.0, 0.0, 'estimated_standard', false),
  ('40000000-0000-0000-0000-000000000022', null, 'Egg Whites (Boiled)', 'Standard', 'eggs_meat', 33, '1 egg white (33g)', 17, 3.6, 0.2, 0.1, 0.0, 'estimated_standard', false),
  ('40000000-0000-0000-0000-000000000023', null, '2-Egg Indian Masala Omelette', 'Home-style Indian', 'eggs_meat', 120, '1 omelette (120g)', 198, 13.0, 3.2, 14.5, 0.6, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000024', null, 'Chicken Breast (Grilled/Boneless)', 'Standard', 'eggs_meat', 100, '100g cooked', 165, 31.0, 0.0, 3.6, 0.0, 'estimated_standard', false),
  ('40000000-0000-0000-0000-000000000025', null, 'Home-style Chicken Curry', 'Home-style Indian', 'eggs_meat', 200, '1 bowl (200g)', 295, 26.0, 7.5, 17.5, 1.5, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000026', null, 'Firm Tofu', 'Standard', 'protein_dairy', 100, '100g block', 144, 15.8, 3.5, 8.7, 2.3, 'estimated_standard', false),
  ('40000000-0000-0000-0000-000000000027', null, 'Quaker Rolled Oats', 'Quaker (Label)', 'grains', 40, '1 serving (40g dry)', 152, 5.2, 26.4, 3.0, 4.0, 'verified_label', false),
  ('40000000-0000-0000-0000-000000000028', null, 'Whey Protein Concentrate (1 Scoop)', 'Standard Supplement (Label Avg)', 'supplements', 33, '1 scoop (33g)', 130, 24.0, 3.5, 2.0, 0.5, 'verified_label', false),
  ('40000000-0000-0000-0000-000000000029', null, 'Unsweetened Peanut Butter', 'Pintola / Natural (Label)', 'fats_nuts', 32, '2 tbsp (32g)', 192, 9.6, 6.0, 15.0, 2.5, 'verified_label', true),
  ('40000000-0000-0000-0000-000000000030', null, 'Britannia 100% Whole Wheat Bread', 'Britannia (Label)', 'grains', 50, '2 slices (50g)', 124, 4.5, 23.0, 1.4, 3.0, 'verified_label', true),

  -- Fruits, Vegetables & Nuts
  ('40000000-0000-0000-0000-000000000031', null, 'Banana (Medium / Elaichi or Robusta)', 'Fresh Fruit', 'fruits', 118, '1 medium banana (118g)', 105, 1.3, 27.0, 0.4, 3.1, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000032', null, 'Apple (Medium)', 'Fresh Fruit', 'fruits', 150, '1 medium apple (150g)', 78, 0.4, 20.7, 0.3, 3.6, 'estimated_standard', false),
  ('40000000-0000-0000-0000-000000000033', null, 'Alphonso / Fresh Mango Slices', 'Fresh Fruit', 'fruits', 150, '1 cup (150g)', 90, 1.2, 22.5, 0.6, 2.4, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000034', null, 'Mixed Vegetable Sabzi (Dry)', 'Home-style Indian', 'vegetables', 150, '1 katori (150g)', 130, 3.5, 14.0, 6.5, 4.8, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000035', null, 'Steamed Broccoli & Beans', 'Fresh Vegetables', 'vegetables', 150, '1 bowl (150g)', 52, 4.0, 9.8, 0.5, 4.2, 'estimated_standard', false),
  ('40000000-0000-0000-0000-000000000036', null, 'Raw Almonds (Badam)', 'Standard Nuts', 'fats_nuts', 14, '10 almonds (14g)', 81, 3.0, 3.0, 7.0, 1.7, 'estimated_standard', true),
  ('40000000-0000-0000-0000-000000000037', null, 'Epigamia Natural Greek Yogurt', 'Epigamia (Label)', 'protein_dairy', 90, '1 cup (90g)', 82, 7.0, 4.5, 4.0, 0.0, 'verified_label', true)
on conflict (id) do nothing;

-- ============================================================================
-- 4. ACHIEVEMENTS CATALOG
-- ============================================================================
insert into public.achievements (code, title, description, icon, category, threshold, xp)
values
  ('first_workout', 'First Rep Logged', 'Complete your very first workout session in FITVERSE.', 'Dumbbell', 'workouts', 1, 100),
  ('workouts_10', 'Iron Regular', 'Complete 10 total workout sessions.', 'Flame', 'workouts', 10, 250),
  ('workouts_25', 'Gym Veteran', 'Complete 25 total workout sessions.', 'Award', 'workouts', 25, 500),
  ('first_pr', 'Record Breaker', 'Set your first personal record on any exercise.', 'Trophy', 'strength', 1, 150),
  ('streak_7', '7-Day Unbroken Streak', 'Maintain a 7-day fitness activity streak.', 'Zap', 'consistency', 7, 300),
  ('streak_30', '30-Day Consistency Legend', 'Maintain a 30-day consistency milestone.', 'Crown', 'consistency', 30, 1000),
  ('hydration_7', 'Hydration Pro', 'Hit your daily water target 7 times.', 'Droplets', 'wellness', 7, 200),
  ('sleep_7', 'Recovery Master', 'Log at least 7 nights of sleep tracking.', 'Moon', 'wellness', 7, 200),
  ('protein_7', 'Protein Disciplined', 'Reach 90%+ of your daily protein target 7 times.', 'Utensils', 'nutrition', 7, 250),
  ('volume_10000', '10-Tonne Club', 'Lift 10,000 kg cumulative training volume.', 'TrendingUp', 'strength', 10000, 400)
on conflict (code) do nothing;
