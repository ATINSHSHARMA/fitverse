import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { PublicFooter, PublicHeader } from '@/components/layout/public-chrome';

const TIERS = [
  {
    name: 'FITVERSE Core',
    price: '₹0',
    period: 'Free Forever',
    highlight: true,
    features: [
      'Unlimited workout tracking, splits & PRs',
      'Indian & global food database + barcode lookup',
      'Daily journal, BMI calculator, water, sleep & steps',
      'Private progress photo vault (Supabase Storage)',
      'PDF, CSV & full JSON data export',
    ],
    cta: 'Start Free',
    href: '/register',
  },
  {
    name: 'FITVERSE AI Pro (Optional Self-Hosted / Pro)',
    price: '₹299',
    period: '/ month (INR reference)',
    highlight: false,
    features: [
      'High-volume OpenAI Vision camera meal scanning',
      'Voice food logging in English & Hindi',
      'Unlimited conversational AI Coach sessions',
      'Priority progressive overload insights',
    ],
    cta: 'Get Started',
    href: '/register',
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <PublicHeader />
      <main className="flex-1 max-w-5xl mx-auto px-4 sm:px-6 py-16 space-y-12">
        <div className="text-center max-w-2xl mx-auto space-y-3">
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">
            Generous free core. Transparent INR pricing.
          </h1>
          <p className="text-sm sm:text-base text-[var(--text-secondary)]">
            Every core fitness, nutrition, body tracking, and export feature is free. Optional AI usage limits only apply where live OpenAI API costs occur.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {TIERS.map((tier) => (
            <div
              key={tier.name}
              className={`rounded-2xl border p-7 flex flex-col justify-between space-y-6 ${
                tier.highlight
                  ? 'border-[var(--accent)]/50 bg-[var(--bg-surface)]'
                  : 'border-[var(--border-subtle)] bg-[var(--bg-surface)]'
              }`}
            >
              <div className="space-y-4">
                <div>
                  <h2 className="text-lg font-bold">{tier.name}</h2>
                  <div className="flex items-baseline gap-2 mt-2">
                    <span className="text-4xl font-bold tabular-nums">{tier.price}</span>
                    <span className="text-xs text-[var(--text-muted)]">{tier.period}</span>
                  </div>
                </div>
                <ul className="space-y-2.5 text-sm text-[var(--text-secondary)]">
                  {tier.features.map((f) => (
                    <li key={f} className="flex items-start gap-2">
                      <CheckCircle2 className="h-4 w-4 text-[var(--accent)] shrink-0 mt-0.5" />
                      <span>{f}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href={tier.href}
                className={`w-full text-center py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                  tier.highlight
                    ? 'bg-[var(--accent)] text-[var(--accent-foreground)]'
                    : 'bg-[var(--bg-elevated)] text-[var(--text-primary)] border border-[var(--border-strong)]'
                }`}
              >
                {tier.cta}
              </Link>
            </div>
          ))}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
