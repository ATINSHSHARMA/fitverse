'use client';

import React, { useEffect, useState } from 'react';
import { Dumbbell, Plus, Search, Timer, Layers } from 'lucide-react';
import { toast } from 'sonner';
import type { Exercise, MuscleGroup } from '@/types/database';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/controls';
import { Modal } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/progress';
import { cn } from '@/lib/utils';

const MUSCLE_GROUPS: Array<{ value: 'all' | MuscleGroup; label: string }> = [
  { value: 'all', label: 'All Muscles' },
  { value: 'chest', label: 'Chest' },
  { value: 'back', label: 'Back' },
  { value: 'shoulders', label: 'Shoulders' },
  { value: 'biceps', label: 'Biceps' },
  { value: 'triceps', label: 'Triceps' },
  { value: 'legs', label: 'Legs' },
  { value: 'glutes', label: 'Glutes' },
  { value: 'core', label: 'Core' },
  { value: 'cardio', label: 'Cardio' },
  { value: 'full_body', label: 'Full Body' },
];

export default function ExercisesPage() {
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [muscle, setMuscle] = useState<'all' | MuscleGroup>('all');
  const [search, setSearch] = useState('');
  const [selectedExercise, setSelectedExercise] = useState<Exercise | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [creating, setCreating] = useState(false);

  const [newEx, setNewEx] = useState({
    name: '',
    muscle_group: 'chest' as MuscleGroup,
    secondary_muscles: '',
    equipment: 'Dumbbells',
    difficulty: 'beginner' as 'beginner' | 'intermediate' | 'advanced',
    instructions: '',
    default_sets: '3',
    default_reps: '10-12',
    default_rest_sec: '90',
  });

  const loadExercises = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/exercises');
      const data = await res.json();
      if (res.ok) setExercises(data.exercises ?? []);
    } catch {
      toast.error('Could not load exercise library.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExercises();
  }, []);

  const filtered = exercises.filter((ex) => {
    const matchesMuscle = muscle === 'all' || ex.muscle_group === muscle;
    const matchesSearch =
      !search.trim() ||
      ex.name.toLowerCase().includes(search.toLowerCase()) ||
      ex.equipment.toLowerCase().includes(search.toLowerCase());
    return matchesMuscle && matchesSearch;
  });

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      const res = await fetch('/api/exercises', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: newEx.name.trim(),
          muscle_group: newEx.muscle_group,
          secondary_muscles: newEx.secondary_muscles
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean),
          equipment: newEx.equipment.trim(),
          difficulty: newEx.difficulty,
          instructions: newEx.instructions
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
          default_sets: Number(newEx.default_sets),
          default_reps: newEx.default_reps.trim(),
          default_rest_sec: Number(newEx.default_rest_sec),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Failed to create exercise.');
        return;
      }
      toast.success(`Added "${data.exercise.name}" to your library.`);
      setExercises((prev) => [...prev, data.exercise]);
      setCreateOpen(false);
      setNewEx({
        name: '',
        muscle_group: 'chest',
        secondary_muscles: '',
        equipment: 'Dumbbells',
        difficulty: 'beginner',
        instructions: '',
        default_sets: '3',
        default_reps: '10-12',
        default_rest_sec: '90',
      });
    } catch {
      toast.error('Network error creating exercise.');
    } finally {
      setCreating(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Exercise Library</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Browse curated movements across 10 muscle groups or create your own custom exercises.
          </p>
        </div>
        <Button onClick={() => setCreateOpen(true)}>
          <Plus className="h-4 w-4" />
          Add Custom Exercise
        </Button>
      </div>

      {/* Filters */}
      <div className="space-y-3">
        <div className="relative max-w-md">
          <Search className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
          <Input
            placeholder="Search exercise or equipment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-10"
          />
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1">
          {MUSCLE_GROUPS.map((mg) => (
            <button
              key={mg.value}
              type="button"
              onClick={() => setMuscle(mg.value)}
              className={cn(
                'px-3 py-1.5 rounded-xl text-xs font-medium whitespace-nowrap border transition-colors cursor-pointer',
                muscle === mg.value
                  ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-strong)]'
              )}
            >
              {mg.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <Skeleton key={i} className="h-40" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <Dumbbell className="h-8 w-8 mx-auto text-[var(--text-muted)]" />
            <p className="font-medium">No matching exercises found</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Try clearing your filter or add a custom exercise.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filtered.map((ex) => (
            <Card
              key={ex.id}
              onClick={() => setSelectedExercise(ex)}
              className="cursor-pointer hover:border-[var(--accent)]/40 transition-colors"
            >
              <CardHeader className="pb-2">
                <div className="flex items-start justify-between gap-2">
                  <CardTitle className="text-base">{ex.name}</CardTitle>
                  {ex.is_custom && <Badge variant="info">Custom</Badge>}
                </div>
                <CardDescription className="capitalize">
                  {ex.muscle_group.replace('_', ' ')} • {ex.equipment}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex flex-wrap gap-1.5">
                  <Badge variant="secondary" className="capitalize">
                    {ex.difficulty}
                  </Badge>
                  <Badge variant="secondary" className="tabular-nums">
                    <Layers className="h-3 w-3" /> {ex.default_sets} × {ex.default_reps}
                  </Badge>
                  <Badge variant="secondary" className="tabular-nums">
                    <Timer className="h-3 w-3" /> {ex.default_rest_sec}s rest
                  </Badge>
                </div>
                {ex.secondary_muscles.length > 0 && (
                  <p className="text-xs text-[var(--text-muted)] capitalize">
                    Secondary: {ex.secondary_muscles.join(', ')}
                  </p>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Exercise Detail Modal */}
      <Modal
        open={Boolean(selectedExercise)}
        onClose={() => setSelectedExercise(null)}
        title={selectedExercise?.name ?? ''}
        description={
          selectedExercise
            ? `${selectedExercise.muscle_group.replace('_', ' ')} • ${selectedExercise.equipment} • ${selectedExercise.difficulty}`
            : ''
        }
      >
        {selectedExercise && (
          <div className="space-y-4">
            <div className="grid grid-cols-3 gap-2">
              <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">Sets</p>
                <p className="font-bold tabular-nums">{selectedExercise.default_sets}</p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">Reps</p>
                <p className="font-bold tabular-nums">{selectedExercise.default_reps}</p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-3 text-center">
                <p className="text-[11px] text-[var(--text-muted)]">Rest</p>
                <p className="font-bold tabular-nums">{selectedExercise.default_rest_sec}s</p>
              </div>
            </div>

            {selectedExercise.secondary_muscles.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Secondary Muscles
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedExercise.secondary_muscles.map((m) => (
                    <Badge key={m} variant="secondary" className="capitalize">
                      {m}
                    </Badge>
                  ))}
                </div>
              </div>
            )}

            <div>
              <p className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
                Execution Instructions
              </p>
              {selectedExercise.instructions.length === 0 ? (
                <p className="text-xs text-[var(--text-muted)]">No step-by-step cues added.</p>
              ) : (
                <ol className="space-y-2 text-sm text-[var(--text-primary)] list-decimal pl-4">
                  {selectedExercise.instructions.map((stepText, idx) => (
                    <li key={idx}>{stepText}</li>
                  ))}
                </ol>
              )}
            </div>

            {selectedExercise.common_mistakes && selectedExercise.common_mistakes.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-amber-400 mb-1.5">Common Mistakes to Avoid</p>
                <ul className="space-y-1 text-xs text-[var(--text-secondary)] list-disc pl-4">
                  {selectedExercise.common_mistakes.map((m, idx) => (
                    <li key={idx}>{m}</li>
                  ))}
                </ul>
              </div>
            )}

            {selectedExercise.substitutions && selectedExercise.substitutions.length > 0 && (
              <div>
                <p className="text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                  Recommended Substitutions
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {selectedExercise.substitutions.map((sub) => (
                    <Badge key={sub} variant="secondary">
                      {sub}
                    </Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Create Custom Exercise Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Add Custom Exercise"
        description="Save a custom movement to your private FITVERSE library."
      >
        <form onSubmit={handleCreate} className="space-y-3.5">
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Exercise Name</label>
            <Input
              required
              placeholder="e.g. Pec Deck Fly"
              value={newEx.name}
              onChange={(e) => setNewEx({ ...newEx, name: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Target Muscle</label>
              <Select
                value={newEx.muscle_group}
                onChange={(e) => setNewEx({ ...newEx, muscle_group: e.target.value as MuscleGroup })}
              >
                {MUSCLE_GROUPS.filter((m) => m.value !== 'all').map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </Select>
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Difficulty</label>
              <Select
                value={newEx.difficulty}
                onChange={(e) =>
                  setNewEx({
                    ...newEx,
                    difficulty: e.target.value as 'beginner' | 'intermediate' | 'advanced',
                  })
                }
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Equipment</label>
              <Input
                required
                value={newEx.equipment}
                onChange={(e) => setNewEx({ ...newEx, equipment: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">
                Secondary Muscles (comma separated)
              </label>
              <Input
                placeholder="shoulders, triceps"
                value={newEx.secondary_muscles}
                onChange={(e) => setNewEx({ ...newEx, secondary_muscles: e.target.value })}
              />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Sets</label>
              <Input
                type="number"
                min={1}
                max={20}
                value={newEx.default_sets}
                onChange={(e) => setNewEx({ ...newEx, default_sets: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Reps</label>
              <Input
                value={newEx.default_reps}
                onChange={(e) => setNewEx({ ...newEx, default_reps: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Rest (sec)</label>
              <Input
                type="number"
                min={15}
                max={600}
                value={newEx.default_rest_sec}
                onChange={(e) => setNewEx({ ...newEx, default_rest_sec: e.target.value })}
              />
            </div>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">
              Instructions (one cue per line)
            </label>
            <Textarea
              placeholder="Adjust seat height...&#10;Control the eccentric..."
              value={newEx.instructions}
              onChange={(e) => setNewEx({ ...newEx, instructions: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={creating}>
              {creating ? 'Saving...' : 'Save Exercise'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
