import Link from 'next/link';
import {
  Activity,
  Bot,
  Camera,
  Dumbbell,
  FileSpreadsheet,
  Mic,
  Scale,
  ShieldCheck,
  Smartphone,
  Utensils,
} from 'lucide-react';
import { PublicFooter, PublicHeader } from '@/components/layout/public-chrome';

const CAPABILITIES = [
  {
    icon: Camera,
    title: 'AI Camera Meal & Label Scanner',
    desc: 'Capture Indian thalis, home-cooked plates, or packaged nutrition labels. Displays calorie ranges, confidence, oil/sauce assumptions, and editable portions before saving.',
  },
  {
    icon: Mic,
    title: 'Voice Food Logging (English & Hindi)',
    desc: 'Speak naturally — "I ate two eggs, two slices of bread and one banana" — and review structured macros before logging.',
  },
  {
    icon: Utensils,
    title: 'Indian & Verified Food Databases',
    desc: 'Curated Roti, Dal, Paneer, Poha, Idli, Dosa, Rajma, Chole plus live Open Food Facts barcode lookup and USDA FoodData Central search.',
  },
  {
    icon: Dumbbell,
    title: 'Strength & Workout Engine',
    desc: 'Push Pull Legs, Upper/Lower, Bro Split, Full Body, Beginner plans, distraction-free session logger, RPE, rest timer, PR tracking, and common-mistake cues.',
  },
  {
    icon: Scale,
    title: 'BMI & Transformation Vault',
    desc: 'WHO adult BMI with under-18 pediatric guardrail, body measurements including neck & waist, private signed-URL progress photos, and date comparison.',
  },
  {
    icon: Bot,
    title: 'Data-Grounded AI Fitness Coach',
    desc: 'Analyzes your actual logged workouts and nutrition trends while blocking crash diets, extreme restriction, and medical diagnoses.',
  },
  {
    icon: Activity,
    title: 'Daily Journal, Water, Sleep & Steps',
    desc: 'Morning-to-night daily timeline, mood/energy tracking, copy previous day meals, repeat workouts, hydration, sleep duration, and MET-based activity burn.',
  },
  {
    icon: FileSpreadsheet,
    title: 'Analytics, PDF & CSV Reports',
    desc: 'Filter weekly, monthly, or custom date ranges and export PDF performance reports, CSV logs, or full JSON account archives.',
  },
  {
    icon: Smartphone,
    title: 'Web, PWA, Android & iOS',
    desc: 'Shared Supabase backend and core business logic across the Next.js web app, installable PWA, and Expo React Native Android/iOS mobile app.',
  },
];

export default function FeaturesPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <PublicHeader />
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="max-w-2xl space-y-3">
          <p className="text-xs font-semibold uppercase tracking-wider text-[var(--accent)]">
            Complete Ecosystem
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">
            One platform for training, Indian nutrition, AI scanning, and transformation.
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)]">
            Every module connects to the same private PostgreSQL + Row Level Security backend.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div
                key={cap.title}
                className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-6 space-y-3"
              >
                <div className="h-10 w-10 rounded-xl bg-[var(--accent-soft)] text-[var(--accent)] flex items-center justify-center">
                  <Icon className="h-5 w-5" />
                </div>
                <h2 className="font-semibold text-base">{cap.title}</h2>
                <p className="text-sm text-[var(--text-secondary)] leading-relaxed">{cap.desc}</p>
              </div>
            );
          })}
        </div>

        <div className="rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-surface)] p-8 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-8 w-8 text-[var(--accent)] shrink-0" />
            <div>
              <h3 className="font-semibold">Ready to start tracking?</h3>
              <p className="text-xs text-[var(--text-secondary)]">
                Create your free FITVERSE account and personalize your goals in under 2 minutes.
              </p>
            </div>
          </div>
          <Link
            href="/register"
            className="px-5 py-2.5 rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)] text-sm font-semibold"
          >
            Create Free Account
          </Link>
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
