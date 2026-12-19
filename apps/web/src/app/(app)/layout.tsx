import React, { Suspense } from 'react';
import { AppShell } from '@/components/layout/app-shell';
import { requireAppSession } from '@/lib/auth-context';
import { Skeleton } from '@/components/ui/progress';

function AppLayoutSkeleton() {
  return (
    <div className="min-h-screen bg-[var(--bg-canvas)] p-6 space-y-6">
      <div className="flex items-center justify-between">
        <Skeleton className="h-8 w-44" />
        <Skeleton className="h-8 w-24" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
        <Skeleton className="h-32" />
      </div>
      <Skeleton className="h-72" />
    </div>
  );
}

async function AuthenticatedShell({ children }: { children: React.ReactNode }) {
  const session = await requireAppSession();

  return (
    <AppShell
      userName={session.profile.full_name}
      userEmail={session.email}
      unreadNotifications={session.unreadNotifications}
    >
      {children}
    </AppShell>
  );
}

export default function AppGroupLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AppLayoutSkeleton />}>
      <AuthenticatedShell>{children}</AuthenticatedShell>
    </Suspense>
  );
}
