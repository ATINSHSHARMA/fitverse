'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { Bell, CheckCheck, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import type { NotificationItem } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/progress';

export default function NotificationsPage() {
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/notifications');
      const data = await res.json();
      if (res.ok) setItems(data.notifications ?? []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const markAllRead = async () => {
    await fetch('/api/notifications', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ markAll: true }),
    });
    setItems((prev) => prev.map((n) => ({ ...n, is_read: true })));
    toast.success('All notifications marked as read.');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Notification Center</h1>
          <p className="text-sm text-[var(--text-secondary)]">
            PR alerts, achievement badges, and milestone reminders.
          </p>
        </div>
        {items.some((n) => !n.is_read) && (
          <Button size="sm" variant="secondary" onClick={markAllRead}>
            <CheckCheck className="h-4 w-4" /> Mark All Read
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      ) : items.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center space-y-2">
            <Bell className="h-8 w-8 mx-auto text-[var(--text-muted)]" />
            <p className="font-medium">You&apos;re all caught up</p>
            <p className="text-xs text-[var(--text-secondary)]">
              Personal records and unlocked badges will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-3">
          {items.map((n) => (
            <Card key={n.id} className={!n.is_read ? 'border-[var(--accent)]/40' : ''}>
              <CardContent className="p-4 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm">{n.title}</span>
                    <Badge variant={n.is_read ? 'secondary' : 'default'}>{n.type}</Badge>
                  </div>
                  <p className="text-xs text-[var(--text-secondary)]">{n.body}</p>
                  <div className="flex items-center gap-3 pt-1">
                    <span className="text-[11px] text-[var(--text-muted)]">
                      {new Date(n.created_at).toLocaleString('en-IN')}
                    </span>
                    {n.action_url && (
                      <Link href={n.action_url} className="text-[11px] text-[var(--accent)] hover:underline">
                        View →
                      </Link>
                    )}
                  </div>
                </div>
                <button
                  type="button"
                  aria-label="Delete notification"
                  onClick={async () => {
                    await fetch(`/api/notifications?id=${n.id}`, { method: 'DELETE' });
                    setItems((prev) => prev.filter((x) => x.id !== n.id));
                  }}
                  className="p-1.5 text-red-400 hover:bg-red-500/15 rounded-lg cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
