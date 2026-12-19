import { PublicFooter, PublicHeader } from '@/components/layout/public-chrome';

export default function TermsPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <PublicHeader />
      <main className="flex-1 max-w-3xl mx-auto px-4 sm:px-6 py-16 space-y-6 text-sm text-[var(--text-secondary)] leading-relaxed">
        <h1 className="text-3xl font-bold text-[var(--text-primary)]">Terms of Service &amp; Wellness Disclaimer</h1>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">1. Informational Fitness Tool Only</h2>
          <p>
            FITVERSE is a personal fitness, workout, and nutrition tracking tool. Calculated calorie targets, BMI screening categories, estimated calorie burns, Daily Fitness Scores, and AI Coach responses are informational only and are NOT medical advice, diagnosis, or treatment.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">2. Clinical &amp; Youth Guidance</h2>
          <p>
            Consult a licensed physician before starting intense physical training or changing your diet, especially if you have pre-existing conditions or are under age 18.
          </p>
        </section>
        <section className="space-y-2">
          <h2 className="text-base font-semibold text-[var(--text-primary)]">3. User Responsibility</h2>
          <p>
            AI meal estimates from photos or voice logs must be reviewed and confirmed by you before logging. You retain full ownership of your data.
          </p>
        </section>
      </main>
      <PublicFooter />
    </div>
  );
}
