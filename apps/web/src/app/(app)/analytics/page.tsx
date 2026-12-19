'use client';

import React, { useEffect, useState } from 'react';
import {
  Award,
  Download,
  Flame,
  Target,
  Trophy,
  Zap,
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
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { toast } from 'sonner';
import type { Achievement, PersonalRecord, UserAchievement } from '@/types/database';
import { formatLocalDate, cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress, Skeleton } from '@/components/ui/progress';

interface AnalyticsPayload {
  range: { from: string; to: string };
  profile: {
    full_name: string;
    current_weight_kg: number | null;
    target_weight_kg: number | null;
    primary_goal: string;
  } | null;
  summary: {
    totalSessions: number;
    totalHours: number;
    totalVolumeKg: number;
    workoutStreak: number;
    dailyFitnessStreak: number;
  };
  charts: {
    weightSeries: Array<{ date: string; weight: number }>;
    nutritionSeries: Array<{ date: string; calories: number; protein: number }>;
    waterSeries: Array<{ date: string; ml: number }>;
    sleepSeries: Array<{ date: string; hours: number }>;
    strengthSeries: Array<{ date: string; est1rm: number }>;
  };
  personalRecords: Array<PersonalRecord & { exercise?: { name: string; muscle_group: string } }>;
  achievements: Achievement[];
  userAchievements: UserAchievement[];
  challenges: Array<{ title: string; current: number; target: number; unit: string }>;
}

export default function AnalyticsPage() {
  const [preset, setPreset] = useState<'7d' | '30d' | 'custom'>('30d');
  const [fromDate, setFromDate] = useState(
    formatLocalDate(new Date(Date.now() - 29 * 86400000))
  );
  const [toDate, setToDate] = useState(formatLocalDate());
  const [data, setData] = useState<AnalyticsPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadAnalytics = async (from: string, to: string) => {
    setLoading(true);
    try {
      const res = await fetch(`/api/analytics?from=${from}&to=${to}`);
      const json = await res.json();
      if (res.ok) setData(json);
    } catch {
      toast.error('Failed to load analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAnalytics(fromDate, toDate);
  }, [fromDate, toDate]);

  const applyPreset = (p: '7d' | '30d') => {
    setPreset(p);
    const days = p === '7d' ? 6 : 29;
    setFromDate(formatLocalDate(new Date(Date.now() - days * 86400000)));
    setToDate(formatLocalDate());
  };

  const handleExportPdf = () => {
    if (!data) return;
    const doc = new jsPDF();
    doc.setFontSize(18);
    doc.text('FITVERSE Performance & Wellness Report', 14, 20);
    doc.setFontSize(10);
    doc.text(
      `Athlete: ${data.profile?.full_name || 'FITVERSE User'} | Period: ${data.range.from} to ${data.range.to}`,
      14,
      28
    );

    autoTable(doc, {
      startY: 35,
      head: [['Metric', 'Value']],
      body: [
        ['Total Workout Sessions', String(data.summary.totalSessions)],
        ['Total Training Hours', `${data.summary.totalHours} hrs`],
        ['Total Volume Lifted', `${data.summary.totalVolumeKg.toLocaleString()} kg`],
        ['Workout Streak', `${data.summary.workoutStreak} days`],
        ['Daily Fitness Streak', `${data.summary.dailyFitnessStreak} days`],
        [
          'Current Weight',
          data.profile?.current_weight_kg ? `${data.profile.current_weight_kg} kg` : '--',
        ],
      ],
    });

    if (data.personalRecords.length > 0) {
      autoTable(doc, {
        head: [['Exercise', 'Max Weight (kg)', 'Max Reps', 'Est. 1RM (kg)']],
        body: data.personalRecords.map((pr) => [
          pr.exercise?.name ?? 'Exercise',
          String(pr.max_weight_kg),
          String(pr.max_reps),
          String(pr.estimated_1rm_kg),
        ]),
      });
    }

    doc.save(`fitverse-report-${data.range.from}-to-${data.range.to}.pdf`);
    toast.success('PDF report downloaded.');
  };

  const unlockedSet = new Set((data?.userAchievements ?? []).map((u) => u.achievement_id));
  const totalXp = (data?.achievements ?? [])
    .filter((a) => unlockedSet.has(a.id))
    .reduce((acc, a) => acc + a.xp, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics, Reports &amp; Achievements</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Filter performance across custom ranges, track streaks &amp; PRs, and export PDF reports.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => applyPreset('7d')}
            className={cn(
              'px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer',
              preset === '7d'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            )}
          >
            Weekly (7d)
          </button>
          <button
            type="button"
            onClick={() => applyPreset('30d')}
            className={cn(
              'px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer',
              preset === '30d'
                ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                : 'bg-[var(--bg-surface)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
            )}
          >
            Monthly (30d)
          </button>
          <Input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setPreset('custom');
              setFromDate(e.target.value);
            }}
            className="w-36 h-8 text-xs"
          />
          <Input
            type="date"
            value={toDate}
            onChange={(e) => {
              setPreset('custom');
              setToDate(e.target.value);
            }}
            className="w-36 h-8 text-xs"
          />
          <a href="/api/analytics/csv">
            <Button size="sm" variant="secondary">
              <Download className="h-4 w-4" /> Export CSV
            </Button>
          </a>
          <Button size="sm" onClick={handleExportPdf} disabled={!data}>
            <Download className="h-4 w-4" /> Export PDF
          </Button>
        </div>
      </div>

      {loading || !data ? (
        <div className="space-y-4">
          <Skeleton className="h-28" />
          <Skeleton className="h-64" />
        </div>
      ) : (
        <>
          {/* KPI Summary */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-[var(--text-muted)]">Sessions</p>
                <p className="text-2xl font-bold tabular-nums">{data.summary.totalSessions}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-[var(--text-muted)]">Workout Hours</p>
                <p className="text-2xl font-bold tabular-nums">{data.summary.totalHours}h</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-[var(--text-muted)]">Volume Lifted</p>
                <p className="text-2xl font-bold tabular-nums">
                  {data.summary.totalVolumeKg.toLocaleString()} kg
                </p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                  <Flame className="h-3 w-3 text-amber-400" /> Workout Streak
                </p>
                <p className="text-2xl font-bold tabular-nums">{data.summary.workoutStreak}d</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <p className="text-[11px] text-[var(--text-muted)] flex items-center gap-1">
                  <Zap className="h-3 w-3 text-[var(--accent)]" /> Daily Streak
                </p>
                <p className="text-2xl font-bold tabular-nums">{data.summary.dailyFitnessStreak}d</p>
              </CardContent>
            </Card>
          </div>

          {/* Weekly Challenges */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Target className="h-4 w-4 text-[var(--accent)]" />
                Weekly Challenges
              </CardTitle>
              <CardDescription>Live progress computed from your last 7 days</CardDescription>
            </CardHeader>
            <CardContent className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {data.challenges.map((ch) => (
                <div
                  key={ch.title}
                  className="rounded-xl bg-[var(--bg-elevated)] p-4 border border-[var(--border-subtle)] space-y-2"
                >
                  <p className="text-xs font-medium">{ch.title}</p>
                  <p className="text-sm font-bold tabular-nums">
                    {ch.current.toLocaleString()} / {ch.target.toLocaleString()} {ch.unit}
                  </p>
                  <Progress value={ch.current} max={ch.target} />
                </div>
              ))}
            </CardContent>
          </Card>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Strength Progression (Peak Est. 1RM kg)</CardTitle>
              </CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.charts.strengthSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" stroke="#98a2b3" fontSize={11} />
                    <YAxis stroke="#98a2b3" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#171c26',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Line type="monotone" dataKey="est1rm" name="Est. 1RM (kg)" stroke="#b8ff3c" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Weight Progression (kg)</CardTitle>
              </CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={data.charts.weightSeries}>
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
                    <Line type="monotone" dataKey="weight" name="Weight (kg)" stroke="#38bdf8" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Calorie &amp; Protein Trends</CardTitle>
              </CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <AreaChart data={data.charts.nutritionSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" stroke="#98a2b3" fontSize={11} />
                    <YAxis stroke="#98a2b3" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#171c26',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Area type="monotone" dataKey="calories" name="Calories" stroke="#22c55e" fill="rgba(34,197,94,0.2)" />
                    <Area type="monotone" dataKey="protein" name="Protein (g)" stroke="#38bdf8" fill="rgba(56,189,248,0.15)" />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-sm">Hydration (ml) &amp; Sleep (hrs) Consistency</CardTitle>
              </CardHeader>
              <CardContent className="h-56">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={data.charts.waterSeries}>
                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                    <XAxis dataKey="date" stroke="#98a2b3" fontSize={11} />
                    <YAxis stroke="#98a2b3" fontSize={11} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: '#171c26',
                        border: '1px solid rgba(255,255,255,0.1)',
                        borderRadius: '12px',
                        fontSize: '12px',
                      }}
                    />
                    <Bar dataKey="ml" name="Water (ml)" fill="#22d3ee" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          {/* Personal Records & Achievement Badges */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle className="text-base flex items-center gap-2">
                  <Trophy className="h-4 w-4 text-amber-400" />
                  Personal Records
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {data.personalRecords.length === 0 ? (
                  <p className="text-xs text-[var(--text-muted)]">
                    Complete workouts with weights and reps to set your first PR.
                  </p>
                ) : (
                  data.personalRecords.map((pr) => (
                    <div
                      key={pr.id}
                      className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs"
                    >
                      <div>
                        <p className="font-semibold">{pr.exercise?.name ?? 'Exercise'}</p>
                        <p className="text-[var(--text-muted)] capitalize">
                          {pr.exercise?.muscle_group?.replace('_', ' ')}
                        </p>
                      </div>
                      <div className="text-right tabular-nums">
                        <p className="font-bold text-[var(--accent)]">
                          {pr.max_weight_kg} kg × {pr.max_reps}
                        </p>
                        <p className="text-[11px] text-[var(--text-muted)]">
                          Est. 1RM: {pr.estimated_1rm_kg} kg
                        </p>
                      </div>
                    </div>
                  ))
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base flex items-center gap-2">
                    <Award className="h-4 w-4 text-[var(--accent)]" />
                    Achievement Badges
                  </CardTitle>
                  <Badge variant="default" className="tabular-nums">
                    {totalXp} XP
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {data.achievements.map((ach) => {
                  const unlocked = unlockedSet.has(ach.id);
                  return (
                    <div
                      key={ach.id}
                      className={cn(
                        'rounded-xl border p-3 text-xs space-y-1',
                        unlocked
                          ? 'border-[var(--accent)]/40 bg-[var(--accent-soft)]'
                          : 'border-[var(--border-subtle)] bg-[var(--bg-elevated)] opacity-60'
                      )}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{ach.title}</span>
                        <Badge variant={unlocked ? 'success' : 'secondary'}>{ach.xp} XP</Badge>
                      </div>
                      <p className="text-[11px] text-[var(--text-secondary)]">{ach.description}</p>
                    </div>
                  );
                })}
              </CardContent>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
