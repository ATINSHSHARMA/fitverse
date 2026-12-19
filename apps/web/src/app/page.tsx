import { Suspense } from 'react';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import {
  Activity,
  ArrowRight,
  Bot,
  Camera,
  CheckCircle2,
  Dumbbell,
  Mic,
  Scale,
  ShieldCheck,
  Utensils,
} from 'lucide-react';
import { createClient } from '@/lib/supabase/server';
import { PublicFooter, PublicHeader } from '@/components/layout/public-chrome';

async function AuthRedirectCheck() {
  const supabase = await createClient();
  if (!supabase) return null;
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user) {
    redirect('/dashboard');
  }
  return null;
}

const FEATURES = [
  {
    icon: Camera,
    title: 'AI Camera Meal & Label Scanner',
    description:
      'Snap Indian thalis or packaged labels. View estimated calorie ranges, confidence, oil assumptions, and confirm portions before logging.',
  },
  {
    icon: Mic,
    title: 'Voice Food Logging (English & Hindi)',
    description:
      'Speak naturally — "I ate two eggs, two slices of bread and one banana" — and edit parsed macros in seconds.',
  },
  {
    icon: Dumbbell,
    title: 'Strength & Workout Engine',
    description:
      'Log sets, reps, weights, RPE, rest timers, common-mistake cues, substitutions, and automatic personal records.',
  },
  {
    icon: Utensils,
    title: 'Indian Foods, Barcode & USDA',
    description:
      'Roti, Dal, Paneer, Poha, Idli, Dosa, plus live Open Food Facts barcode & USDA FoodData Central lookup.',
  },
  {
    icon: Scale,
    title: 'BMI, Measurements & Private Photos',
    description:
      'WHO adult BMI with under-18 pediatric guardrail, body measurements, private signed-URL photos, and side-by-side comparisons.',
  },
  {
    icon: Bot,
    title: 'Data-Grounded AI Coach & Journal',
    description:
      'Morning-to-night daily journal, sleep, hydration, steps, PDF/CSV reports, and OpenAI coaching grounded in your real data.',
  },
];

export default function LandingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Suspense fallback={null}>
        <AuthRedirectCheck />
      </Suspense>

      <PublicHeader />

      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-16 sm:py-24 space-y-20">
        <section className="text-center max-w-3xl mx-auto space-y-6">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/30 bg-[var(--accent-soft)] px-3.5 py-1 text-xs font-medium text-[var(--accent)]">
            <CheckCircle2 className="h-3.5 w-3.5" />
            FITVERSE 2.0 • Web, PWA, Android &amp; iOS
          </div>
          <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.08]">
            Your Body. Your Data. Your Transformation.
          </h1>
          <p className="text-base sm:text-lg text-[var(--text-secondary)] leading-relaxed">
            Manage workouts, AI camera meal scanning, English &amp; Hindi voice food logging, Indian nutrition,
            BMI, daily journaling, and AI coaching in one Apple-inspired ecosystem.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <Link
              href="/register"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)] font-semibold hover:bg-[var(--accent-hover)] transition-colors"
            >
              Start Your Free Ecosystem
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/features"
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)] font-medium hover:bg-[var(--bg-elevated)] transition-colors"
            >
              Explore All Features
            </Link>
          </div>
        </section>

        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {FEATURES.map((feat) => {
            const Icon = feat.icon;
            return (
              <div
                key={feat.title}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3 hover:border-[var(--border-strong)] transition-colors"
              >
                <div className="h-10 w-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="text-base font-semibold">{feat.title}</h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </section>

        <section className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
          <div className="space-y-2">
            <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
              Security &amp; Installability
            </p>
            <h2 className="text-2xl font-bold">Private by design. Installable everywhere.</h2>
            <p className="text-sm text-[var(--text-secondary)]">
              Backed by Supabase Row Level Security, private signed photo URLs, full JSON/CSV/PDF exports,
              an installable PWA, and native Expo React Native apps for Android &amp; iOS.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 md:justify-end">
            <Link
              href="/pricing"
              className="px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-xs font-medium inline-flex items-center gap-2"
            >
              <Activity className="h-4 w-4 text-[var(--accent)]" /> View Pricing (INR)
            </Link>
            <Link
              href="/privacy"
              className="px-4 py-2.5 rounded-xl border border-[var(--border-strong)] bg-[var(--bg-elevated)] text-xs font-medium inline-flex items-center gap-2"
            >
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> Privacy Architecture
            </Link>
          </div>
        </section>
      </main>

      <PublicFooter />
    </div>
  );
}
