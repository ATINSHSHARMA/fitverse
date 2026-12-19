'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Download, Save, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useAppTheme } from '@/components/providers/theme-provider';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, Switch } from '@/components/ui/controls';
import { Modal } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/progress';

export default function SettingsPage() {
  const router = useRouter();
  const { setTheme, setUnitSystem } = useAppTheme();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');

  const [profile, setProfile] = useState({
    full_name: '',
    age: '25',
    height_cm: '172',
    target_weight_kg: '70',
    primary_goal: 'muscle_gain',
    dietary_preference: 'vegetarian',
    workout_days_per_week: '4',
    workout_duration_min: '45',
  });

  const [prefs, setPrefs] = useState({
    theme: 'dark' as 'dark' | 'light',
    unit_system: 'metric' as 'metric' | 'imperial',
    currency: 'INR' as 'INR' | 'USD',
    water_goal_ml: '3000',
    sleep_goal_hours: '8',
    step_goal: '8000',
    calorie_goal: '2200',
    protein_goal_g: '140',
    carbs_goal_g: '240',
    fat_goal_g: '65',
    fibre_goal_g: '30',
    notify_workout_reminders: true,
    notify_hydration: true,
    notify_achievements: true,
    privacy_hide_photos: true,
  });

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const res = await fetch('/api/settings');
        const data = await res.json();
        if (res.ok && data.profile) {
          setProfile({
            full_name: data.profile.full_name ?? '',
            age: String(data.profile.age ?? 25),
            height_cm: String(data.profile.height_cm ?? 172),
            target_weight_kg: String(data.profile.target_weight_kg ?? 70),
            primary_goal: data.profile.primary_goal ?? 'muscle_gain',
            dietary_preference: data.profile.dietary_preference ?? 'vegetarian',
            workout_days_per_week: String(data.profile.workout_days_per_week ?? 4),
            workout_duration_min: String(data.profile.workout_duration_min ?? 45),
          });
        }
        if (res.ok && data.preferences) {
          const p = data.preferences;
          setPrefs({
            theme: p.theme ?? 'dark',
            unit_system: p.unit_system ?? 'metric',
            currency: p.currency ?? 'INR',
            water_goal_ml: String(p.water_goal_ml ?? 3000),
            sleep_goal_hours: String(p.sleep_goal_hours ?? 8),
            step_goal: String(p.step_goal ?? 8000),
            calorie_goal: String(p.calorie_goal ?? 2200),
            protein_goal_g: String(p.protein_goal_g ?? 140),
            carbs_goal_g: String(p.carbs_goal_g ?? 240),
            fat_goal_g: String(p.fat_goal_g ?? 65),
            fibre_goal_g: String(p.fibre_goal_g ?? 30),
            notify_workout_reminders: Boolean(p.notify_workout_reminders),
            notify_hydration: Boolean(p.notify_hydration),
            notify_achievements: Boolean(p.notify_achievements),
            privacy_hide_photos: Boolean(p.privacy_hide_photos),
          });
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch('/api/settings', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: {
            full_name: profile.full_name,
            age: Number(profile.age),
            height_cm: Number(profile.height_cm),
            target_weight_kg: Number(profile.target_weight_kg),
            primary_goal: profile.primary_goal,
            dietary_preference: profile.dietary_preference,
            workout_days_per_week: Number(profile.workout_days_per_week),
            workout_duration_min: Number(profile.workout_duration_min),
          },
          preferences: {
            theme: prefs.theme,
            unit_system: prefs.unit_system,
            currency: prefs.currency,
            water_goal_ml: Number(prefs.water_goal_ml),
            sleep_goal_hours: Number(prefs.sleep_goal_hours),
            step_goal: Number(prefs.step_goal),
            calorie_goal: Number(prefs.calorie_goal),
            protein_goal_g: Number(prefs.protein_goal_g),
            carbs_goal_g: Number(prefs.carbs_goal_g),
            fat_goal_g: Number(prefs.fat_goal_g),
            fibre_goal_g: Number(prefs.fibre_goal_g),
            notify_workout_reminders: prefs.notify_workout_reminders,
            notify_hydration: prefs.notify_hydration,
            notify_achievements: prefs.notify_achievements,
            privacy_hide_photos: prefs.privacy_hide_photos,
          },
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to save settings.');
        return;
      }
      setTheme(prefs.theme);
      setUnitSystem(prefs.unit_system);
      toast.success('Settings & fitness goals saved.');
      router.refresh();
    } catch {
      toast.error('Network error saving settings.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteAccount = async () => {
    if (deleteConfirmText !== 'DELETE') return;
    const res = await fetch('/api/settings', { method: 'DELETE' });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || 'Unable to delete account.');
      return;
    }
    toast.success('Account deleted.');
    router.push('/');
  };

  if (loading) {
    return (
      <div className="space-y-4 max-w-3xl">
        <Skeleton className="h-40" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-3xl">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Settings &amp; Personalization</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Customize theme, units, nutrition targets, privacy, and export your data.
          </p>
        </div>
        <Button type="submit" disabled={saving}>
          <Save className="h-4 w-4" />
          {saving ? 'Saving...' : 'Save All Changes'}
        </Button>
      </div>

      {/* Appearance & Units */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Appearance, Units &amp; Region</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Theme</label>
            <Select
              value={prefs.theme}
              onChange={(e) => {
                const next = e.target.value as 'dark' | 'light';
                setPrefs({ ...prefs, theme: next });
                setTheme(next);
              }}
            >
              <option value="dark">Dark (Charcoal + Lime)</option>
              <option value="light">Light (Clean Daylight)</option>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Units</label>
            <Select
              value={prefs.unit_system}
              onChange={(e) => {
                const next = e.target.value as 'metric' | 'imperial';
                setPrefs({ ...prefs, unit_system: next });
                setUnitSystem(next);
              }}
            >
              <option value="metric">Metric (kg, cm, km)</option>
              <option value="imperial">Imperial (lb, ft/in, mi)</option>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Currency</label>
            <Select
              value={prefs.currency}
              onChange={(e) => setPrefs({ ...prefs, currency: e.target.value as 'INR' | 'USD' })}
            >
              <option value="INR">INR (₹)</option>
              <option value="USD">USD ($)</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Profile Editing */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Profile &amp; Training Preferences</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Full Name</label>
            <Input
              required
              value={profile.full_name}
              onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Age</label>
            <Input
              type="number"
              value={profile.age}
              onChange={(e) => setProfile({ ...profile, age: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Height (cm)</label>
            <Input
              type="number"
              value={profile.height_cm}
              onChange={(e) => setProfile({ ...profile, height_cm: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Target Weight (kg)</label>
            <Input
              type="number"
              step="0.1"
              value={profile.target_weight_kg}
              onChange={(e) => setProfile({ ...profile, target_weight_kg: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Primary Goal</label>
            <Select
              value={profile.primary_goal}
              onChange={(e) => setProfile({ ...profile, primary_goal: e.target.value })}
            >
              <option value="muscle_gain">Muscle Gain</option>
              <option value="fat_loss">Fat Loss</option>
              <option value="weight_maintenance">Weight Maintenance</option>
              <option value="strength_improvement">Strength Improvement</option>
              <option value="general_fitness">General Fitness</option>
            </Select>
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Dietary Preference</label>
            <Select
              value={profile.dietary_preference}
              onChange={(e) => setProfile({ ...profile, dietary_preference: e.target.value })}
            >
              <option value="vegetarian">Vegetarian</option>
              <option value="eggetarian">Eggetarian</option>
              <option value="non_vegetarian">Non-Vegetarian</option>
              <option value="vegan">Vegan</option>
              <option value="jain">Jain Vegetarian</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {/* Fitness & Macro Goals */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Daily Nutrition &amp; Habit Targets</CardTitle>
        </CardHeader>
        <CardContent className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Calories (kcal)</label>
            <Input
              type="number"
              value={prefs.calorie_goal}
              onChange={(e) => setPrefs({ ...prefs, calorie_goal: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Protein (g)</label>
            <Input
              type="number"
              value={prefs.protein_goal_g}
              onChange={(e) => setPrefs({ ...prefs, protein_goal_g: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Carbs (g)</label>
            <Input
              type="number"
              value={prefs.carbs_goal_g}
              onChange={(e) => setPrefs({ ...prefs, carbs_goal_g: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Fat (g)</label>
            <Input
              type="number"
              value={prefs.fat_goal_g}
              onChange={(e) => setPrefs({ ...prefs, fat_goal_g: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Water (ml)</label>
            <Input
              type="number"
              value={prefs.water_goal_ml}
              onChange={(e) => setPrefs({ ...prefs, water_goal_ml: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Sleep (hrs)</label>
            <Input
              type="number"
              step="0.5"
              value={prefs.sleep_goal_hours}
              onChange={(e) => setPrefs({ ...prefs, sleep_goal_hours: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Daily Steps</label>
            <Input
              type="number"
              value={prefs.step_goal}
              onChange={(e) => setPrefs({ ...prefs, step_goal: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs text-[var(--text-secondary)]">Fibre (g)</label>
            <Input
              type="number"
              value={prefs.fibre_goal_g}
              onChange={(e) => setPrefs({ ...prefs, fibre_goal_g: e.target.value })}
            />
          </div>
        </CardContent>
      </Card>

      {/* Notifications & Privacy */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Notifications &amp; Privacy</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Workout Reminders</p>
              <p className="text-xs text-[var(--text-muted)]">In-app scheduled split prompts</p>
            </div>
            <Switch
              checked={prefs.notify_workout_reminders}
              onCheckedChange={(v) => setPrefs({ ...prefs, notify_workout_reminders: v })}
              aria-label="Workout reminders"
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Hydration Nudges</p>
              <p className="text-xs text-[var(--text-muted)]">Daily water goal check-ins</p>
            </div>
            <Switch
              checked={prefs.notify_hydration}
              onCheckedChange={(v) => setPrefs({ ...prefs, notify_hydration: v })}
              aria-label="Hydration nudges"
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Achievement &amp; PR Alerts</p>
              <p className="text-xs text-[var(--text-muted)]">Notify on badges &amp; personal records</p>
            </div>
            <Switch
              checked={prefs.notify_achievements}
              onCheckedChange={(v) => setPrefs({ ...prefs, notify_achievements: v })}
              aria-label="Achievement alerts"
            />
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium">Private Progress Photo Lock</p>
              <p className="text-xs text-[var(--text-muted)]">Keep photos private under signed URLs</p>
            </div>
            <Switch
              checked={prefs.privacy_hide_photos}
              onCheckedChange={(v) => setPrefs({ ...prefs, privacy_hide_photos: v })}
              aria-label="Private progress photo lock"
            />
          </div>
        </CardContent>
      </Card>

      {/* Data Export & Account Deletion */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Data Ownership &amp; Account</CardTitle>
          <CardDescription>Export your entire FITVERSE dataset or permanently delete your account.</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <a href="/api/settings/export">
            <Button type="button" variant="secondary">
              <Download className="h-4 w-4" /> Export All Data (JSON)
            </Button>
          </a>
          <Button type="button" variant="destructive" onClick={() => setDeleteOpen(true)}>
            <Trash2 className="h-4 w-4" /> Delete Account
          </Button>
        </CardContent>
      </Card>

      <Modal
        open={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        title="Permanently Delete Account?"
        description="This erases your profile, workouts, nutrition logs, and progress photos permanently."
      >
        <div className="space-y-4">
          <p className="text-xs text-[var(--text-secondary)]">
            Type <strong>DELETE</strong> below to confirm permanent account deletion.
          </p>
          <Input
            placeholder="Type DELETE"
            value={deleteConfirmText}
            onChange={(e) => setDeleteConfirmText(e.target.value)}
          />
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setDeleteOpen(false)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              disabled={deleteConfirmText !== 'DELETE'}
              onClick={handleDeleteAccount}
            >
              Confirm Deletion
            </Button>
          </div>
        </div>
      </Modal>
    </form>
  );
}
