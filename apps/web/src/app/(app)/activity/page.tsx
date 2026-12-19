'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Activity, Footprints, Plus, Smartphone, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { ActivityLog } from '@/types/database';
import { formatDistance } from '@/lib/fitness-math';
import { formatLocalDate } from '@/lib/utils';
import { useAppTheme } from '@/components/providers/theme-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/controls';
import { Progress } from '@/components/ui/progress';

export default function ActivityTrackerPage() {
  const { unitSystem } = useAppTheme();
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [stepGoal, setStepGoal] = useState(8000);
  const [form, setForm] = useState({
    activity_date: formatLocalDate(),
    activity_type: 'steps' as 'steps' | 'walking' | 'running' | 'cycling' | 'other',
    steps: '5000',
    duration_minutes: '30',
    distance_km: '3.5',
    notes: '',
  });

  const loadActivity = async () => {
    const res = await fetch('/api/health/activity');
    const data = await res.json();
    if (res.ok) {
      setLogs(data.logs ?? []);
      setStepGoal(data.stepGoal ?? 8000);
    }
  };

  useEffect(() => {
    loadActivity();
  }, []);

  const today = formatLocalDate();
  const todayStats = useMemo(() => {
    const todayLogs = logs.filter((l) => l.activity_date === today);
    return {
      steps: todayLogs.reduce((a, l) => a + l.steps, 0),
      calories: todayLogs.reduce((a, l) => a + l.calories_burned_est, 0),
      minutes: todayLogs.reduce((a, l) => a + l.duration_minutes, 0),
    };
  }, [logs, today]);

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/health/activity', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        activity_date: form.activity_date,
        activity_type: form.activity_type,
        steps: Number(form.steps || 0),
        duration_minutes: Number(form.duration_minutes || 0),
        distance_km: Number(form.distance_km || 0),
        notes: form.notes,
      }),
    });
    if (res.ok) {
      toast.success('Activity logged.');
      setForm({ ...form, notes: '' });
      loadActivity();
    } else {
      toast.error('Could not save activity.');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Daily Activity &amp; Cardio</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Manually log daily steps, walking, running, and cycling with MET-based calorie burn estimates.
        </p>
      </div>

      {/* Today Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5 space-y-2">
            <div className="flex justify-between text-xs text-[var(--text-muted)]">
              <span className="flex items-center gap-1">
                <Footprints className="h-3.5 w-3.5 text-[var(--accent)]" /> Steps Today
              </span>
              <span>Goal {stepGoal.toLocaleString()}</span>
            </div>
            <p className="text-2xl font-bold tabular-nums">{todayStats.steps.toLocaleString()}</p>
            <Progress value={todayStats.steps} max={stepGoal} />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--text-muted)]">Active Cardio Time</p>
            <p className="text-2xl font-bold tabular-nums mt-1">{todayStats.minutes} min</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <p className="text-xs text-[var(--text-muted)]">Est. Active Burn</p>
            <p className="text-2xl font-bold tabular-nums mt-1">~{todayStats.calories} kcal</p>
            <p className="text-[11px] text-[var(--text-muted)]">Non-medical MET estimate</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Activity className="h-4 w-4 text-[var(--accent)]" />
              Log Activity
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLog} className="space-y-3">
              <Input
                type="date"
                value={form.activity_date}
                onChange={(e) => setForm({ ...form, activity_date: e.target.value })}
              />
              <Select
                value={form.activity_type}
                onChange={(e) =>
                  setForm({
                    ...form,
                    activity_type: e.target.value as typeof form.activity_type,
                  })
                }
              >
                <option value="steps">Daily Steps</option>
                <option value="walking">Walking</option>
                <option value="running">Running</option>
                <option value="cycling">Cycling</option>
                <option value="other">Other Cardio</option>
              </Select>
              <div className="grid grid-cols-3 gap-2">
                <div className="space-y-1">
                  <label className="text-[11px] text-[var(--text-secondary)]">Steps</label>
                  <Input
                    type="number"
                    min={0}
                    value={form.steps}
                    onChange={(e) => setForm({ ...form, steps: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[var(--text-secondary)]">Minutes</label>
                  <Input
                    type="number"
                    min={0}
                    value={form.duration_minutes}
                    onChange={(e) => setForm({ ...form, duration_minutes: e.target.value })}
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] text-[var(--text-secondary)]">Dist (km)</label>
                  <Input
                    type="number"
                    step="0.1"
                    min={0}
                    value={form.distance_km}
                    onChange={(e) => setForm({ ...form, distance_km: e.target.value })}
                  />
                </div>
              </div>
              <Input
                placeholder="Notes (optional)"
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
              />
              <Button type="submit" className="w-full">
                <Plus className="h-4 w-4" /> Log Activity
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Activity History</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {logs.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No activities logged yet.</p>
            ) : (
              logs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold capitalize">{l.activity_type}</span>
                      <Badge variant="secondary">{l.activity_date}</Badge>
                      <Badge variant="secondary">Manual</Badge>
                    </div>
                    <p className="text-[var(--text-muted)] tabular-nums mt-0.5">
                      {l.steps.toLocaleString()} steps • {l.duration_minutes} min •{' '}
                      {formatDistance(Number(l.distance_km), unitSystem)} • ~{l.calories_burned_est} kcal
                    </p>
                  </div>
                  <button
                    type="button"
                    aria-label="Delete activity"
                    onClick={async () => {
                      await fetch(`/api/health/activity?id=${l.id}`, { method: 'DELETE' });
                      loadActivity();
                    }}
                    className="p-1.5 text-red-400 hover:bg-red-500/15 rounded cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Modular Wearable Adapter Status */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Smartphone className="h-4 w-4 text-[var(--text-secondary)]" />
            Wearable &amp; Health Platform Integrations (Optional Modular Adapters)
          </CardTitle>
          <CardDescription>
            FITVERSE never fabricates wearable sync data. Native HealthKit / Health Connect bridges can be plugged into <code>activity_logs</code> when mobile permissions are granted.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 flex items-center justify-between">
            <div>
              <p className="font-semibold">Apple Health (HealthKit)</p>
              <p className="text-[var(--text-muted)]">Requires iOS native companion bridge</p>
            </div>
            <Badge variant="secondary">Not Connected</Badge>
          </div>
          <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-3.5 flex items-center justify-between">
            <div>
              <p className="font-semibold">Android Health Connect</p>
              <p className="text-[var(--text-muted)]">Requires Android Health Connect permission</p>
            </div>
            <Badge variant="secondary">Not Connected</Badge>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
