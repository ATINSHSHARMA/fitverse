'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Flame, Lock, Mail, User, ArrowRight } from 'lucide-react';
import { toast } from 'sonner';
import { createClient } from '@/lib/supabase/client';
import { isSupabaseConfigured } from '@/lib/supabase/env';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';

export default function RegisterPage() {
  const router = useRouter();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const configured = isSupabaseConfigured();

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!configured) {
      toast.error('Supabase keys are missing. Add them to .env.local first.');
      return;
    }
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters.');
      return;
    }
    setLoading(true);
    try {
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: email.trim(),
        password,
        options: {
          data: { full_name: fullName.trim() },
          emailRedirectTo: `${window.location.origin}/auth/callback`,
        },
      });
      if (error) {
        toast.error(error.message);
        return;
      }
      if (data.session) {
        toast.success('Account created! Let’s personalize your plan.');
        router.push('/onboarding');
        router.refresh();
      } else {
        toast.success('Check your email to confirm your account, then sign in.');
        router.push('/login');
      }
    } catch {
      toast.error('Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSignUp = async () => {
    if (!configured) {
      toast.error('Supabase keys are missing.');
      return;
    }
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) toast.error(error.message);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg-canvas)]">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-col items-center text-center">
          <Link href="/" className="flex items-center gap-2.5 mb-3">
            <div className="h-11 w-11 rounded-2xl bg-[var(--accent)] text-[var(--accent-foreground)] flex items-center justify-center shadow-lg">
              <Flame className="h-6 w-6" />
            </div>
            <span className="text-2xl font-bold tracking-tight">FITVERSE</span>
          </Link>
          <p className="text-sm text-[var(--text-secondary)]">
            Start tracking workouts, Indian meals, and body progress
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Create your FITVERSE account</CardTitle>
            <CardDescription>Free to start. Your data stays private under RLS.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleRegister} className="space-y-3.5">
              <div className="space-y-1.5">
                <label htmlFor="fullName" className="text-xs font-medium text-[var(--text-secondary)]">
                  Full name
                </label>
                <div className="relative">
                  <User className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
                  <Input
                    id="fullName"
                    required
                    placeholder="Aarav Sharma"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-email" className="text-xs font-medium text-[var(--text-secondary)]">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
                  <Input
                    id="reg-email"
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-password" className="text-xs font-medium text-[var(--text-secondary)]">
                  Password (min 8 characters)
                </label>
                <div className="relative">
                  <Lock className="h-4 w-4 text-[var(--text-muted)] absolute left-3.5 top-3" />
                  <Input
                    id="reg-password"
                    type="password"
                    required
                    minLength={8}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10"
                  />
                </div>
              </div>

              <Button type="submit" className="w-full" disabled={loading}>
                {loading ? 'Creating account...' : 'Create Account'}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </form>

            <div className="relative py-1">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-[var(--border-subtle)]" />
              </div>
              <div className="relative flex justify-center text-[11px] uppercase">
                <span className="bg-[var(--bg-surface)] px-2 text-[var(--text-muted)]">Or</span>
              </div>
            </div>

            <Button type="button" variant="secondary" className="w-full" onClick={handleGoogleSignUp}>
              Continue with Google
            </Button>

            <p className="text-center text-xs text-[var(--text-secondary)] pt-2">
              Already have an account?{' '}
              <Link href="/login" className="text-[var(--accent)] font-medium hover:underline">
                Sign in
              </Link>
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
