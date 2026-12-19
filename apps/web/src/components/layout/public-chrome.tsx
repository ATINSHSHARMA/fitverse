import Link from 'next/link';
import { Flame } from 'lucide-react';

export function PublicHeader() {
  return (
    <header className="border-b border-[var(--border-subtle)] glass-panel sticky top-0 z-30">
      <div className="max-w-6xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-2.5 shrink-0">
          <div className="h-9 w-9 rounded-xl bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center">
            <Flame className="h-5 w-5" />
          </div>
          <span className="font-bold text-lg tracking-tight">FITVERSE</span>
        </Link>

        <nav className="hidden md:flex items-center gap-5 text-sm text-[var(--text-secondary)]">
          <Link href="/features" className="hover:text-[var(--text-primary)] transition-colors">
            Features
          </Link>
          <Link href="/pricing" className="hover:text-[var(--text-primary)] transition-colors">
            Pricing
          </Link>
          <Link href="/faq" className="hover:text-[var(--text-primary)] transition-colors">
            FAQ
          </Link>
          <Link href="/privacy" className="hover:text-[var(--text-primary)] transition-colors">
            Privacy
          </Link>
          <Link href="/terms" className="hover:text-[var(--text-primary)] transition-colors">
            Terms
          </Link>
        </nav>

        <div className="flex items-center gap-2.5">
          <Link
            href="/login"
            className="px-3.5 py-2 rounded-xl text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-elevated)] transition-colors"
          >
            Sign in
          </Link>
          <Link
            href="/register"
            className="px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--accent)] text-[var(--accent-foreground)] hover:bg-[var(--accent-hover)] transition-colors"
          >
            Get Started
          </Link>
        </div>
      </div>
    </header>
  );
}

export function PublicFooter() {
  return (
    <footer className="border-t border-[var(--border-subtle)] py-10 px-4 sm:px-6 text-xs text-[var(--text-muted)]">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="space-y-1 text-center sm:text-left">
          <p className="font-semibold text-[var(--text-secondary)]">
            FITVERSE — Your Body. Your Data. Your Transformation.
          </p>
          <p>
            Wellness metrics, BMI categories, and AI estimates are informational fitness tools and do not constitute medical diagnosis or treatment.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/features" className="hover:text-[var(--text-primary)]">Features</Link>
          <Link href="/pricing" className="hover:text-[var(--text-primary)]">Pricing</Link>
          <Link href="/faq" className="hover:text-[var(--text-primary)]">FAQ</Link>
          <Link href="/privacy" className="hover:text-[var(--text-primary)]">Privacy Policy</Link>
          <Link href="/terms" className="hover:text-[var(--text-primary)]">Terms</Link>
        </div>
      </div>
    </footer>
  );
}
