'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Copy,
  Dumbbell,
  Edit3,
  History,
  Play,
  Plus,
  Trash2,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Exercise, WorkoutDay, WorkoutPlan, WorkoutSession } from '@/types/database';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input, Textarea } from '@/components/ui/input';
import { Select } from '@/components/ui/controls';
import { Modal } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/progress';

export default function WorkoutHubPage() {
  const router = useRouter();
  const [plans, setPlans] = useState<WorkoutPlan[]>([]);
  const [exercises, setExercises] = useState<Exercise[]>([]);
  const [activeSession, setActiveSession] = useState<WorkoutSession | null>(null);
  const [loading, setLoading] = useState(true);

  const [createOpen, setCreateOpen] = useState(false);
  const [newPlan, setNewPlan] = useState({
    name: '',
    description: '',
    days_per_week: '4',
    difficulty: 'intermediate',
    day_name: 'Day 1',
    focus_area: 'Upper Body',
  });

  const [addDayPlanId, setAddDayPlanId] = useState<string | null>(null);
  const [newDay, setNewDay] = useState({ name: '', focus_area: '' });

  const [addExDay, setAddExDay] = useState<WorkoutDay | null>(null);
  const [selectedExId, setSelectedExId] = useState('');
  const [targetSets, setTargetSets] = useState('3');
  const [targetReps, setTargetReps] = useState('8-12');
  const [restSec, setRestSec] = useState('90');

  const [editPlan, setEditPlan] = useState<WorkoutPlan | null>(null);

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [plansRes, exRes, sessRes] = await Promise.all([
        fetch('/api/workouts/plans'),
        fetch('/api/exercises'),
        fetch('/api/workouts/sessions'),
      ]);
      const [plansData, exData, sessData] = await Promise.all([
        plansRes.json(),
        exRes.json(),
        sessRes.json(),
      ]);
      setPlans(plansData.plans ?? []);
      const exList = exData.exercises ?? [];
      setExercises(exList);
      setSelectedExId((prev) => prev || (exList.length > 0 ? exList[0].id : ''));
      const ongoing = (sessData.sessions ?? []).find(
        (s: WorkoutSession) => s.status === 'in_progress' || s.status === 'paused'
      );
      setActiveSession(ongoing ?? null);
    } catch {
      toast.error('Failed to load workout data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchAll();
  }, [fetchAll]);

  const myPlans = plans.filter((p) => !p.is_template && p.user_id !== null);
  const templates = plans.filter((p) => p.is_template || p.user_id === null);

  const startSession = async (dayId: string | null, name: string) => {
    try {
      const res = await fetch('/api/workouts/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ workout_day_id: dayId, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not start workout.');
        return;
      }
      router.push(`/workout/session/${data.session.id}`);
    } catch {
      toast.error('Error starting workout.');
    }
  };

  const planAction = async (payload: Record<string, unknown>, successMsg?: string) => {
    const res = await fetch('/api/workouts/plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) {
      toast.error(data.error || 'Action failed.');
      return false;
    }
    if (successMsg) toast.success(successMsg);
    await fetchAll();
    return true;
  };

  const handleReorder = async (day: WorkoutDay, index: number, direction: -1 | 1) => {
    const list = [...(day.workout_exercises ?? [])];
    const targetIdx = index + direction;
    if (targetIdx < 0 || targetIdx >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(targetIdx, 0, moved);
    await planAction({
      action: 'reorder_day_exercises',
      workout_day_id: day.id,
      ordered_ids: list.map((item) => item.id),
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Workouts &amp; Splits</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Manage custom plans, predefined splits, and launch distraction-free training sessions.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link href="/workout/history">
            <Button variant="secondary" size="sm">
              <History className="h-4 w-4" />
              History
            </Button>
          </Link>
          <Button variant="secondary" size="sm" onClick={() => startSession(null, 'Freestyle Workout')}>
            <Play className="h-4 w-4" />
            Quick Freestyle
          </Button>
          <Button size="sm" onClick={() => setCreateOpen(true)}>
            <Plus className="h-4 w-4" />
            New Custom Plan
          </Button>
        </div>
      </div>

      {/* Active Session Banner */}
      {activeSession && (
        <Card className="border-[var(--accent)]/40 bg-[var(--accent-soft)]">
          <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
                {activeSession.status === 'paused' ? 'Paused Workout' : 'Workout In Progress'}
              </p>
              <p className="font-bold text-base">{activeSession.name}</p>
            </div>
            <Link href={`/workout/session/${activeSession.id}`}>
              <Button size="sm">
                Resume Session
                <Play className="h-3.5 w-3.5" />
              </Button>
            </Link>
          </CardContent>
        </Card>
      )}

      {loading ? (
        <div className="space-y-4">
          <Skeleton className="h-48" />
          <Skeleton className="h-48" />
        </div>
      ) : (
        <>
          {/* My Custom & Active Plans */}
          <section className="space-y-4">
            <h2 className="text-lg font-semibold">My Workout Plans</h2>
            {myPlans.length === 0 ? (
              <Card>
                <CardContent className="py-10 text-center space-y-3">
                  <Dumbbell className="h-8 w-8 mx-auto text-[var(--text-muted)]" />
                  <p className="text-sm font-medium">No personal workout plans yet</p>
                  <p className="text-xs text-[var(--text-secondary)]">
                    Clone a predefined split below or create a custom plan from scratch.
                  </p>
                </CardContent>
              </Card>
            ) : (
              myPlans.map((plan) => (
                <Card key={plan.id} className={plan.is_active ? 'border-[var(--accent)]/40' : ''}>
                  <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <CardTitle>{plan.name}</CardTitle>
                          {plan.is_active && (
                            <Badge variant="default">
                              <CheckCircle2 className="h-3 w-3" /> Active Plan
                            </Badge>
                          )}
                          <Badge variant="secondary" className="capitalize">
                            {plan.difficulty}
                          </Badge>
                        </div>
                        <CardDescription className="mt-1">{plan.description}</CardDescription>
                      </div>

                      <div className="flex flex-wrap items-center gap-1.5">
                        {!plan.is_active && (
                          <Button
                            size="sm"
                            variant="secondary"
                            onClick={() =>
                              planAction({ action: 'activate_plan', plan_id: plan.id }, 'Plan activated.')
                            }
                          >
                            Set Active
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setAddDayPlanId(plan.id);
                            setNewDay({ name: '', focus_area: '' });
                          }}
                        >
                          <Plus className="h-3.5 w-3.5" /> Add Day
                        </Button>
                        <Button size="sm" variant="ghost" onClick={() => setEditPlan(plan)} aria-label="Edit plan">
                          <Edit3 className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Duplicate plan"
                          onClick={() =>
                            planAction(
                              { action: 'clone_plan', plan_id: plan.id, activate: false },
                              'Plan duplicated.'
                            )
                          }
                        >
                          <Copy className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          aria-label="Delete plan"
                          onClick={() =>
                            planAction({ action: 'delete_plan', plan_id: plan.id }, 'Plan deleted.')
                          }
                        >
                          <Trash2 className="h-3.5 w-3.5 text-red-400" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {(plan.workout_days ?? []).map((day) => (
                      <div
                        key={day.id}
                        className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-elevated)] p-4 space-y-3"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <h3 className="font-semibold text-sm">{day.name}</h3>
                            <p className="text-xs text-[var(--text-muted)]">{day.focus_area}</p>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Button
                              size="sm"
                              variant="secondary"
                              onClick={() => setAddExDay(day)}
                            >
                              <Plus className="h-3.5 w-3.5" /> Exercise
                            </Button>
                            <Button
                              size="sm"
                              onClick={() => startSession(day.id, `${plan.name} — ${day.name}`)}
                            >
                              <Play className="h-3.5 w-3.5" /> Start
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-1.5">
                          {(day.workout_exercises ?? []).length === 0 ? (
                            <p className="text-xs text-[var(--text-muted)] py-2">
                              No exercises added yet.
                            </p>
                          ) : (
                            (day.workout_exercises ?? []).map((wex, idx) => (
                              <div
                                key={wex.id}
                                className="flex items-center justify-between gap-2 rounded-lg bg-[var(--bg-surface)] px-3 py-2 text-xs border border-[var(--border-subtle)]"
                              >
                                <div className="min-w-0">
                                  <p className="font-medium truncate">
                                    {wex.exercise?.name ?? 'Exercise'}
                                  </p>
                                  <p className="text-[11px] text-[var(--text-muted)] tabular-nums">
                                    {wex.target_sets} sets × {wex.target_reps} • {wex.rest_sec}s rest
                                  </p>
                                </div>
                                <div className="flex items-center gap-1 shrink-0">
                                  <button
                                    type="button"
                                    aria-label="Move exercise up"
                                    disabled={idx === 0}
                                    onClick={() => handleReorder(day, idx, -1)}
                                    className="p-1 rounded hover:bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowUp className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Move exercise down"
                                    disabled={idx === (day.workout_exercises?.length ?? 1) - 1}
                                    onClick={() => handleReorder(day, idx, 1)}
                                    className="p-1 rounded hover:bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
                                  >
                                    <ArrowDown className="h-3.5 w-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    aria-label="Remove exercise"
                                    onClick={() =>
                                      planAction({
                                        action: 'remove_exercise_from_day',
                                        workout_exercise_id: wex.id,
                                      })
                                    }
                                    className="p-1 rounded hover:bg-red-500/15 text-red-400 cursor-pointer"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                </div>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    ))}
                  </CardContent>
                </Card>
              ))
            )}
          </section>

          {/* Predefined Curated Splits */}
          <section className="space-y-4">
            <div>
              <h2 className="text-lg font-semibold">Predefined Training Splits</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Clone any proven split into your plans and customize exercises, sets, and rest times.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {templates.map((tpl) => (
                <Card key={tpl.id} className="flex flex-col justify-between">
                  <CardHeader>
                    <div className="flex items-center justify-between gap-2">
                      <CardTitle className="text-base">{tpl.name}</CardTitle>
                      <Badge variant="secondary">{tpl.days_per_week}d/wk</Badge>
                    </div>
                    <CardDescription>{tpl.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex flex-wrap gap-1.5">
                      {(tpl.workout_days ?? []).map((d) => (
                        <Badge key={d.id} variant="secondary">
                          {d.name}
                        </Badge>
                      ))}
                    </div>
                    <Button
                      size="sm"
                      variant="secondary"
                      className="w-full"
                      onClick={() =>
                        planAction(
                          { action: 'clone_plan', plan_id: tpl.id, activate: true },
                          `Added & activated "${tpl.name}".`
                        )
                      }
                    >
                      <Copy className="h-3.5 w-3.5" />
                      Clone &amp; Activate Split
                    </Button>
                  </CardContent>
                </Card>
              ))}
            </div>
          </section>
        </>
      )}

      {/* Create Custom Plan Modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create Custom Workout Plan"
        description="Build your own split and add days & exercises."
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const ok = await planAction(
              {
                action: 'create_plan',
                name: newPlan.name,
                description: newPlan.description,
                days_per_week: Number(newPlan.days_per_week),
                difficulty: newPlan.difficulty,
                day_name: newPlan.day_name,
                focus_area: newPlan.focus_area,
              },
              'Custom plan created!'
            );
            if (ok) {
              setCreateOpen(false);
              setNewPlan({
                name: '',
                description: '',
                days_per_week: '4',
                difficulty: 'intermediate',
                day_name: 'Day 1',
                focus_area: 'Upper Body',
              });
            }
          }}
          className="space-y-3.5"
        >
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Plan Name</label>
            <Input
              required
              placeholder="e.g. Hypertrophy 4-Day"
              value={newPlan.name}
              onChange={(e) => setNewPlan({ ...newPlan, name: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Description</label>
            <Textarea
              placeholder="Goal & weekly focus..."
              value={newPlan.description}
              onChange={(e) => setNewPlan({ ...newPlan, description: e.target.value })}
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Days / Week</label>
              <Input
                type="number"
                min={1}
                max={7}
                value={newPlan.days_per_week}
                onChange={(e) => setNewPlan({ ...newPlan, days_per_week: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Difficulty</label>
              <Select
                value={newPlan.difficulty}
                onChange={(e) => setNewPlan({ ...newPlan, difficulty: e.target.value })}
              >
                <option value="beginner">Beginner</option>
                <option value="intermediate">Intermediate</option>
                <option value="advanced">Advanced</option>
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">First Day Name</label>
              <Input
                required
                value={newPlan.day_name}
                onChange={(e) => setNewPlan({ ...newPlan, day_name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Focus Area</label>
              <Input
                value={newPlan.focus_area}
                onChange={(e) => setNewPlan({ ...newPlan, focus_area: e.target.value })}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Plan</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Plan Modal */}
      <Modal
        open={Boolean(editPlan)}
        onClose={() => setEditPlan(null)}
        title="Edit Workout Plan"
      >
        {editPlan && (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              const ok = await planAction(
                {
                  action: 'update_plan',
                  plan_id: editPlan.id,
                  name: editPlan.name,
                  description: editPlan.description,
                },
                'Plan updated.'
              );
              if (ok) setEditPlan(null);
            }}
            className="space-y-3.5"
          >
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Plan Name</label>
              <Input
                required
                value={editPlan.name}
                onChange={(e) => setEditPlan({ ...editPlan, name: e.target.value })}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Description</label>
              <Textarea
                value={editPlan.description}
                onChange={(e) => setEditPlan({ ...editPlan, description: e.target.value })}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="ghost" onClick={() => setEditPlan(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Add Day Modal */}
      <Modal
        open={Boolean(addDayPlanId)}
        onClose={() => setAddDayPlanId(null)}
        title="Add Training Day"
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!addDayPlanId) return;
            const ok = await planAction(
              {
                action: 'add_day',
                plan_id: addDayPlanId,
                name: newDay.name,
                focus_area: newDay.focus_area,
              },
              'Day added.'
            );
            if (ok) setAddDayPlanId(null);
          }}
          className="space-y-3.5"
        >
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Day Name</label>
            <Input
              required
              placeholder="e.g. Pull Day"
              value={newDay.name}
              onChange={(e) => setNewDay({ ...newDay, name: e.target.value })}
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Focus Area</label>
            <Input
              placeholder="e.g. Back & Biceps"
              value={newDay.focus_area}
              onChange={(e) => setNewDay({ ...newDay, focus_area: e.target.value })}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setAddDayPlanId(null)}>
              Cancel
            </Button>
            <Button type="submit">Add Day</Button>
          </div>
        </form>
      </Modal>

      {/* Add Exercise to Day Modal */}
      <Modal
        open={Boolean(addExDay)}
        onClose={() => setAddExDay(null)}
        title={`Add Exercise to ${addExDay?.name ?? ''}`}
      >
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (!addExDay || !selectedExId) return;
            const ok = await planAction(
              {
                action: 'add_exercise_to_day',
                workout_day_id: addExDay.id,
                exercise_id: selectedExId,
                target_sets: Number(targetSets),
                target_reps: targetReps,
                rest_sec: Number(restSec),
              },
              'Exercise added to day.'
            );
            if (ok) setAddExDay(null);
          }}
          className="space-y-3.5"
        >
          <div className="space-y-1">
            <label className="text-xs font-medium text-[var(--text-secondary)]">Exercise</label>
            <Select value={selectedExId} onChange={(e) => setSelectedExId(e.target.value)}>
              {exercises.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name} ({ex.muscle_group})
                </option>
              ))}
            </Select>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Sets</label>
              <Input
                type="number"
                min={1}
                max={20}
                value={targetSets}
                onChange={(e) => setTargetSets(e.target.value)}
              />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Reps</label>
              <Input value={targetReps} onChange={(e) => setTargetReps(e.target.value)} />
            </div>
            <div className="space-y-1">
              <label className="text-xs font-medium text-[var(--text-secondary)]">Rest (s)</label>
              <Input
                type="number"
                min={15}
                max={600}
                value={restSec}
                onChange={(e) => setRestSec(e.target.value)}
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="ghost" onClick={() => setAddExDay(null)}>
              Cancel
            </Button>
            <Button type="submit">Add to Day</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
