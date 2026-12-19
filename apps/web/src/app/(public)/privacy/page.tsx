import { PublicFooter, PublicHeader } from '@/components/layout/public-chrome';

export default function PrivacyPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <PublicHeader />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed">
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Privacy Policy</h1>
        <p>
          FITVERSE treats personal body metrics, nutrition records, workout logs, and transformation photos as sensitive personal data.
        </p>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">1. Row Level Security &amp; Isolation</h2>
          <p>
            Every user-owned database table enforces PostgreSQL Row Level Security (`auth.uid() = user_id`). Other users cannot query, inspect, or modify your private fitness records.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">2. Progress Photos &amp; AI Meal Images</h2>
          <p>
            Progress photos are stored privately in Supabase Storage and served solely via time-limited signed URLs. AI Meal Scanner images are transmitted over TLS to server-side API routes for analysis and are not stored permanently in public buckets.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">3. Export &amp; Permanent Deletion</h2>
          <p>
            You may export all records as JSON or CSV at any time from Settings or Analytics, and permanently delete your account and stored photos from Settings.
          </p>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
