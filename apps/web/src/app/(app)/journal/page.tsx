'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Calendar,
  Copy,
  Dumbbell,
  Moon,
  Plus,
  Save,
  Sun,
  Sunrise,
  Sunset,
} from 'lucide-react';
import { toast } from 'sonner';
import { formatLocalDate, cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/controls';

interface JournalResponse {
  date: string;
  journal: {
    mood: 'great' | 'good' | 'neutral' | 'tired' | 'stressed' | null;
    energy_level: number | null;
    notes: string;
    custom_metrics: Record<string, string | number>;
  } | null;
  recentJournals: Array<{ journal_date: string; mood: string | null; energy_level: number | null }>;
  summary: {
    meals: Array<{
      id: string;
      meal_type: string;
      meal_entries?: Array<{ food_name: string; calories: number; protein_g: number }>;
    }>;
    workouts: Array<{ id: string; name: string; status: string; total_sets: number; total_volume_kg: number }>;
    weight: { weight_kg: number; bmi: number | null } | null;
    waterLogs: Array<{ amount_ml: number; logged_at: string }>;
    sleepLogs: Array<{ duration_minutes: number; quality_rating: number | null }>;
    activityLogs: Array<{ activity_type: string; steps: number; duration_minutes: number }>;
  };
}

export default function DailyJournalPage() {
  const [date, setDate] = useState(formatLocalDate());
  const [data, setData] = useState<JournalResponse | null>(null);
  const [mood, setMood] = useState('good');
  const [energy, setEnergy] = useState('4');
  const [notes, setNotes] = useState('');
  const [customKey, setCustomKey] = useState('');
  const [customVal, setCustomVal] = useState('');
  const [customMetrics, setCustomMetrics] = useState<Record<string, string | number>>({});
  const [saving, setSaving] = useState(false);

  const loadDate = async (d: string) => {
    const res = await fetch(`/api/journal?date=${d}`);
    const json: JournalResponse = await res.json();
    if (res.ok) {
      setData(json);
      setMood(json.journal?.mood ?? 'good');
      setEnergy(String(json.journal?.energy_level ?? 4));
      setNotes(json.journal?.notes ?? '');
      setCustomMetrics(json.journal?.custom_metrics ?? {});
    }
  };

  useEffect(() => {
    loadDate(date);
  }, [date]);

  const handleSaveJournal = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/journal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          journal_date: date,
          mood,
          energy_level: Number(energy),
          notes,
          custom_metrics: customMetrics,
        }),
      });
      if (res.ok) {
        toast.success(`Saved journal for ${date}`);
        loadDate(date);
      } else {
        toast.error('Could not save journal.');
      }
    } finally {
      setSaving(false);
    }
  };

  const handleCopyYesterdayMeals = async () => {
    const prev = new Date(`${date}T00:00:00`);
    prev.setDate(prev.getDate() - 1);
    const prevIso = formatLocalDate(prev);
    const res = await fetch('/api/nutrition/copy-day', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ from_date: prevIso, to_date: date }),
    });
    const json = await res.json();
    if (res.ok) {
      toast.success(`Copied ${json.copiedEntries} meal entries from ${prevIso}.`);
      loadDate(date);
    } else {
      toast.error(json.error || `No meals found on ${prevIso}.`);
    }
  };

  const mealsByType = (type: string) =>
    (data?.summary.meals ?? [])
      .filter((m) => m.meal_type === type)
      .flatMap((m) => m.meal_entries ?? []);

  const totalWater = (data?.summary.waterLogs ?? []).reduce((a, w) => a + w.amount_ml, 0);
  const totalSteps = (data?.summary.activityLogs ?? []).reduce((a, l) => a + l.steps, 0);
  const totalSleepH = (
    (data?.summary.sleepLogs ?? []).reduce((a, s) => a + s.duration_minutes, 0) / 60
  ).toFixed(1);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <BookOpen className="h-6 w-6 text-[var(--accent)]" />
            Daily Fitness Journal &amp; Timeline
          </h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Review any date&apos;s meals, workouts, weight, mood, energy, and notes.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Calendar className="h-4 w-4 text-[var(--text-muted)] absolute left-3 top-3" />
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="pl-9 w-40"
            />
          </div>
          <Button size="sm" variant="secondary" onClick={handleCopyYesterdayMeals}>
            <Copy className="h-4 w-4" /> Copy Yesterday&apos;s Meals
          </Button>
        </div>
      </div>

      {/* Morning -> Afternoon -> Evening -> Night Timeline */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Sunrise className="h-4 w-4 text-amber-400" /> Morning
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-1.5">
            <p>
              Weight:{' '}
              <strong className="tabular-nums">
                {data?.summary.weight ? `${data.summary.weight.weight_kg} kg` : 'Not logged'}
              </strong>
            </p>
            <p>
              Breakfast:{' '}
              <strong>
                {mealsByType('breakfast').length > 0
                  ? `${mealsByType('breakfast').length} items`
                  : 'Empty'}
              </strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Sun className="h-4 w-4 text-[var(--accent)]" /> Afternoon
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-1.5">
            <p>
              Lunch:{' '}
              <strong>
                {mealsByType('lunch').length > 0 ? `${mealsByType('lunch').length} items` : 'Empty'}
              </strong>
            </p>
            <p>
              Hydration: <strong className="tabular-nums">{totalWater} ml</strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Sunset className="h-4 w-4 text-orange-400" /> Evening
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-1.5">
            <p>
              Workouts:{' '}
              <strong>
                {(data?.summary.workouts ?? []).length > 0
                  ? data!.summary.workouts.map((w) => w.name).join(', ')
                  : 'Rest / Pending'}
              </strong>
            </p>
            <p>
              Steps: <strong className="tabular-nums">{totalSteps.toLocaleString()}</strong>
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Moon className="h-4 w-4 text-indigo-400" /> Night
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs space-y-1.5">
            <p>
              Dinner:{' '}
              <strong>
                {mealsByType('dinner').length > 0 ? `${mealsByType('dinner').length} items` : 'Empty'}
              </strong>
            </p>
            <p>
              Sleep: <strong className="tabular-nums">{totalSleepH} hrs</strong>
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Mood, Energy, Notes & Custom Fields */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Daily Reflection &amp; Custom Metrics ({date})</CardTitle>
            <CardDescription>Log subjective mood, energy, and custom daily observations.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSaveJournal} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Mood</label>
                  <Select value={mood} onChange={(e) => setMood(e.target.value)}>
                    <option value="great">Great / Motivated</option>
                    <option value="good">Good / Steady</option>
                    <option value="neutral">Neutral</option>
                    <option value="tired">Tired / Sore</option>
                    <option value="stressed">Stressed</option>
                  </Select>
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Energy Level (1–5)</label>
                  <Select value={energy} onChange={(e) => setEnergy(e.target.value)}>
                    <option value="5">5 — Peak Energy</option>
                    <option value="4">4 — High</option>
                    <option value="3">3 — Moderate</option>
                    <option value="2">2 — Low</option>
                    <option value="1">1 — Exhausted</option>
                  </Select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)]">Daily Notes</label>
                <Textarea
                  placeholder="How did training, digestion, and recovery feel today?"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
              </div>

              {/* Custom fields */}
              <div className="space-y-2">
                <label className="text-xs text-[var(--text-secondary)]">Custom Tracking Fields</label>
                <div className="flex flex-wrap gap-2">
                  {Object.entries(customMetrics).map(([k, v]) => (
                    <Badge key={k} variant="secondary" className="gap-1.5">
                      {k}: {String(v)}
                      <button
                        type="button"
                        onClick={() => {
                          const next = { ...customMetrics };
                          delete next[k];
                          setCustomMetrics(next);
                        }}
                        className="text-red-400 cursor-pointer"
                      >
                        ×
                      </button>
                    </Badge>
                  ))}
                </div>
                <div className="flex gap-2">
                  <Input
                    placeholder="Field (e.g. Creatine)"
                    value={customKey}
                    onChange={(e) => setCustomKey(e.target.value)}
                  />
                  <Input
                    placeholder="Value (e.g. 5g)"
                    value={customVal}
                    onChange={(e) => setCustomVal(e.target.value)}
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={() => {
                      if (!customKey.trim()) return;
                      setCustomMetrics({ ...customMetrics, [customKey.trim()]: customVal.trim() });
                      setCustomKey('');
                      setCustomVal('');
                    }}
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
              </div>

              <Button type="submit" disabled={saving}>
                <Save className="h-4 w-4" /> {saving ? 'Saving...' : 'Save Journal Entry'}
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Recent Journal Dates</CardTitle>
            <CardDescription>Jump to any recent day</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2">
            {(data?.recentJournals ?? []).length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No saved journal entries yet.</p>
            ) : (
              data!.recentJournals.map((rj) => (
                <button
                  key={rj.journal_date}
                  type="button"
                  onClick={() => setDate(rj.journal_date)}
                  className={cn(
                    'w-full flex items-center justify-between px-3 py-2 rounded-xl text-xs border cursor-pointer',
                    rj.journal_date === date
                      ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                      : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                  )}
                >
                  <span className="font-medium">{rj.journal_date}</span>
                  <span className="capitalize text-[var(--text-muted)]">
                    {rj.mood || 'logged'} • E:{rj.energy_level ?? '--'}/5
                  </span>
                </button>
              ))
            )}
            <div className="pt-3 border-t border-[var(--border-subtle)] flex flex-col gap-2">
              <Link href="/nutrition" className="text-xs text-[var(--accent)] hover:underline">
                Edit meals for {date} →
              </Link>
              <Link href="/workout/history" className="text-xs text-[var(--accent)] hover:underline flex items-center gap-1">
                <Dumbbell className="h-3.5 w-3.5" /> Repeat a previous workout →
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
