'use client';

import React, { useEffect, useState } from 'react';
import { Info, Scale } from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceArea,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { assessBMI, calculateAgeFromDob } from '@fitverse/core';
import type { WeightLog } from '@/types/database';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';

export default function BMICenterPage() {
  const [weightKg, setWeightKg] = useState(70);
  const [heightCm, setHeightCm] = useState(172);
  const [age, setAge] = useState<number | null>(25);
  const [weights, setWeights] = useState<WeightLog[]>([]);

  useEffect(() => {
    const load = async () => {
      const res = await fetch('/api/progress');
      const data = await res.json();
      if (res.ok && data.profile) {
        if (data.profile.current_weight_kg) setWeightKg(Number(data.profile.current_weight_kg));
        if (data.profile.height_cm) setHeightCm(Number(data.profile.height_cm));
        const resolvedAge =
          calculateAgeFromDob(data.profile.date_of_birth) ?? data.profile.age ?? 25;
        setAge(resolvedAge);
        setWeights(data.weights ?? []);
      }
    };
    load();
  }, []);

  const assessment = assessBMI(weightKg, heightCm, age);
  const bmiHistory = weights
    .filter((w) => w.bmi != null)
    .map((w) => ({ date: w.logged_date.slice(5), bmi: Number(w.bmi) }));

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <div>
        <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
          <Scale className="h-6 w-6 text-[var(--accent)]" />
          BMI &amp; Body Composition Reference
        </h1>
        <p className="text-sm text-[var(--text-secondary)]">
          WHO-aligned adult BMI screening calculator with pediatric age-guardrails and historical trends.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Interactive BMI Calculator</CardTitle>
            <CardDescription>Formula: Weight (kg) / (Height (m) × Height (m))</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)]">Weight (kg)</label>
                <Input
                  type="number"
                  step="0.1"
                  value={weightKg}
                  onChange={(e) => setWeightKg(Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)]">Height (cm)</label>
                <Input
                  type="number"
                  value={heightCm}
                  onChange={(e) => setHeightCm(Number(e.target.value) || 0)}
                />
              </div>
              <div className="space-y-1">
                <label className="text-xs text-[var(--text-secondary)]">Age (yrs)</label>
                <Input
                  type="number"
                  value={age ?? ''}
                  onChange={(e) => setAge(e.target.value ? Number(e.target.value) : null)}
                />
              </div>
            </div>

            <div className="rounded-2xl bg-[var(--bg-elevated)] p-5 border border-[var(--border-subtle)] space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--text-muted)]">Calculated BMI</span>
                <Badge variant={assessment.isAdult ? 'default' : 'warning'}>
                  {assessment.category}
                </Badge>
              </div>
              <p className="text-4xl font-bold tabular-nums">{assessment.bmi}</p>
              <p className="text-xs text-[var(--text-secondary)]">{assessment.healthyRangeLabel}</p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Info className="h-4 w-4 text-sky-400" />
              Interpretation &amp; Clinical Context
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3 text-xs text-[var(--text-secondary)] leading-relaxed">
            <p className="text-[var(--text-primary)] font-medium">{assessment.guidance}</p>
            {assessment.isAdult ? (
              <div className="space-y-1.5 pt-2">
                <p className="font-semibold text-[var(--text-primary)]">WHO Adult Categories:</p>
                <div className="grid grid-cols-2 gap-2">
                  <div className="rounded-lg bg-[var(--bg-elevated)] p-2">Below 18.5: Underweight</div>
                  <div className="rounded-lg bg-[var(--bg-elevated)] p-2">18.5 – 24.9: Normal range</div>
                  <div className="rounded-lg bg-[var(--bg-elevated)] p-2">25.0 – 29.9: Overweight</div>
                  <div className="rounded-lg bg-[var(--bg-elevated)] p-2">30.0+: Obesity</div>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-amber-200">
                Adult cutoffs are intentionally disabled for ages under 18. Consult a pediatrician for
                age- and sex-specific BMI percentile interpretation.
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Historical BMI Trend</CardTitle>
          <CardDescription>Computed from your logged weights</CardDescription>
        </CardHeader>
        <CardContent className="h-64">
          {bmiHistory.length === 0 ? (
            <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
              Log weight entries in Body Progress to view historical BMI trends.
            </div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={bmiHistory}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.06)" />
                <XAxis dataKey="date" stroke="#98a2b3" fontSize={11} />
                <YAxis stroke="#98a2b3" fontSize={11} domain={[15, 35]} />
                <ReferenceArea y1={18.5} y2={24.9} fill="rgba(34,197,94,0.10)" />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#171c26',
                    border: '1px solid rgba(255,255,255,0.1)',
                    borderRadius: '12px',
                    fontSize: '12px',
                  }}
                />
                <Line type="monotone" dataKey="bmi" name="BMI" stroke="#b8ff3c" strokeWidth={2.5} />
              </LineChart>
            </ResponsiveContainer>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
