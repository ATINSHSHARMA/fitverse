import Link from 'next/link';
import { Award, BarChart3, Settings, Scale, Trophy, User } from 'lucide-react';
import { requireAppSession } from '@/lib/auth-context';
import { createClient } from '@/lib/supabase/server';
import { calculateBMI, formatHeight, formatWeight } from '@/lib/fitness-math';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default async function ProfilePage() {
  const session = await requireAppSession();
  const supabase = await createClient();

  const [{ count: workoutCount }, { count: prCount }, { data: unlocked }] = supabase
    ? await Promise.all([
        supabase
          .from('workout_sessions')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', session.userId)
          .eq('status', 'completed'),
        supabase
          .from('personal_records')
          .select('id', { count: 'exact', head: true })
          .eq('user_id', session.userId),
        supabase
          .from('user_achievements')
          .select('*, achievement:achievements(*)')
          .eq('user_id', session.userId),
      ])
    : [{ count: 0 }, { count: 0 }, { data: [] }];

  const { profile, preferences } = session;
  const bmi =
    profile.current_weight_kg && profile.height_cm
      ? calculateBMI(profile.current_weight_kg, profile.height_cm)
      : null;

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center text-xl font-bold">
            {(profile.full_name || 'FV')
              .split(' ')
              .map((p) => p[0])
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight">{profile.full_name || 'Athlete'}</h1>
            <p className="text-sm text-[var(--text-secondary)]">{session.email}</p>
          </div>
        </div>
        <div className="flex gap-2">
          <Link href="/analytics">
            <Button size="sm" variant="secondary">
              <BarChart3 className="h-4 w-4" /> Analytics
            </Button>
          </Link>
          <Link href="/settings">
            <Button size="sm">
              <Settings className="h-4 w-4" /> Edit Settings
            </Button>
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] text-[var(--text-muted)]">Weight</p>
            <p className="text-xl font-bold tabular-nums">
              {formatWeight(profile.current_weight_kg, preferences.unit_system)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] text-[var(--text-muted)]">Height</p>
            <p className="text-xl font-bold tabular-nums">
              {formatHeight(profile.height_cm, preferences.unit_system)}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] text-[var(--text-muted)]">Completed Workouts</p>
            <p className="text-xl font-bold tabular-nums">{workoutCount ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
              <Trophy className="h-3 w-3 text-amber-400" /> Personal Records
            </p>
            <p className="text-xl font-bold tabular-nums">{prCount ?? 0}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <User className="h-4 w-4 text-[var(--accent)]" /> Fitness Profile
            </CardTitle>
            <CardDescription>Calibrated from your onboarding &amp; settings</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Primary Goal</span>
              <Badge variant="default" className="capitalize">
                {profile.primary_goal.replace('_', ' ')}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Experience</span>
              <span className="capitalize font-medium">{profile.fitness_experience}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Training Split Target</span>
              <span className="font-medium tabular-nums">
                {profile.workout_days_per_week} days/wk • {profile.workout_duration_min} min
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Diet Preference</span>
              <span className="capitalize font-medium">
                {profile.dietary_preference.replace('_', ' ')}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Estimated BMI</span>
              <span className="font-medium tabular-nums">{bmi ?? '--'}</span>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Scale className="h-4 w-4 text-sky-400" /> Daily Targets
            </CardTitle>
            <CardDescription>Used for dashboard progress bars</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2.5 text-sm tabular-nums">
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Daily Calories</span>
              <span className="font-medium">{preferences.calorie_goal} kcal</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Protein / Carbs / Fat</span>
              <span className="font-medium">
                {preferences.protein_goal_g}g / {preferences.carbs_goal_g}g / {preferences.fat_goal_g}g
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Hydration Goal</span>
              <span className="font-medium">{preferences.water_goal_ml} ml</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--text-secondary)]">Sleep &amp; Steps Goal</span>
              <span className="font-medium">
                {preferences.sleep_goal_hours}h • {preferences.step_goal.toLocaleString()} steps
              </span>
            </div>
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Award className="h-4 w-4 text-[var(--accent)]" /> Unlocked Achievements
          </CardTitle>
        </CardHeader>
        <CardContent>
          {!unlocked || unlocked.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">
              Log your first workout or hydration goal to unlock your first FITVERSE badge!
            </p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {unlocked.map((ua: { id: string; achievement?: { title: string; xp: number } }) => (
                <Badge key={ua.id} variant="default">
                  {ua.achievement?.title} (+{ua.achievement?.xp} XP)
                </Badge>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
