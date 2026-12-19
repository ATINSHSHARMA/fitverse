'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Calendar, Dumbbell, RotateCcw, Trash2, Trophy } from 'lucide-react';
import { toast } from 'sonner';
import type { WorkoutSession } from '@/types/database';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/progress';
import { formatDurationSeconds } from '@/lib/utils';

export default function WorkoutHistoryPage() {
  const router = useRouter();
  const [sessions, setSessions] = useState<WorkoutSession[]>([]);
  const [loading, setLoading] = useState(true);

  const loadHistory = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/workouts/sessions');
      const data = await res.json();
      if (res.ok) setSessions(data.sessions ?? []);
    } catch {
      toast.error('Could not load workout history.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadHistory();
  }, []);

  const handleDelete = async (id: string) => {
    const res = await fetch('/api/workouts/sessions', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ action: 'delete_session', session_id: id }),
    });
    if (res.ok) {
      setSessions((prev) => prev.filter((s) => s.id !== id));
      toast.success('Workout session deleted.');
    } else {
      toast.error('Could not delete session.');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Workout History</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            Every completed session, set, volume lifted, and personal record.
          </p>
        </div>
        <Link href="/workout">
          <Button size="sm">
            <Dumbbell className="h-4 w-4" />
            Start New Workout
          </Button>
        </Link>
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-32" />
          <Skeleton className="h-32" />
        </div>
      ) : sessions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-3">
            <Calendar className="h-8 w-8 mx-auto text-[var(--text-muted)]" />
            <p className="font-medium">No workouts logged yet</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Start a workout from your plan or a freestyle session to track progress.
            </p>
            <Link href="/workout">
              <Button size="sm">Go to Workouts</Button>
            </Link>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {sessions.map((s) => {
            const prSets = (s.workout_sets ?? []).filter((ws) => ws.is_pr);
            return (
              <Card key={s.id}>
                <CardHeader className="pb-2">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base">{s.name}</CardTitle>
                        <Badge variant={s.status === 'completed' ? 'success' : 'warning'}>
                          {s.status.replace('_', ' ')}
                        </Badge>
                        {prSets.length > 0 && (
                          <Badge variant="default">
                            <Trophy className="h-3 w-3" /> {prSets.length} PR
                          </Badge>
                        )}
                      </div>
                      <CardDescription>
                        {new Date(s.started_at).toLocaleString('en-IN', {
                          dateStyle: 'medium',
                          timeStyle: 'short',
                        })}
                      </CardDescription>
                    </div>
                    <div className="flex items-center gap-1.5">
                      {s.status === 'completed' ? (
                        <Button
                          size="sm"
                          variant="secondary"
                          onClick={async () => {
                            const res = await fetch('/api/workouts/repeat', {
                              method: 'POST',
                              headers: { 'Content-Type': 'application/json' },
                              body: JSON.stringify({ source_session_id: s.id }),
                            });
                            const data = await res.json();
                            if (res.ok && data.session) {
                              router.push(`/workout/session/${data.session.id}`);
                            } else {
                              toast.error(data.error || 'Could not repeat workout.');
                            }
                          }}
                        >
                          <RotateCcw className="h-3.5 w-3.5" /> Repeat
                        </Button>
                      ) : (
                        <Link href={`/workout/session/${s.id}`}>
                          <Button size="sm" variant="secondary">
                            Resume
                          </Button>
                        </Link>
                      )}
                      <Button
                        size="sm"
                        variant="ghost"
                        aria-label="Delete workout session"
                        onClick={() => handleDelete(s.id)}
                      >
                        <Trash2 className="h-4 w-4 text-red-400" />
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                    <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5">
                      <span className="text-[var(--text-muted)] block">Duration</span>
                      <strong className="tabular-nums">{formatDurationSeconds(s.duration_sec)}</strong>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5">
                      <span className="text-[var(--text-muted)] block">Sets</span>
                      <strong className="tabular-nums">{s.total_sets}</strong>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5">
                      <span className="text-[var(--text-muted)] block">Reps</span>
                      <strong className="tabular-nums">{s.total_reps}</strong>
                    </div>
                    <div className="rounded-xl bg-[var(--bg-elevated)] p-2.5">
                      <span className="text-[var(--text-muted)] block">Volume</span>
                      <strong className="tabular-nums">
                        {Math.round(Number(s.total_volume_kg))} kg
                      </strong>
                    </div>
                  </div>
                  {s.notes && (
                    <p className="text-xs text-[var(--text-secondary)] italic">&ldquo;{s.notes}&rdquo;</p>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
