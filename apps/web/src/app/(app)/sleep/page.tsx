'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Plus, Star, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import type { SleepLog } from '@/types/database';
import { formatLocalDate } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/controls';

export default function SleepTrackerPage() {
  const [logs, setLogs] = useState<SleepLog[]>([]);
  const [goalHours, setGoalHours] = useState(8);
  const [sleepDate, setSleepDate] = useState(formatLocalDate());
  const [bedtime, setBedtime] = useState('23:00');
  const [wakeTime, setWakeTime] = useState('07:00');
  const [quality, setQuality] = useState('4');
  const [notes, setNotes] = useState('');

  const loadSleep = async () => {
    const res = await fetch('/api/health/sleep');
    const data = await res.json();
    if (res.ok) {
      setLogs(data.logs ?? []);
      setGoalHours(data.sleepGoalHours ?? 8);
    }
  };

  useEffect(() => {
    loadSleep();
  }, []);

  const handleLog = async (e: React.FormEvent) => {
    e.preventDefault();
    const bedtimeIso = `${sleepDate}T${bedtime}:00`;
    const wakeIso = `${sleepDate}T${wakeTime}:00`;

    const res = await fetch('/api/health/sleep', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sleep_date: sleepDate,
        bedtime: bedtimeIso,
        wake_time: wakeIso,
        quality_rating: Number(quality),
        notes,
      }),
    });
    const data = await res.json();
    if (res.ok) {
      toast.success('Sleep entry logged.');
      setNotes('');
      loadSleep();
    } else {
      toast.error(data.error || 'Could not save sleep log.');
    }
  };

  const chartData = [...logs]
    .reverse()
    .slice(-14)
    .map((l) => ({
      date: l.sleep_date.slice(5),
      hours: Number((l.duration_minutes / 60).toFixed(1)),
    }));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Sleep &amp; Recovery</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Track bedtime, wake-up time, sleep duration, and rest quality against your {goalHours}h goal.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Moon className="h-4 w-4 text-indigo-400" />
              Log Sleep
            </CardTitle>
            <CardDescription>Duration is computed automatically</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleLog} className="space-y-3">
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)]">Date</label>
                <Input type="date" value={sleepDate} onChange={(e) => setSleepDate(e.target.value)} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Bedtime</label>
                  <Input type="time" value={bedtime} onChange={(e) => setBedtime(e.target.value)} />
                </div>
                <div className="space-y-1">
                  <label className="text-xs text-[var(--text-secondary)]">Wake-up</label>
                  <Input type="time" value={wakeTime} onChange={(e) => setWakeTime(e.target.value)} />
                </div>
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)]">Quality (1-5)</label>
                <Select value={quality} onChange={(e) => setQuality(e.target.value)}>
                  <option value="5">5 — Deep &amp; Restorative</option>
                  <option value="4">4 — Good</option>
                  <option value="3">3 — Average</option>
                  <option value="2">2 — Interrupted</option>
                  <option value="1">1 — Poor</option>
                </Select>
              </div>
              <Input
                placeholder="Notes (optional)"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
              <Button type="submit" className="w-full">
                <Plus className="h-4 w-4" /> Save Sleep Entry
              </Button>
            </form>
          </CardContent>
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Sleep Duration Trend (Hours)</CardTitle>
            <CardDescription>Last 14 logged nights</CardDescription>
          </CardHeader>
          <CardContent className="h-64">
            {chartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                Log your first night of sleep to view trends.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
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
                  <Bar dataKey="hours" name="Hours" fill="#818cf8" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Sleep History</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          {logs.length === 0 ? (
            <p className="text-xs text-[var(--text-muted)]">No sleep entries recorded yet.</p>
          ) : (
            logs.map((l) => (
              <div
                key={l.id}
                className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm"
              >
                <div>
                  <p className="font-semibold">
                    {l.sleep_date} •{' '}
                    <span className="text-indigo-400 tabular-nums">
                      {(l.duration_minutes / 60).toFixed(1)}h
                    </span>
                  </p>
                  {l.notes && <p className="text-xs text-[var(--text-muted)]">{l.notes}</p>}
                </div>
                <div className="flex items-center gap-3">
                  {l.quality_rating && (
                    <span className="inline-flex items-center gap-1 text-xs text-amber-400 tabular-nums">
                      <Star className="h-3.5 w-3.5 fill-amber-400" /> {l.quality_rating}/5
                    </span>
                  )}
                  <button
                    type="button"
                    aria-label="Delete sleep log"
                    onClick={async () => {
                      await fetch(`/api/health/sleep?id=${l.id}`, { method: 'DELETE' });
                      loadSleep();
                    }}
                    className="text-red-400 p-1 hover:bg-red-500/15 rounded cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))
          )}
        </CardContent>
      </Card>
    </div>
  );
}
