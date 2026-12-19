'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import {
  Camera,
  Columns2,
  Plus,
  Ruler,
  Scale,
  Trash2,
} from 'lucide-react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { toast } from 'sonner';
import type { BodyMeasurement, ProgressPhoto, WeightLog } from '@/types/database';
import { calculateBMI, formatWeight, getBMICategory } from '@/lib/fitness-math';
import { formatLocalDate } from '@/lib/utils';
import { useAppTheme } from '@/components/providers/theme-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Progress, Skeleton } from '@/components/ui/progress';
import { Select } from '@/components/ui/controls';
import { Modal } from '@/components/ui/modal';

export default function BodyProgressPage() {
  const { unitSystem } = useAppTheme();
  const [profile, setProfile] = useState<{
    height_cm: number | null;
    current_weight_kg: number | null;
    target_weight_kg: number | null;
  } | null>(null);
  const [weights, setWeights] = useState<WeightLog[]>([]);
  const [measurements, setMeasurements] = useState<BodyMeasurement[]>([]);
  const [photos, setPhotos] = useState<ProgressPhoto[]>([]);
  const [loading, setLoading] = useState(true);

  const [weightModal, setWeightModal] = useState(false);
  const [weightForm, setWeightForm] = useState({
    weight_kg: '',
    body_fat_pct: '',
    logged_date: formatLocalDate(),
    notes: '',
  });

  const [measureModal, setMeasureModal] = useState(false);
  const [measureForm, setMeasureForm] = useState({
    measured_date: formatLocalDate(),
    chest_cm: '',
    waist_cm: '',
    hip_cm: '',
    arm_cm: '',
    thigh_cm: '',
    notes: '',
  });

  const [photoModal, setPhotoModal] = useState(false);
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [photoMeta, setPhotoMeta] = useState({
    photo_date: formatLocalDate(),
    pose: 'front',
    weight_kg: '',
    notes: '',
  });
  const [uploading, setUploading] = useState(false);

  // Two-date comparison
  const [compareLeftId, setCompareLeftId] = useState('');
  const [compareRightId, setCompareRightId] = useState('');

  const loadAll = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/progress');
      const data = await res.json();
      if (res.ok) {
        setProfile(data.profile);
        setWeights(data.weights ?? []);
        setMeasurements(data.measurements ?? []);
        const ph: ProgressPhoto[] = data.photos ?? [];
        setPhotos(ph);
        if (ph.length >= 2) {
          setCompareLeftId(ph[ph.length - 1].id);
          setCompareRightId(ph[0].id);
        }
      }
    } catch {
      toast.error('Failed to load body progress data.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const latestWeight = weights.length > 0 ? weights[weights.length - 1].weight_kg : profile?.current_weight_kg ?? null;
  const startWeight = weights.length > 0 ? weights[0].weight_kg : latestWeight;
  const targetWeight = profile?.target_weight_kg ?? null;

  const goalProgressPct = useMemo(() => {
    if (!startWeight || !latestWeight || !targetWeight) return 0;
    const totalDelta = Math.abs(targetWeight - startWeight);
    if (totalDelta < 0.1) return 100;
    const covered = Math.abs(latestWeight - startWeight);
    const movingRightDirection =
      (targetWeight < startWeight && latestWeight <= startWeight) ||
      (targetWeight > startWeight && latestWeight >= startWeight);
    if (!movingRightDirection) return 0;
    return Math.min(100, Math.round((covered / totalDelta) * 100));
  }, [startWeight, latestWeight, targetWeight]);

  const currentBmi =
    latestWeight && profile?.height_cm ? calculateBMI(latestWeight, profile.height_cm) : null;

  const handleLogWeight = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'log_weight',
        weight_kg: Number(weightForm.weight_kg),
        body_fat_pct: weightForm.body_fat_pct ? Number(weightForm.body_fat_pct) : null,
        logged_date: weightForm.logged_date,
        notes: weightForm.notes,
      }),
    });
    if (res.ok) {
      toast.success('Weight entry saved.');
      setWeightModal(false);
      loadAll();
    } else {
      toast.error('Could not save weight entry.');
    }
  };

  const handleLogMeasurement = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/progress', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'log_measurement',
        measured_date: measureForm.measured_date,
        chest_cm: measureForm.chest_cm ? Number(measureForm.chest_cm) : null,
        waist_cm: measureForm.waist_cm ? Number(measureForm.waist_cm) : null,
        hip_cm: measureForm.hip_cm ? Number(measureForm.hip_cm) : null,
        arm_cm: measureForm.arm_cm ? Number(measureForm.arm_cm) : null,
        thigh_cm: measureForm.thigh_cm ? Number(measureForm.thigh_cm) : null,
        notes: measureForm.notes,
      }),
    });
    if (res.ok) {
      toast.success('Body measurements saved.');
      setMeasureModal(false);
      loadAll();
    } else {
      toast.error('Could not save measurements.');
    }
  };

  const handleUploadPhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!photoFile) {
      toast.error('Please select an image.');
      return;
    }
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('file', photoFile);
      fd.append('photo_date', photoMeta.photo_date);
      fd.append('pose', photoMeta.pose);
      if (photoMeta.weight_kg) fd.append('weight_kg', photoMeta.weight_kg);
      fd.append('notes', photoMeta.notes);

      const res = await fetch('/api/progress/photos', { method: 'POST', body: fd });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Upload failed.');
        return;
      }
      toast.success('Private progress photo uploaded.');
      setPhotoModal(false);
      setPhotoFile(null);
      loadAll();
    } catch {
      toast.error('Error uploading photo.');
    } finally {
      setUploading(false);
    }
  };

  const leftPhoto = photos.find((p) => p.id === compareLeftId);
  const rightPhoto = photos.find((p) => p.id === compareRightId);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Body Transformation</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Track body weight, BMI, tape measurements, and private side-by-side progress photos.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" variant="secondary" onClick={() => setMeasureModal(true)}>
            <Ruler className="h-4 w-4" /> Measurements
          </Button>
          <Button size="sm" variant="secondary" onClick={() => setPhotoModal(true)}>
            <Camera className="h-4 w-4" /> Upload Photo
          </Button>
          <Button
            size="sm"
            onClick={() => {
              setWeightForm({
                weight_kg: latestWeight ? String(latestWeight) : '',
                body_fat_pct: '',
                logged_date: formatLocalDate(),
                notes: '',
              });
              setWeightModal(true);
            }}
          >
            <Plus className="h-4 w-4" /> Log Weight
          </Button>
        </div>
      </div>

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-32" />
          <Skeleton className="h-64" />
        </div>
      ) : (
        <>
          {/* Summary Stats */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-[var(--text-muted)] flex items-center gap-1.5">
                  <Scale className="h-3.5 w-3.5 text-[var(--accent)]" /> Current Weight
                </p>
                <p className="text-2xl font-bold tabular-nums mt-1">
                  {formatWeight(latestWeight, unitSystem)}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  Start: {formatWeight(startWeight, unitSystem)}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5 space-y-2">
                <div className="flex justify-between text-xs">
                  <span className="text-[var(--text-muted)]">Goal Weight</span>
                  <span className="font-semibold tabular-nums">{goalProgressPct}%</span>
                </div>
                <p className="text-2xl font-bold tabular-nums">
                  {formatWeight(targetWeight, unitSystem)}
                </p>
                <Progress value={goalProgressPct} />
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-[var(--text-muted)]">BMI Estimate</p>
                <p className="text-2xl font-bold tabular-nums mt-1">{currentBmi ?? '--'}</p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">
                  {currentBmi ? getBMICategory(currentBmi) : 'Add height & weight'}
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-[var(--text-muted)]">Latest Body Fat (Est.)</p>
                <p className="text-2xl font-bold tabular-nums mt-1">
                  {weights.length > 0 && weights[weights.length - 1].body_fat_pct
                    ? `${weights[weights.length - 1].body_fat_pct}%`
                    : '--'}
                </p>
                <p className="text-xs text-[var(--text-secondary)] mt-0.5">Optional manual entry</p>
              </CardContent>
            </Card>
          </div>

          {/* Weight Trend Chart */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Weight Trend</CardTitle>
              <CardDescription>Logged entries over time</CardDescription>
            </CardHeader>
            <CardContent className="h-64">
              {weights.length === 0 ? (
                <div className="h-full flex items-center justify-center text-xs text-[var(--text-muted)]">
                  No weight entries logged yet.
                </div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart
                    data={weights.map((w) => ({
                      date: w.logged_date,
                      weight: Number(
                        (unitSystem === 'imperial' ? w.weight_kg * 2.20462 : w.weight_kg).toFixed(1)
                      ),
                    }))}
                  >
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
                    <Line type="monotone" dataKey="weight" stroke="#b8ff3c" strokeWidth={2.5} />
                  </LineChart>
                </ResponsiveContainer>
              )}
            </CardContent>
          </Card>

          {/* Measurement History */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base">Body Measurements History</CardTitle>
              <CardDescription>Chest, waist, hip, arm, and thigh circumferences (cm)</CardDescription>
            </CardHeader>
            <CardContent>
              {measurements.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No measurements logged yet.</p>
              ) : (
                <div className="space-y-2">
                  {measurements.map((m) => (
                    <div
                      key={m.id}
                      className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-[var(--bg-elevated)] px-3.5 py-2.5 text-xs border border-[var(--border-subtle)]"
                    >
                      <span className="font-semibold">{m.measured_date}</span>
                      <div className="flex flex-wrap gap-3 tabular-nums text-[var(--text-secondary)]">
                        {m.chest_cm && <span>Chest: {m.chest_cm} cm</span>}
                        {m.waist_cm && <span>Waist: {m.waist_cm} cm</span>}
                        {m.hip_cm && <span>Hip: {m.hip_cm} cm</span>}
                        {m.arm_cm && <span>Arm: {m.arm_cm} cm</span>}
                        {m.thigh_cm && <span>Thigh: {m.thigh_cm} cm</span>}
                      </div>
                      <button
                        type="button"
                        aria-label="Delete measurement"
                        onClick={async () => {
                          await fetch('/api/progress', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ action: 'delete_measurement', id: m.id }),
                          });
                          loadAll();
                        }}
                        className="p-1 text-red-400 hover:bg-red-500/15 rounded cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Private Progress Photo Comparison & Gallery */}
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <Columns2 className="h-4 w-4 text-[var(--accent)]" />
                Private Progress Photos &amp; Date Comparison
              </CardTitle>
              <CardDescription>
                Stored privately in Supabase Storage. Only accessible via your authenticated signed URLs.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {photos.length >= 2 && (
                <div className="space-y-3 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4">
                  <p className="text-xs font-semibold">Side-by-Side Comparison</p>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Select
                        value={compareLeftId}
                        onChange={(e) => setCompareLeftId(e.target.value)}
                      >
                        {photos.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.photo_date} ({p.pose}) {p.weight_kg ? `• ${p.weight_kg} kg` : ''}
                          </option>
                        ))}
                      </Select>
                      {leftPhoto?.signed_url && (
                        <div className="relative w-full h-64 rounded-xl overflow-hidden border border-[var(--border-subtle)]">
                          <Image
                            src={leftPhoto.signed_url}
                            alt={`Progress ${leftPhoto.photo_date}`}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                      )}
                    </div>
                    <div className="space-y-2">
                      <Select
                        value={compareRightId}
                        onChange={(e) => setCompareRightId(e.target.value)}
                      >
                        {photos.map((p) => (
                          <option key={p.id} value={p.id}>
                            {p.photo_date} ({p.pose}) {p.weight_kg ? `• ${p.weight_kg} kg` : ''}
                          </option>
                        ))}
                      </Select>
                      {rightPhoto?.signed_url && (
                        <div className="relative w-full h-64 rounded-xl overflow-hidden border border-[var(--border-subtle)]">
                          <Image
                            src={rightPhoto.signed_url}
                            alt={`Progress ${rightPhoto.photo_date}`}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              )}

              {photos.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">
                  No private progress photos uploaded yet.
                </p>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
                  {photos.map((p) => (
                    <div
                      key={p.id}
                      className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] overflow-hidden"
                    >
                      {p.signed_url ? (
                        <div className="relative w-full h-44">
                          <Image
                            src={p.signed_url}
                            alt={`Progress ${p.photo_date}`}
                            fill
                            unoptimized
                            className="object-cover"
                          />
                        </div>
                      ) : (
                        <div className="h-44 flex items-center justify-center text-xs text-[var(--text-muted)]">
                          Private image
                        </div>
                      )}
                      <div className="p-2.5 flex items-center justify-between text-[11px]">
                        <div>
                          <p className="font-semibold">{p.photo_date}</p>
                          <Badge variant="secondary" className="capitalize mt-0.5">
                            {p.pose}
                          </Badge>
                        </div>
                        <button
                          type="button"
                          aria-label="Delete photo"
                          onClick={async () => {
                            await fetch(`/api/progress/photos?id=${p.id}`, { method: 'DELETE' });
                            toast.success('Photo deleted.');
                            loadAll();
                          }}
                          className="p-1.5 text-red-400 hover:bg-red-500/15 rounded-lg cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}

      {/* Log Weight Modal */}
      <Modal open={weightModal} onClose={() => setWeightModal(false)} title="Log Body Weight">
        <form onSubmit={handleLogWeight} className="space-y-3.5">
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">Weight (kg)</label>
              <Input
                type="number"
                step="0.1"
                required
                value={weightForm.weight_kg}
                onChange={(e) => setWeightForm({ ...weightForm, weight_kg: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs text-[var(--text-secondary)]">Body Fat % (optional)</label>
              <Input
                type="number"
                step="0.1"
                value={weightForm.body_fat_pct}
                onChange={(e) => setWeightForm({ ...weightForm, body_fat_pct: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Date</label>
            <Input
              type="date"
              required
              value={weightForm.logged_date}
              onChange={(e) => setWeightForm({ ...weightForm, logged_date: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setWeightModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Weight</Button>
          </div>
        </form>
      </Modal>

      {/* Log Measurements Modal */}
      <Modal open={measureModal} onClose={() => setMeasureModal(false)} title="Log Measurements (cm)">
        <form onSubmit={handleLogMeasurement} className="space-y-3">
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Date</label>
            <Input
              type="date"
              required
              value={measureForm.measured_date}
              onChange={(e) => setMeasureForm({ ...measureForm, measured_date: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <Input
              type="number"
              step="0.1"
              placeholder="Chest (cm)"
              value={measureForm.chest_cm}
              onChange={(e) => setMeasureForm({ ...measureForm, chest_cm: e.target.value })}
            />
            <Input
              type="number"
              step="0.1"
              placeholder="Waist (cm)"
              value={measureForm.waist_cm}
              onChange={(e) => setMeasureForm({ ...measureForm, waist_cm: e.target.value })}
            />
            <Input
              type="number"
              step="0.1"
              placeholder="Hip (cm)"
              value={measureForm.hip_cm}
              onChange={(e) => setMeasureForm({ ...measureForm, hip_cm: e.target.value })}
            />
            <Input
              type="number"
              step="0.1"
              placeholder="Arm (cm)"
              value={measureForm.arm_cm}
              onChange={(e) => setMeasureForm({ ...measureForm, arm_cm: e.target.value })}
            />
            <Input
              type="number"
              step="0.1"
              placeholder="Thigh (cm)"
              value={measureForm.thigh_cm}
              onChange={(e) => setMeasureForm({ ...measureForm, thigh_cm: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setMeasureModal(false)}>
              Cancel
            </Button>
            <Button type="submit">Save Measurements</Button>
          </div>
        </form>
      </Modal>

      {/* Upload Photo Modal */}
      <Modal
        open={photoModal}
        onClose={() => setPhotoModal(false)}
        title="Upload Private Progress Photo"
        description="Images are encrypted in private storage (max 5 MB, JPEG/PNG/WEBP)."
      >
        <form onSubmit={handleUploadPhoto} className="space-y-3.5">
          <Input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            required
            onChange={(e) => setPhotoFile(e.target.files?.[0] ?? null)}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              type="date"
              required
              value={photoMeta.photo_date}
              onChange={(e) => setPhotoMeta({ ...photoMeta, photo_date: e.target.value })}
            />
            <Select
              value={photoMeta.pose}
              onChange={(e) => setPhotoMeta({ ...photoMeta, pose: e.target.value })}
            >
              <option value="front">Front Pose</option>
              <option value="side">Side Pose</option>
              <option value="back">Back Pose</option>
              <option value="other">Other</option>
            </Select>
          </div>
          <Input
            type="number"
            step="0.1"
            placeholder="Weight on this date (kg, optional)"
            value={photoMeta.weight_kg}
            onChange={(e) => setPhotoMeta({ ...photoMeta, weight_kg: e.target.value })}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setPhotoModal(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={uploading}>
              {uploading ? 'Uploading...' : 'Upload Privately'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
