'use client';

import React, { useEffect, useMemo, useState } from 'react';
import { Droplets, Plus, Trash2 } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { toast } from 'sonner';
import type { WaterLog } from '@/types/database';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';

export default function WaterTrackerPage() {
  const [logs, setLogs] = useState<WaterLog[]>([]);
  const [history, setHistory] = useState<Array<{ logged_date: string; amount_ml: number }>>([]);
  const [customMl, setCustomMl] = useState('350');
  const goalMl = 3000;

  const loadWater = async () => {
    const res = await fetch('/api/health/water');
    const data = await res.json();
    if (res.ok) {
      setLogs(data.logs ?? []);
      setHistory(data.history ?? []);
    }
  };

  useEffect(() => {
    loadWater();
  }, []);

  const totalToday = useMemo(() => logs.reduce((acc, l) => acc + l.amount_ml, 0), [logs]);

  const chartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const row of history) {
      map.set(row.logged_date, (map.get(row.logged_date) ?? 0) + row.amount_ml);
    }
    return Array.from(map.entries()).map(([date, ml]) => ({ date: date.slice(5), ml }));
  }, [history]);

  const logWater = async (ml: number) => {
    if (ml < 50 || ml > 5000) {
      toast.error('Enter between 50 and 5000 ml.');
      return;
    }
    const res = await fetch('/api/health/water', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ amount_ml: ml }),
    });
    if (res.ok) {
      toast.success(`Logged ${ml} ml`);
      loadWater();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Water &amp; Hydration</h1>
        <p className="text-sm text-[var(--text-secondary)]">
          Quickly log glasses or bottles and monitor daily hydration consistency.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Droplets className="h-5 w-5 text-cyan-400" />
            Today&apos;s Hydration: <span className="tabular-nums">{totalToday} / {goalMl} ml</span>
          </CardTitle>
          <CardDescription>{Math.round((totalToday / goalMl) * 100)}% of daily target</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Progress value={totalToday} max={goalMl} className="h-3" barClassName="bg-cyan-400" />
          <div className="flex flex-wrap gap-2">
            {[250, 500, 750, 1000].map((amt) => (
              <Button key={amt} size="sm" variant="secondary" onClick={() => logWater(amt)}>
                <Plus className="h-3.5 w-3.5" /> {amt} ml
              </Button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              logWater(Number(customMl));
            }}
            className="flex gap-2 max-w-xs"
          >
            <Input
              type="number"
              min={50}
              max={5000}
              value={customMl}
              onChange={(e) => setCustomMl(e.target.value)}
              placeholder="Custom ml"
            />
            <Button type="submit">Add</Button>
          </form>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">14-Day Hydration History</CardTitle>
          </CardHeader>
          <CardContent className="h-60">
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
                <Bar dataKey="ml" name="Water (ml)" fill="#22d3ee" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Today&apos;s Entries</CardTitle>
          </CardHeader>
          <CardContent className="space-y-2">
            {logs.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)]">No hydration logs today.</p>
            ) : (
              logs.map((l) => (
                <div
                  key={l.id}
                  className="flex items-center justify-between rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 text-sm"
                >
                  <span className="font-medium tabular-nums">{l.amount_ml} ml</span>
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[var(--text-muted)]">
                      {new Date(l.logged_at).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </span>
                    <button
                      type="button"
                      aria-label="Delete water log"
                      onClick={async () => {
                        await fetch(`/api/health/water?id=${l.id}`, { method: 'DELETE' });
                        loadWater();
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
    </div>
  );
}
