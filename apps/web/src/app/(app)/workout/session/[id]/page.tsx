'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowDown,
  ArrowLeft,
  ArrowUp,
  Check,
  CheckCircle2,
  Pause,
  Play,
  Plus,
  Timer,
  Trash2,
  Trophy,
} from 'lucide-react';
import { toast } from 'sonner';
import type { Exercise, WorkoutExercise, WorkoutSession, WorkoutSet } from '@/types/database';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Select } from '@/components/ui/controls';
import { Modal } from '@/components/ui/modal';
import { Skeleton } from '@/components/ui/progress';
import { formatDurationSeconds } from '@/lib/utils';

interface ActiveExerciseBlock {
  exercise: Exercise;
  restSec: number;
  targetReps: string;
  sets: WorkoutSet[];
}

function playBeep() {
  try {
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.15, ctx.currentTime);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
  } catch {
    // Audio blocked or unsupported
  }
}

export default function ActiveWorkoutSessionPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const sessionId = params.id;

  const [session, setSession] = useState<WorkoutSession | null>(null);
  const [blocks, setBlocks] = useState<ActiveExerciseBlock[]>([]);
  const [allExercises, setAllExercises] = useState<Exercise[]>([]);
  const [loading, setLoading] = useState(true);
  const [elapsedSec, setElapsedSec] = useState(0);
  const [notes, setNotes] = useState('');

  // Rest timer state
  const [restRemaining, setRestRemaining] = useState(0);
  const [restRunning, setRestRunning] = useState(false);

  // Add exercise modal
  const [addExOpen, setAddExOpen] = useState(false);
  const [chosenExId, setChosenExId] = useState('');

  // Completion summary modal
  const [summary, setSummary] = useState<{
    session: WorkoutSession;
    newPrs: string[];
    unlockedAchievements: string[];
  } | null>(null);
  const [finishing, setFinishing] = useState(false);

  const notesTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        const [sessRes, exRes] = await Promise.all([
          fetch(`/api/workouts/sessions?id=${sessionId}`),
          fetch('/api/exercises'),
        ]);
        const [sessData, exData] = await Promise.all([sessRes.json(), exRes.json()]);
        if (!sessRes.ok) {
          toast.error(sessData.error || 'Session not found.');
          router.push('/workout');
          return;
        }
        const loadedSession: WorkoutSession = sessData.session;
        const dayExercises: WorkoutExercise[] = sessData.dayExercises ?? [];
        const exList: Exercise[] = exData.exercises ?? [];
        setSession(loadedSession);
        setNotes(loadedSession.notes ?? '');
        setAllExercises(exList);
        if (exList.length > 0) setChosenExId(exList[0].id);

        // Build exercise blocks from day template + existing logged sets
        const existingSets: WorkoutSet[] = loadedSession.workout_sets ?? [];
        const blockMap = new Map<string, ActiveExerciseBlock>();

        for (const wex of dayExercises) {
          if (wex.exercise) {
            blockMap.set(wex.exercise.id, {
              exercise: wex.exercise,
              restSec: wex.rest_sec,
              targetReps: wex.target_reps,
              sets: [],
            });
          }
        }

        for (const s of existingSets) {
          const ex = s.exercise ?? exList.find((e) => e.id === s.exercise_id);
          if (!ex) continue;
          if (!blockMap.has(ex.id)) {
            blockMap.set(ex.id, {
              exercise: ex,
              restSec: ex.default_rest_sec,
              targetReps: ex.default_reps,
              sets: [],
            });
          }
          blockMap.get(ex.id)!.sets.push(s);
        }

        for (const b of blockMap.values()) {
          b.sets.sort((a, z) => a.set_number - z.set_number);
        }

        setBlocks(Array.from(blockMap.values()));
      } catch {
        toast.error('Failed to load workout session.');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [sessionId, router]);

  // Live session elapsed timer
  useEffect(() => {
    if (!session) return;
    const tick = () => {
      if (session.status === 'completed' || session.status === 'cancelled') {
        setElapsedSec(session.duration_sec);
        return;
      }
      const startMs = new Date(session.started_at).getTime();
      const endMs =
        session.status === 'paused' && session.paused_at
          ? new Date(session.paused_at).getTime()
          : Date.now();
      const secs = Math.max(0, Math.floor((endMs - startMs) / 1000) - (session.total_paused_sec ?? 0));
      setElapsedSec(secs);
    };
    tick();
    const interval = setInterval(tick, 1000);
    return () => clearInterval(interval);
  }, [session]);

  // Rest countdown timer
  useEffect(() => {
    if (!restRunning) return;
    const id = setInterval(() => {
      setRestRemaining((prev) => {
        if (prev <= 1) {
          setRestRunning(false);
          playBeep();
          toast.info('Rest complete! Ready for your next set.');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(id);
  }, [restRunning]);

  const startRest = (seconds: number) => {
    setRestRemaining(seconds);
    setRestRunning(true);
  };

  const liveTotals = useMemo(() => {
    const workingSets = blocks.flatMap((b) => b.sets).filter((s) => s.completed && !s.is_warmup);
    return {
      sets: workingSets.length,
      reps: workingSets.reduce((acc, s) => acc + s.reps, 0),
      volume: Math.round(workingSets.reduce((acc, s) => acc + Number(s.weight_kg) * s.reps, 0)),
    };
  }, [blocks]);

  const handlePauseResume = async () => {
    if (!session) return;
    const action = session.status === 'paused' ? 'resume' : 'pause';
    const res = await fetch('/api/workouts/sessions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action, session_id: session.id }),
    });
    const data = await res.json();
    if (res.ok && data.session) {
      setSession(data.session);
      toast.success(action === 'pause' ? 'Workout paused' : 'Workout resumed');
    }
  };

  const handleAddSet = async (exerciseId: string, restSec: number) => {
    if (!session) return;
    const block = blocks.find((b) => b.exercise.id === exerciseId);
    const lastSet = block?.sets[block.sets.length - 1];
    const nextNum = (block?.sets.length ?? 0) + 1;

    const res = await fetch('/api/workouts/sessions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'upsert_set',
        session_id: session.id,
        exercise_id: exerciseId,
        set_number: nextNum,
        reps: lastSet?.reps ?? 10,
        weight_kg: lastSet?.weight_kg ?? 20,
        is_warmup: false,
        completed: true,
      }),
    });
    const data = await res.json();
    if (res.ok && data.set) {
      setBlocks((prev) =>
        prev.map((b) =>
          b.exercise.id === exerciseId ? { ...b, sets: [...b.sets, data.set] } : b
        )
      );
      startRest(restSec);
    } else {
      toast.error(data.error || 'Could not save set.');
    }
  };

  const handleUpdateSet = async (setItem: WorkoutSet, patch: Partial<WorkoutSet>, triggerRest?: number) => {
    if (!session) return;
    const next = { ...setItem, ...patch };
    setBlocks((prev) =>
      prev.map((b) =>
        b.exercise.id === setItem.exercise_id
          ? { ...b, sets: b.sets.map((s) => (s.id === setItem.id ? next : s)) }
          : b
      )
    );
    const res = await fetch('/api/workouts/sessions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        action: 'upsert_set',
        session_id: session.id,
        set_id: setItem.id,
        exercise_id: setItem.exercise_id,
        set_number: next.set_number,
        reps: Number(next.reps),
        weight_kg: Number(next.weight_kg),
        rpe: next.rpe,
        is_warmup: next.is_warmup,
        completed: next.completed,
      }),
    });
    if (!res.ok) {
      toast.error('Auto-save failed for set.');
    } else if (triggerRest && next.completed) {
      startRest(triggerRest);
    }
  };

  const handleDeleteSet = async (exerciseId: string, setId: string) => {
    if (!session) return;
    const res = await fetch('/api/workouts/sessions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_set', session_id: session.id, set_id: setId }),
    });
    if (res.ok) {
      setBlocks((prev) =>
        prev.map((b) =>
          b.exercise.id === exerciseId
            ? { ...b, sets: b.sets.filter((s) => s.id !== setId) }
            : b
        )
      );
    }
  };

  const handleNotesChange = (val: string) => {
    setNotes(val);
    if (!session) return;
    if (notesTimerRef.current) clearTimeout(notesTimerRef.current);
    notesTimerRef.current = setTimeout(() => {
      fetch('/api/workouts/sessions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update_notes', session_id: session.id, notes: val }),
      });
    }, 600);
  };

  const moveBlock = (index: number, dir: -1 | 1) => {
    const nextIdx = index + dir;
    if (nextIdx < 0 || nextIdx >= blocks.length) return;
    const copy = [...blocks];
    const [moved] = copy.splice(index, 1);
    copy.splice(nextIdx, 0, moved);
    setBlocks(copy);
  };

  const handleFinish = async () => {
    if (!session) return;
    setFinishing(true);
    try {
      const res = await fetch('/api/workouts/sessions', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'finish', session_id: session.id, notes }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || 'Could not finish workout.');
        return;
      }
      setRestRunning(false);
      setSession(data.session);
      setSummary({
        session: data.session,
        newPrs: data.newPrs ?? [],
        unlockedAchievements: data.unlockedAchievements ?? [],
      });
      toast.success('Workout saved!');
    } catch {
      toast.error('Network error finishing workout.');
    } finally {
      setFinishing(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-20" />
        <Skeleton className="h-64" />
      </div>
    );
  }

  if (!session) return null;

  const isCompleted = session.status === 'completed';

  return (
    <div className="space-y-5 max-w-4xl mx-auto">
      {/* Sticky Distraction-Free Workout Control Bar */}
      <Card className="sticky top-2 z-20 glass-panel border-[var(--border-strong)]">
        <CardContent className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              href="/workout"
              className="p-2 rounded-xl bg-[var(--bg-elevated)] hover:bg-[var(--bg-surface)]"
              aria-label="Back to workouts"
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="font-bold text-base truncate">{session.name}</h1>
                <Badge variant={session.status === 'paused' ? 'warning' : 'default'}>
                  {session.status.replace('_', ' ')}
                </Badge>
              </div>
              <p className="text-xs text-[var(--text-secondary)] tabular-nums">
                {formatDurationSeconds(elapsedSec)} • {liveTotals.sets} sets • {liveTotals.reps} reps •{' '}
                {liveTotals.volume} kg vol
              </p>
            </div>
          </div>

          {!isCompleted && (
            <div className="flex items-center gap-2">
              <Button size="sm" variant="secondary" onClick={handlePauseResume}>
                {session.status === 'paused' ? (
                  <>
                    <Play className="h-3.5 w-3.5" /> Resume
                  </>
                ) : (
                  <>
                    <Pause className="h-3.5 w-3.5" /> Pause
                  </>
                )}
              </Button>
              <Button size="sm" onClick={handleFinish} disabled={finishing}>
                <CheckCircle2 className="h-3.5 w-3.5" />
                {finishing ? 'Saving...' : 'Finish'}
              </Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Rest Timer Widget */}
      {!isCompleted && (
        <Card>
          <CardContent className="p-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <Timer className="h-4 w-4 text-[var(--accent)]" />
              <span className="text-xs font-medium text-[var(--text-secondary)]">Rest Timer:</span>
              <span className="text-lg font-bold tabular-nums text-[var(--accent)]">
                {formatDurationSeconds(restRemaining)}
              </span>
            </div>
            <div className="flex flex-wrap items-center gap-1.5">
              {[60, 90, 120].map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => startRest(sec)}
                  className="px-2.5 py-1 rounded-lg bg-[var(--bg-elevated)] text-xs font-medium hover:border-[var(--accent)] border border-[var(--border-subtle)] cursor-pointer"
                >
                  {sec}s
                </button>
              ))}
              {restRunning && (
                <>
                  <button
                    type="button"
                    onClick={() => setRestRemaining((r) => Math.max(5, r - 15))}
                    className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] text-xs cursor-pointer"
                  >
                    -15s
                  </button>
                  <button
                    type="button"
                    onClick={() => setRestRemaining((r) => r + 15)}
                    className="px-2 py-1 rounded-lg bg-[var(--bg-elevated)] text-xs cursor-pointer"
                  >
                    +15s
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setRestRunning(false);
                      setRestRemaining(0);
                    }}
                    className="px-2.5 py-1 rounded-lg bg-red-500/15 text-red-400 text-xs cursor-pointer"
                  >
                    Skip
                  </button>
                </>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Exercise Blocks */}
      {blocks.length === 0 ? (
        <Card>
          <CardContent className="py-10 text-center space-y-3">
            <p className="text-sm font-medium">No exercises in this session yet</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Add an exercise from the library to start logging sets, reps, and weights.
            </p>
            {!isCompleted && (
              <Button size="sm" onClick={() => setAddExOpen(true)}>
                <Plus className="h-4 w-4" /> Add Exercise
              </Button>
            )}
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {blocks.map((block, idx) => (
            <Card key={block.exercise.id}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <CardTitle className="text-base">{block.exercise.name}</CardTitle>
                    <p className="text-xs text-[var(--text-muted)] capitalize">
                      {block.exercise.muscle_group.replace('_', ' ')} • Target {block.targetReps} •{' '}
                      {block.restSec}s rest
                    </p>
                  </div>
                  {!isCompleted && (
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveBlock(idx, -1)}
                        aria-label="Move exercise up"
                        className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === blocks.length - 1}
                        onClick={() => moveBlock(idx, 1)}
                        aria-label="Move exercise down"
                        className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  )}
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5">
                <div className="grid grid-cols-12 gap-2 text-[11px] font-medium text-[var(--text-muted)] px-1">
                  <span className="col-span-2">Set</span>
                  <span className="col-span-3">Weight (kg)</span>
                  <span className="col-span-3">Reps</span>
                  <span className="col-span-2">RPE</span>
                  <span className="col-span-2 text-right">Done</span>
                </div>

                {block.sets.map((s) => (
                  <div key={s.id} className="grid grid-cols-12 gap-2 items-center">
                    <div className="col-span-2 flex items-center gap-1">
                      <span className="text-xs font-semibold tabular-nums">{s.set_number}</span>
                      {s.is_pr && (
                        <Badge variant="default" className="px-1.5 py-0 text-[9px]">
                          PR
                        </Badge>
                      )}
                    </div>
                    <div className="col-span-3">
                      <Input
                        type="number"
                        step="0.5"
                        min={0}
                        disabled={isCompleted}
                        value={s.weight_kg}
                        onChange={(e) =>
                          handleUpdateSet(s, { weight_kg: Number(e.target.value) })
                        }
                        className="h-9 text-xs tabular-nums"
                      />
                    </div>
                    <div className="col-span-3">
                      <Input
                        type="number"
                        min={0}
                        disabled={isCompleted}
                        value={s.reps}
                        onChange={(e) => handleUpdateSet(s, { reps: Number(e.target.value) })}
                        className="h-9 text-xs tabular-nums"
                      />
                    </div>
                    <div className="col-span-2">
                      <Input
                        type="number"
                        step="0.5"
                        min={1}
                        max={10}
                        placeholder="8"
                        disabled={isCompleted}
                        value={s.rpe ?? ''}
                        onChange={(e) =>
                          handleUpdateSet(s, {
                            rpe: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="h-9 text-xs tabular-nums"
                      />
                    </div>
                    <div className="col-span-2 flex items-center justify-end gap-1">
                      <button
                        type="button"
                        disabled={isCompleted}
                        aria-label="Toggle set completion"
                        onClick={() =>
                          handleUpdateSet(s, { completed: !s.completed }, block.restSec)
                        }
                        className={`h-8 w-8 rounded-lg flex items-center justify-center border cursor-pointer ${
                          s.completed
                            ? 'bg-[var(--accent)] text-[var(--accent-foreground)] border-[var(--accent)]'
                            : 'bg-[var(--bg-elevated)] border-[var(--border-subtle)]'
                        }`}
                      >
                        <Check className="h-4 w-4" />
                      </button>
                      {!isCompleted && (
                        <button
                          type="button"
                          aria-label="Delete set"
                          onClick={() => handleDeleteSet(block.exercise.id, s.id)}
                          className="p-1.5 rounded-lg text-red-400 hover:bg-red-500/10 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>
                ))}

                {!isCompleted && (
                  <Button
                    type="button"
                    size="sm"
                    variant="secondary"
                    className="w-full mt-2"
                    onClick={() => handleAddSet(block.exercise.id, block.restSec)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Log Set {block.sets.length + 1}
                  </Button>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {!isCompleted && (
        <div className="flex flex-col sm:flex-row gap-3">
          <Button variant="secondary" onClick={() => setAddExOpen(true)} className="sm:w-auto">
            <Plus className="h-4 w-4" />
            Add Exercise to Session
          </Button>
        </div>
      )}

      {/* Workout Notes */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm">Workout Notes (Auto-saved)</CardTitle>
        </CardHeader>
        <CardContent>
          <Textarea
            disabled={isCompleted}
            placeholder="How did energy, form, and pump feel today?"
            value={notes}
            onChange={(e) => handleNotesChange(e.target.value)}
          />
        </CardContent>
      </Card>

      {/* Add Exercise Modal */}
      <Modal open={addExOpen} onClose={() => setAddExOpen(false)} title="Add Exercise to Session">
        <div className="space-y-4">
          <Select value={chosenExId} onChange={(e) => setChosenExId(e.target.value)}>
            {allExercises.map((ex) => (
              <option key={ex.id} value={ex.id}>
                {ex.name} ({ex.muscle_group})
              </option>
            ))}
          </Select>
          <div className="flex justify-end gap-2">
            <Button variant="ghost" onClick={() => setAddExOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => {
                const ex = allExercises.find((e) => e.id === chosenExId);
                if (!ex) return;
                if (blocks.some((b) => b.exercise.id === ex.id)) {
                  toast.info('Exercise is already in this session.');
                  setAddExOpen(false);
                  return;
                }
                setBlocks((prev) => [
                  ...prev,
                  {
                    exercise: ex,
                    restSec: ex.default_rest_sec,
                    targetReps: ex.default_reps,
                    sets: [],
                  },
                ]);
                setAddExOpen(false);
              }}
            >
              Add Exercise
            </Button>
          </div>
        </div>
      </Modal>

      {/* Post-Workout Summary Modal */}
      <Modal
        open={Boolean(summary)}
        onClose={() => {
          setSummary(null);
          router.push('/workout/history');
        }}
        title="Workout Complete!"
        description="Great work. Here is your verified session breakdown."
      >
        {summary && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Duration</p>
                <p className="text-lg font-bold tabular-nums">
                  {formatDurationSeconds(summary.session.duration_sec)}
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Volume Lifted</p>
                <p className="text-lg font-bold tabular-nums">
                  {Math.round(Number(summary.session.total_volume_kg))} kg
                </p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Working Sets</p>
                <p className="text-lg font-bold tabular-nums">{summary.session.total_sets}</p>
              </div>
              <div className="rounded-xl bg-[var(--bg-elevated)] p-3">
                <p className="text-[11px] text-[var(--text-muted)]">Total Reps</p>
                <p className="text-lg font-bold tabular-nums">{summary.session.total_reps}</p>
              </div>
            </div>

            {summary.newPrs.length > 0 && (
              <div className="rounded-xl border border-[var(--accent)]/40 bg-[var(--accent-soft)] p-3 space-y-1">
                <p className="text-xs font-semibold flex items-center gap-1.5 text-[var(--accent)]">
                  <Trophy className="h-4 w-4" /> New Personal Records!
                </p>
                <p className="text-xs">{summary.newPrs.join(', ')}</p>
              </div>
            )}

            {summary.unlockedAchievements.length > 0 && (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 space-y-1">
                <p className="text-xs font-semibold text-emerald-400">Badges Unlocked</p>
                <p className="text-xs">{summary.unlockedAchievements.join(', ')}</p>
              </div>
            )}

            <div className="flex gap-2 justify-end">
              <Button variant="secondary" onClick={() => router.push('/dashboard')}>
                Dashboard
              </Button>
              <Button onClick={() => router.push('/workout/history')}>View History</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
