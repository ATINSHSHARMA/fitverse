'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  BarChart3,
  Bell,
  BookOpen,
  Bot,
  Camera,
  Droplets,
  Dumbbell,
  Flame,
  History,
  Home,
  Library,
  LogOut,
  Menu,
  Moon,
  Scale,
  Settings,
  Sparkles,
  Sun,
  User,
  Utensils,
  X,
} from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { useAppTheme } from '@/components/providers/theme-provider';
import { cn } from '@/lib/utils';

const PRIMARY_NAV = [
  { href: '/dashboard', label: 'Home', icon: Home },
  { href: '/workout', label: 'Workout', icon: Dumbbell },
  { href: '/nutrition', label: 'Nutrition', icon: Utensils },
  { href: '/progress', label: 'Progress', icon: Scale },
  { href: '/profile', label: 'Profile', icon: User },
];

const SECONDARY_NAV = [
  { href: '/scan-meal', label: 'AI Meal Scanner', icon: Camera },
  { href: '/journal', label: 'Daily Journal', icon: BookOpen },
  { href: '/bmi', label: 'BMI & Body Comp', icon: Sparkles },
  { href: '/coach', label: 'AI Coach', icon: Bot },
  { href: '/exercises', label: 'Exercise Library', icon: Library },
  { href: '/workout/history', label: 'Workout History', icon: History },
  { href: '/analytics', label: 'Analytics & Reports', icon: BarChart3 },
  { href: '/water', label: 'Water Tracker', icon: Droplets },
  { href: '/sleep', label: 'Sleep Tracker', icon: Moon },
  { href: '/activity', label: 'Activity & Steps', icon: Activity },
  { href: '/notifications', label: 'Notifications', icon: Bell },
  { href: '/settings', label: 'Settings', icon: Settings },
];

export function AppShell({
  children,
  userName,
  userEmail,
  unreadNotifications = 0,
}: {
  children: React.ReactNode;
  userName: string;
  userEmail: string;
  unreadNotifications?: number;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const { theme, toggleTheme } = useAppTheme();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      toast.success('Signed out safely.');
      router.push('/login');
      router.refresh();
    } catch {
      toast.error('Unable to sign out right now.');
    }
  };

  const isActive = (href: string) => {
    if (href === '/workout') {
      return pathname === '/workout' || (pathname.startsWith('/workout/') && !pathname.startsWith('/workout/history'));
    }
    return pathname === href || pathname.startsWith(`${href}/`);
  };

  const initials = (userName || userEmail || 'FV')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[var(--border-subtle)] bg-[var(--bg-surface)] z-30">
        <div className="flex items-center justify-between h-16 px-5 border-b border-[var(--border-subtle)]">
          <Link href="/dashboard" className="flex items-center gap-2.5 group">
            <div className="h-9 w-9 rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
              <Flame className="h-5 w-5" />
            </div>
            <div>
              <span className="font-bold tracking-tight text-base">FITVERSE</span>
              <span className="block text-[10px] uppercase tracking-widest text-[var(--text-muted)]">
                Fitness OS
              </span>
            </div>
          </Link>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-6">
          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Core
            </p>
            {PRIMARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors',
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  )}
                >
                  <Icon className="h-4 w-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>

          <div className="space-y-1">
            <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-[var(--text-muted)] mb-2">
              Ecosystem
            </p>
            {SECONDARY_NAV.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={cn(
                    'flex items-center justify-between px-3 py-2 rounded-xl text-sm font-medium transition-colors',
                    active
                      ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                      : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]'
                  )}
                >
                  <span className="flex items-center gap-3">
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </span>
                  {item.href === '/notifications' && unreadNotifications > 0 && (
                    <span className="rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] px-1.5 py-0.5 text-[10px] font-bold tabular-nums">
                      {unreadNotifications}
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className="p-3 border-t border-[var(--border-subtle)] space-y-2">
          <div className="flex items-center justify-between px-2 py-1.5 rounded-xl bg-[var(--bg-elevated)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center text-xs font-bold shrink-0">
                {initials}
              </div>
              <div className="min-w-0">
                <p className="text-xs font-semibold truncate">{userName || 'Athlete'}</p>
                <p className="text-[11px] text-[var(--text-muted)] truncate">{userEmail}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-1.5 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface)] cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-medium text-[var(--text-secondary)] hover:text-red-400 hover:bg-red-500/10 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log out</span>
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 lg:pl-64 flex flex-col min-w-0">
        {/* Mobile / Tablet Top Header */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 border-b border-[var(--border-subtle)] glass-panel flex items-center justify-between">
          <Link href="/dashboard" className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-lg bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center">
              <Flame className="h-4 w-4" />
            </div>
            <span className="font-bold tracking-tight text-sm">FITVERSE</span>
          </Link>

          <div className="flex items-center gap-1.5">
            <Link
              href="/coach"
              aria-label="AI Coach"
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--accent)] hover:bg-[var(--bg-elevated)]"
            >
              <Bot className="h-5 w-5" />
            </Link>
            <Link
              href="/notifications"
              aria-label="Notifications"
              className="relative p-2 rounded-xl text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)]"
            >
              <Bell className="h-5 w-5" />
              {unreadNotifications > 0 && (
                <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[var(--accent)]" />
              )}
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle color theme"
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="p-2 rounded-xl text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]"
            >
              <Menu className="h-5 w-5" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 pb-24 lg:pb-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--border-subtle)] glass-panel px-2 py-1.5"
      >
        <div className="grid grid-cols-5 gap-1 max-w-md mx-auto">
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium transition-colors',
                  active ? 'text-[var(--accent)]' : 'text-[var(--text-secondary)]'
                )}
              >
                <Icon className={cn('h-5 w-5 mb-0.5', active && 'scale-110 transition-transform')} />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>

      {/* Mobile Full Ecosystem Drawer */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
        >
          <div
            className="absolute right-0 top-0 bottom-0 w-72 bg-[var(--bg-surface)] border-l border-[var(--border-subtle)] p-5 flex flex-col justify-between overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div>
              <div className="flex items-center justify-between mb-6">
                <span className="font-bold text-base">All Modules</span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  aria-label="Close menu"
                  className="p-1.5 rounded-lg hover:bg-[var(--bg-elevated)]"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <div className="space-y-1">
                {SECONDARY_NAV.map((item) => {
                  const Icon = item.icon;
                  const active = isActive(item.href);
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileMenuOpen(false)}
                      className={cn(
                        'flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium',
                        active
                          ? 'bg-[var(--accent-soft)] text-[var(--accent)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-elevated)]'
                      )}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className="h-4 w-4" />
                        <span>{item.label}</span>
                      </span>
                      {item.href === '/notifications' && unreadNotifications > 0 && (
                        <span className="rounded-full bg-[var(--accent)] text-[var(--accent-foreground)] px-1.5 py-0.5 text-[10px] font-bold">
                          {unreadNotifications}
                        </span>
                      )}
                    </Link>
                  );
                })}
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="mt-6 w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-medium text-red-400 bg-red-500/10 border border-red-500/20"
            >
              <LogOut className="h-4 w-4" />
              <span>Log out</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
