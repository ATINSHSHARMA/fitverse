'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  Activity,
  ArrowRight,
  Bell,
  Bot,
  Camera,
  CheckCircle2,
  Droplets,
  Dumbbell,
  Flame,
  Footprints,
  Info,
  Moon,
  Plus,
  Ruler,
  Scale,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  Utensils,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import { useAppTheme } from '@/components/providers/theme-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { formatWeight, type DailyFitnessScoreResult } from '@/lib/fitness-math';
import { getGreeting } from '@/lib/utils';

export interface DashboardProps {
  userName: string;
  todayFormatted: string;
  unreadNotifications: number;
  isPreviewMode?: boolean;
  todayWorkout: {
    planName: string;
    dayId: string | null;
    dayName: string;
    focusArea: string;
    exerciseCount: number;
    completedToday: boolean;
    inProgressSessionId: string | null;
  };
  metrics: {
    caloriesToday: number;
    calorieGoal: number;
    proteinToday: number;
    proteinGoal: number;
    waterTodayMl: number;
    waterGoalMl: number;
    stepsToday: number;
    stepGoal: number;
    sleepHoursToday: number;
    sleepGoalHours: number;
    currentWeightKg: number | null;
    targetWeightKg: number | null;
    streakDays: number;
  };
  fitnessScore: DailyFitnessScoreResult;
  charts: {
    weeklyWorkouts: Array<{ day: string; sessions: number; minutes: number }>;
    weightTrend: Array<{ date: string; weight: number }>;
    nutritionTrend: Array<{ day: string; calories: number; protein: number }>;
  };
}

export function DashboardClient({
  userName,
  todayFormatted,
  unreadNotifications,
  isPreviewMode = false,
  todayWorkout,
  metrics,
  fitnessScore,
  charts,
}: DashboardProps) {
  const router = useRouter();
  const { unitSystem } = useAppTheme();
  const [waterMl, setWaterMl] = useState(metrics.waterTodayMl);
  const [addingWater, setAddingWater] = useState(false);
  const [startingWorkout, setStartingWorkout] = useState(false);

  const initials = (userName || 'FV')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  const handleQuickWater = async (amount: number) => {
    setAddingWater(true);
    try {
      const res = await fetch('/api/health/water', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ amount_ml: amount }),
      });
      if (!res.ok) {
        toast.error('Failed to log water.');
        return;
      }
      setWaterMl((prev) => prev + amount);
      toast.success(`+${amount} ml logged`);
      router.refresh();
    } catch {
      toast.error('Network error logging water.');
    } finally {
      setAddingWater(false);
    }
  };

  const handleStartTodayWorkout = async () => {
    if (todayWorkout.inProgressSessionId) {
      router.push(`/workout/session/${todayWorkout.inProgressSessionId}`);
      return;
    }
    setStartingWorkout(true);
    try {
      const res = await fetch('/api/workouts/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          workout_day_id: todayWorkout.dayId,
          name: todayWorkout.dayName || 'Freestyle Workout',
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not start workout.');
        return;
      }
      router.push(`/workout/session/${data.session.id}`);
    } catch {
      toast.error('Failed to start session.');
    } finally {
      setStartingWorkout(false);
    }
  };

  return (
    <div className="space-y-6">
      {isPreviewMode && (
        <div className="rounded-2xl border border-amber-500/35 bg-amber-500/10 px-4 py-3 text-xs text-amber-200 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <strong>Local Preview Mode:</strong> Supabase credentials are not set in{' '}
            <code>apps/web/.env.local</code>, so login is skipped and no database records are saved yet.
          </div>
          <Link href="/login" className="text-[var(--accent)] font-semibold hover:underline shrink-0">
            Configure &amp; Sign In →
          </Link>
        </div>
      )}

      {/* Top Personalized Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            {todayFormatted}
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight mt-0.5">
            {getGreeting()}, {userName.split(' ')[0] || 'Athlete'}
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/scan-meal"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)] text-xs font-semibold hover:bg-[var(--accent-hover)] transition-colors"
          >
            <Camera className="h-4 w-4" />
            <span>Scan Meal</span>
          </Link>
          <Link
            href="/coach"
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--ai-violet)]/50 text-xs font-medium transition-colors"
          >
            <Bot className="h-4 w-4 text-[var(--ai-violet)]" />
            <span>Ask AI Coach</span>
          </Link>
          <Link
            href="/notifications"
            className="relative p-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:bg-[var(--bg-elevated)] transition-colors"
            aria-label="Notification Center"
          >
            <Bell className="h-4 w-4" />
            {unreadNotifications > 0 && (
              <span className="absolute -top-1 -right-1 h-4 min-w-4 px-1 rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] text-[10px] font-bold flex items-center justify-center tabular-nums">
                {unreadNotifications}
              </span>
            )}
          </Link>
          <Link
            href="/profile"
            className="h-9 w-9 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] font-bold text-xs flex items-center justify-center border border-[var(--accent)]/30"
            aria-label="Profile"
          >
            {initials}
          </Link>
        </div>
      </div>

      {/* Quick Actions Strip */}
      <div className="flex gap-2 overflow-x-auto pb-1">
        {[
          { href: '/scan-meal', label: 'Scan Meal', icon: Camera },
          { href: '/nutrition', label: 'Add Meal', icon: Utensils },
          { href: '/progress', label: 'Log Weight', icon: Scale },
          { href: '/workout', label: 'Log Workout', icon: Dumbbell },
          { href: '/water', label: 'Add Water', icon: Droplets },
          { href: '/progress', label: 'Add Measurement', icon: Ruler },
          { href: '/journal', label: 'Daily Journal', icon: Activity },
        ].map((qa) => {
          const Icon = qa.icon;
          return (
            <Link
              key={qa.label}
              href={qa.href}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-surface)] hover:border-[var(--accent)]/50 text-xs font-medium whitespace-nowrap transition-colors"
            >
              <Icon className="h-3.5 w-3.5 text-[var(--accent)]" />
              {qa.label}
            </Link>
          );
        })}
      </div>

      {/* Hero Row: Daily Fitness Score + Today's Workout + Weekly Streak */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="h-full border-[var(--accent)]/25 bg-gradient-to-br from-[var(--bg-surface)] to-[var(--bg-elevated)]">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Sparkles className="h-4 w-4 text-[var(--accent)]" />
                  Daily Fitness Score
                </CardTitle>
                <Badge variant="default" className="tabular-nums text-xs">
                  {fitnessScore.score} / 100
                </Badge>
              </div>
              <CardDescription className="flex items-center gap-1 text-[11px]">
                <Info className="h-3 w-3 shrink-0" />
                Habit consistency metric (non-medical)
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <Progress value={fitnessScore.score} className="h-2.5" />
              <div className="grid grid-cols-3 gap-2 pt-1">
                {fitnessScore.breakdown.map((b) => (
                  <div
                    key={b.label}
                    className="rounded-xl bg-[var(--bg-canvas)]/60 px-2.5 py-1.5 border border-[var(--border-subtle)]"
                  >
                    <p className="text-[10px] text-[var(--text-muted)]">{b.label}</p>
                    <p className="text-xs font-semibold tabular-nums">
                      {b.points}/{b.maxPoints}
                    </p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 }}>
          <Card className="h-full flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between">
                <CardTitle className="text-sm flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-[var(--accent)]" />
                  Today&apos;s Workout
                </CardTitle>
                {todayWorkout.completedToday ? (
                  <Badge variant="success">
                    <CheckCircle2 className="h-3 w-3" /> Completed
                  </Badge>
                ) : todayWorkout.inProgressSessionId ? (
                  <Badge variant="warning">In Progress</Badge>
                ) : (
                  <Badge variant="secondary">Scheduled</Badge>
                )}
              </div>
              <CardDescription>{todayWorkout.planName}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div>
                <p className="text-lg font-bold">{todayWorkout.dayName}</p>
                <p className="text-xs text-[var(--text-secondary)]">
                  {todayWorkout.focusArea || 'Custom session'} • {todayWorkout.exerciseCount} exercises
                </p>
              </div>
              <div className="flex items-center gap-2">
                <Button
                  size="sm"
                  className="flex-1"
                  onClick={handleStartTodayWorkout}
                  disabled={startingWorkout}
                >
                  {todayWorkout.inProgressSessionId
                    ? 'Resume Session'
                    : todayWorkout.completedToday
                    ? 'Log Extra Session'
                    : 'Start Workout'}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Button>
                <Link href="/workout">
                  <Button size="sm" variant="secondary">
                    Plans
                  </Button>
                </Link>
              </div>
            </CardContent>
          </Card>
        </motion.div>

        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <Card className="h-full flex flex-col justify-between">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Flame className="h-4 w-4 text-amber-400" />
                Consistency &amp; Weight
              </CardTitle>
              <CardDescription>Computed from your logged sessions</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)]">
                <p className="text-[11px] text-[var(--text-muted)]">Workout Streak</p>
                <p className="text-2xl font-bold tabular-nums mt-0.5 text-[var(--accent)]">
                  {metrics.streakDays} <span className="text-xs font-normal text-[var(--text-secondary)]">days</span>
                </p>
              </div>
              <Link
                href="/progress"
                className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)] hover:border-[var(--border-strong)] transition-colors"
              >
                <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                  <Scale className="h-3 w-3" /> Body Weight
                </p>
                <p className="text-xl font-bold tabular-nums mt-0.5">
                  {formatWeight(metrics.currentWeightKg, unitSystem)}
                </p>
                {metrics.targetWeightKg && (
                  <p className="text-[10px] text-[var(--text-muted)]">
                    Goal: {formatWeight(metrics.targetWeightKg, unitSystem)}
                  </p>
                )}
              </Link>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Main Daily Widgets Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Calories */}
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Utensils className="h-3.5 w-3.5 text-emerald-400" />
                Calories Today
              </span>
              <Link href="/nutrition" className="text-[11px] text-[var(--accent)] hover:underline">
                Log meal
              </Link>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tabular-nums">{metrics.caloriesToday}</span>
              <span className="text-xs text-[var(--text-muted)]">/ {metrics.calorieGoal} kcal</span>
            </div>
            <p className="text-[11px] text-[var(--text-secondary)] tabular-nums">
              {Math.max(0, metrics.calorieGoal - metrics.caloriesToday)} kcal remaining
            </p>
            <Progress value={metrics.caloriesToday} max={metrics.calorieGoal} />
          </CardContent>
        </Card>

        {/* Protein */}
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Activity className="h-3.5 w-3.5 text-sky-400" />
                Protein Progress
              </span>
              <Link href="/nutrition" className="text-[11px] text-[var(--accent)] hover:underline">
                View macros
              </Link>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tabular-nums">{metrics.proteinToday}g</span>
              <span className="text-xs text-[var(--text-muted)]">/ {metrics.proteinGoal}g</span>
            </div>
            <Progress
              value={metrics.proteinToday}
              max={metrics.proteinGoal}
              barClassName="bg-sky-400"
            />
          </CardContent>
        </Card>

        {/* Water Intake */}
        <Card>
          <CardContent className="p-5 space-y-2.5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5">
                <Droplets className="h-3.5 w-3.5 text-cyan-400" />
                Water Intake
              </span>
              <Link href="/water" className="text-[11px] text-[var(--accent)] hover:underline">
                History
              </Link>
            </div>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl font-bold tabular-nums">{waterMl}</span>
              <span className="text-xs text-[var(--text-muted)]">/ {metrics.waterGoalMl} ml</span>
            </div>
            <Progress value={waterMl} max={metrics.waterGoalMl} barClassName="bg-cyan-400" />
            <div className="flex gap-2 pt-0.5">
              <button
                type="button"
                disabled={addingWater}
                onClick={() => handleQuickWater(250)}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-cyan-500/15 border border-[var(--border-subtle)] py-1 text-[11px] font-medium cursor-pointer"
              >
                <Plus className="h-3 w-3" /> 250 ml
              </button>
              <button
                type="button"
                disabled={addingWater}
                onClick={() => handleQuickWater(500)}
                className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-[var(--bg-elevated)] hover:bg-cyan-500/15 border border-[var(--border-subtle)] py-1 text-[11px] font-medium cursor-pointer"
              >
                <Plus className="h-3 w-3" /> 500 ml
              </button>
            </div>
          </CardContent>
        </Card>

        {/* Steps & Sleep */}
        <Card>
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <Link href="/activity" className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5 hover:text-[var(--text-primary)]">
                <Footprints className="h-3.5 w-3.5 text-[var(--accent)]" />
                Steps: <strong className="text-[var(--text-primary)] tabular-nums">{metrics.stepsToday.toLocaleString()}</strong>
              </Link>
              <span className="text-[11px] text-[var(--text-muted)]">Goal {metrics.stepGoal.toLocaleString()}</span>
            </div>
            <Progress value={metrics.stepsToday} max={metrics.stepGoal} />
            <div className="flex items-center justify-between pt-1">
              <Link href="/sleep" className="text-xs font-medium text-[var(--text-secondary)] flex items-center gap-1.5 hover:text-[var(--text-primary)]">
                <Moon className="h-3.5 w-3.5 text-indigo-400" />
                Sleep: <strong className="text-[var(--text-primary)] tabular-nums">{metrics.sleepHoursToday.toFixed(1)}h</strong>
              </Link>
              <span className="text-[11px] text-[var(--text-muted)]">Goal {metrics.sleepGoalHours}h</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Daily Summary Timeline: Morning -> Afternoon -> Evening -> Night */}
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="text-sm">Daily Summary Timeline</CardTitle>
              <CardDescription>Morning → Afternoon → Evening → Night</CardDescription>
            </div>
            <Link href="/journal" className="text-xs text-[var(--accent)] hover:underline">
              Open Journal →
            </Link>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)] space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <Sunrise className="h-3.5 w-3.5 text-amber-400" /> Morning
            </p>
            <p className="text-[var(--text-secondary)] tabular-nums">
              Weight: {formatWeight(metrics.currentWeightKg, unitSystem)}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)] space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <Sun className="h-3.5 w-3.5 text-[var(--accent)]" /> Afternoon
            </p>
            <p className="text-[var(--text-secondary)] tabular-nums">
              Hydration: {waterMl} / {metrics.waterGoalMl} ml
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)] space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <Sunset className="h-3.5 w-3.5 text-orange-400" /> Evening
            </p>
            <p className="text-[var(--text-secondary)]">
              Training: {todayWorkout.completedToday ? 'Completed' : todayWorkout.dayName}
            </p>
          </div>
          <div className="rounded-xl bg-[var(--bg-elevated)] p-3 border border-[var(--border-subtle)] space-y-1">
            <p className="font-semibold flex items-center gap-1.5">
              <Moon className="h-3.5 w-3.5 text-indigo-400" /> Night
            </p>
            <p className="text-[var(--text-secondary)] tabular-nums">
              Sleep: {metrics.sleepHoursToday.toFixed(1)} / {metrics.sleepGoalHours}h
            </p>
          </div>
        </CardContent>
      </Card>

      {/* Analytics Charts Grid (All Real DB Data) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Weekly Workout Activity */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Weekly Workout Activity</CardTitle>
            <CardDescription>Minutes trained per day over the last 7 days</CardDescription>
          </CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.weeklyWorkouts}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#98a2b3" fontSize={11} />
                <YAxis stroke="#98a2b3" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#171c26',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="minutes" name="Minutes" fill="#b8ff3c" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Weight Progress */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Weight Progress</CardTitle>
            <CardDescription>Logged body weight trend ({unitSystem === 'imperial' ? 'lb' : 'kg'})</CardDescription>
          </CardHeader>
          <CardContent className="h-60">
            {charts.weightTrend.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center text-xs text-[var(--text-muted)] space-y-2">
                <p>No weight entries logged yet.</p>
                <Link href="/progress" className="text-[var(--accent)] hover:underline">
                  Log your first weight entry →
                </Link>
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={charts.weightTrend}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                  <XAxis dataKey="date" stroke="#98a2b3" fontSize={11} />
                  <YAxis stroke="#98a2b3" fontSize={11} domain={['auto', 'auto']} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: '#171c26',
                      border: '1px solid rgba(255,255,255,0.1)',
                      borderRadius: '12px',
                      fontSize: '12px',
                    }}
                  />
                  <Line
                    type="monotone"
                    dataKey="weight"
                    name={unitSystem === 'imperial' ? 'Weight (lb)' : 'Weight (kg)'}
                    stroke="#38bdf8"
                    strokeWidth={2.5}
                    dot={{ r: 3 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Calorie Intake Graph */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Calorie Intake Trend</CardTitle>
            <CardDescription>Daily logged calories over the last 7 days</CardDescription>
          </CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={charts.nutritionTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#98a2b3" fontSize={11} />
                <YAxis stroke="#98a2b3" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#171c26',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="calories"
                  name="Calories (kcal)"
                  stroke="#22c55e"
                  fill="rgba(34,197,94,0.2)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Protein Consumption Graph */}
        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Protein Consumption</CardTitle>
            <CardDescription>Daily grams of protein over the last 7 days</CardDescription>
          </CardHeader>
          <CardContent className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={charts.nutritionTrend}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="day" stroke="#98a2b3" fontSize={11} />
                <YAxis stroke="#98a2b3" fontSize={11} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#171c26',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="protein" name="Protein (g)" fill="#38bdf8" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
