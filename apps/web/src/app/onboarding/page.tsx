'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ArrowRight, CheckCircle2, Dumbbell, Flame, Sparkles, Utensils } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/controls';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

const EQUIPMENT_OPTIONS = [
  'Barbell',
  'Dumbbells',
  'Cable Machine',
  'Pull-Up Bar',
  'Resistance Bands',
  'Kettlebell',
  'Treadmill / Bike',
  'Bodyweight Only',
];

const ALLERGY_OPTIONS = ['Dairy / Lactose', 'Peanuts', 'Tree Nuts', 'Soy', 'Gluten', 'Eggs', 'Shellfish'];

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    full_name: '',
    age: '25',
    gender: 'prefer_not_to_say',
    height_cm: '172',
    current_weight_kg: '72',
    target_weight_kg: '70',
    fitness_experience: 'beginner',
    primary_goal: 'muscle_gain',
    gym_availability: 'full_gym',
    workout_days_per_week: '4',
    workout_duration_min: '45',
    dietary_preference: 'vegetarian',
    food_allergies: [] as string[],
    equipment_availability: ['Dumbbells', 'Barbell', 'Cable Machine'] as string[],
    preferred_workout_location: 'gym',
  });

  const toggleArrayValue = (field: 'food_allergies' | 'equipment_availability', val: string) => {
    setForm((prev) => {
      const exists = prev[field].includes(val);
      return {
        ...prev,
        [field]: exists ? prev[field].filter((item) => item !== val) : [...prev[field], val],
      };
    });
  };

  const handleComplete = async () => {
    if (!form.full_name.trim()) {
      toast.error('Please enter your name.');
      setStep(1);
      return;
    }
    setSaving(true);
    try {
      const res = await fetch('/api/onboarding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          age: Number(form.age),
          height_cm: Number(form.height_cm),
          current_weight_kg: Number(form.current_weight_kg),
          target_weight_kg: Number(form.target_weight_kg),
          workout_days_per_week: Number(form.workout_days_per_week),
          workout_duration_min: Number(form.workout_duration_min),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not save onboarding profile.');
        return;
      }
      toast.success('Profile calibrated! Your starter workout & nutrition plan is ready.');
      router.push('/dashboard');
      router.refresh();
    } catch {
      toast.error('Network error while completing onboarding.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] py-8 px-4 flex flex-col items-center justify-center">
      <div className="w-full max-w-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <h1 className="font-bold text-lg">FITVERSE Setup</h1>
              <p className="text-xs text-[var(--text-secondary)]">Step {step} of 3</p>
            </div>
          </div>
          <span className="text-xs font-medium text-[var(--accent)] tabular-nums">
            {Math.round((step / 3) * 100)}%
          </span>
        </div>

        <Progress value={(step / 3) * 100} />

        <Card>
          {step === 1 && (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-[var(--accent)]" />
                  Personal Body Profile
                </CardTitle>
                <CardDescription>
                  Used to compute metric targets, BMI, and realistic calorie baselines.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Full Name</label>
                    <Input
                      placeholder="e.g. Rohan Verma"
                      value={form.full_name}
                      onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Age (years)</label>
                    <Input
                      type="number"
                      min={13}
                      max={100}
                      value={form.age}
                      onChange={(e) => setForm({ ...form, age: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Gender (optional)</label>
                    <Select
                      value={form.gender}
                      onChange={(e) => setForm({ ...form, gender: e.target.value })}
                    >
                      <option value="prefer_not_to_say">Prefer not to say</option>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="non_binary">Non-binary</option>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Height (cm)</label>
                    <Input
                      type="number"
                      min={80}
                      max={260}
                      value={form.height_cm}
                      onChange={(e) => setForm({ ...form, height_cm: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Current Weight (kg)</label>
                    <Input
                      type="number"
                      step="0.1"
                      min={25}
                      max={350}
                      value={form.current_weight_kg}
                      onChange={(e) => setForm({ ...form, current_weight_kg: e.target.value })}
                    />
                  </div>
                  <div className="space-y-1.5 sm:col-span-2">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Target Weight (kg)</label>
                    <Input
                      type="number"
                      step="0.1"
                      min={25}
                      max={350}
                      value={form.target_weight_kg}
                      onChange={(e) => setForm({ ...form, target_weight_kg: e.target.value })}
                    />
                  </div>
                </div>
              </CardContent>
            </>
          )}

          {step === 2 && (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Dumbbell className="h-4 w-4 text-[var(--accent)]" />
                  Training & Equipment
                </CardTitle>
                <CardDescription>
                  Tailors your recommended workout split, session duration, and exercise choices.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Primary Fitness Goal</label>
                    <Select
                      value={form.primary_goal}
                      onChange={(e) => setForm({ ...form, primary_goal: e.target.value })}
                    >
                      <option value="muscle_gain">Muscle Gain</option>
                      <option value="fat_loss">Fat Loss</option>
                      <option value="weight_maintenance">Weight Maintenance</option>
                      <option value="strength_improvement">Strength Improvement</option>
                      <option value="general_fitness">General Fitness</option>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Experience Level</label>
                    <Select
                      value={form.fitness_experience}
                      onChange={(e) => setForm({ ...form, fitness_experience: e.target.value })}
                    >
                      <option value="beginner">Beginner (0–6 months)</option>
                      <option value="intermediate">Intermediate (6–24 months)</option>
                      <option value="advanced">Advanced (2+ years)</option>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Gym Availability</label>
                    <Select
                      value={form.gym_availability}
                      onChange={(e) => setForm({ ...form, gym_availability: e.target.value })}
                    >
                      <option value="full_gym">Full Commercial Gym</option>
                      <option value="home_basic">Home Gym (Dumbbells / Bench)</option>
                      <option value="bodyweight_only">Bodyweight Only</option>
                      <option value="hybrid">Hybrid (Gym + Home)</option>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Preferred Location</label>
                    <Select
                      value={form.preferred_workout_location}
                      onChange={(e) => setForm({ ...form, preferred_workout_location: e.target.value })}
                    >
                      <option value="gym">Gym</option>
                      <option value="home">Home</option>
                      <option value="outdoor">Outdoor / Park</option>
                      <option value="hybrid">Hybrid</option>
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Workout Days / Week</label>
                    <Select
                      value={form.workout_days_per_week}
                      onChange={(e) => setForm({ ...form, workout_days_per_week: e.target.value })}
                    >
                      {[2, 3, 4, 5, 6, 7].map((d) => (
                        <option key={d} value={d}>
                          {d} days / week
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-[var(--text-secondary)]">Session Duration</label>
                    <Select
                      value={form.workout_duration_min}
                      onChange={(e) => setForm({ ...form, workout_duration_min: e.target.value })}
                    >
                      <option value="30">30 minutes</option>
                      <option value="45">45 minutes</option>
                      <option value="60">60 minutes</option>
                      <option value="75">75 minutes</option>
                      <option value="90">90 minutes</option>
                    </Select>
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Equipment Available</label>
                  <div className="flex flex-wrap gap-2">
                    {EQUIPMENT_OPTIONS.map((eq) => {
                      const active = form.equipment_availability.includes(eq);
                      return (
                        <button
                          key={eq}
                          type="button"
                          onClick={() => toggleArrayValue('equipment_availability', eq)}
                          className={cn(
                            'px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer',
                            active
                              ? 'bg-[var(--accent-soft)] border-[var(--accent)] text-[var(--accent)]'
                              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                          )}
                        >
                          {eq}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </CardContent>
            </>
          )}

          {step === 3 && (
            <>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Utensils className="h-4 w-4 text-[var(--accent)]" />
                  Diet & Food Preferences
                </CardTitle>
                <CardDescription>
                  Personalizes Indian & global meal recommendations and AI coach nutrition advice.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">Dietary Preference</label>
                  <Select
                    value={form.dietary_preference}
                    onChange={(e) => setForm({ ...form, dietary_preference: e.target.value })}
                  >
                    <option value="vegetarian">Vegetarian (Indian Veg / Dairy)</option>
                    <option value="eggetarian">Eggetarian (Veg + Eggs)</option>
                    <option value="non_vegetarian">Non-Vegetarian</option>
                    <option value="vegan">Vegan</option>
                    <option value="jain">Jain Vegetarian</option>
                  </Select>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-medium text-[var(--text-secondary)]">
                    Food Allergies or Intolerances (select any)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {ALLERGY_OPTIONS.map((allergy) => {
                      const active = form.food_allergies.includes(allergy);
                      return (
                        <button
                          key={allergy}
                          type="button"
                          onClick={() => toggleArrayValue('food_allergies', allergy)}
                          className={cn(
                            'px-3 py-1.5 rounded-xl text-xs font-medium border transition-colors cursor-pointer',
                            active
                              ? 'bg-red-500/15 border-red-500/40 text-red-400'
                              : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)] text-[var(--text-secondary)]'
                          )}
                        >
                          {allergy}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 text-xs text-[var(--text-secondary)] space-y-1">
                  <p className="font-semibold text-[var(--text-primary)]">What happens next?</p>
                  <p>
                    FITVERSE will compute your initial daily calorie, protein, carb, fat, and hydration targets,
                    log your baseline weight, and activate a starter workout split matched to your schedule.
                  </p>
                </div>
              </CardContent>
            </>
          )}

          <div className="flex items-center justify-between p-5 pt-2 border-t border-[var(--border-subtle)]">
            {step > 1 ? (
              <Button type="button" variant="ghost" onClick={() => setStep(step - 1)}>
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <Button type="button" onClick={() => setStep(step + 1)}>
                Continue
                <ArrowRight className="h-4 w-4" />
              </Button>
            ) : (
              <Button type="button" onClick={handleComplete} disabled={saving}>
                <CheckCircle2 className="h-4 w-4" />
                {saving ? 'Calibrating...' : 'Finish & Launch Dashboard'}
              </Button>
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
