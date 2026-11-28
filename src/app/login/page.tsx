import type { Metadata } from 'next';
import { BookOpen, LockKeyhole } from 'lucide-react';
import { AuthGate } from '@/components/auth/auth-gate';
import { LoginForm } from '@/components/auth/login-form';
import { ThemeToggle } from '@/components/theme-toggle';

export const metadata: Metadata = { title: 'Sign in · Koshbook' };

export default function LoginPage() {
  return (
    <div className="bg-muted/30 flex min-h-svh flex-col">
      <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5 sm:px-10 sm:py-7">
        <div className="flex items-center gap-3">
          <span className="bg-primary text-primary-foreground flex size-10 items-center justify-center rounded-lg">
            <BookOpen className="size-5" strokeWidth={1.6} aria-hidden="true" />
          </span>
          <span className="text-base font-semibold tracking-tight">
            Koshbook
          </span>
        </div>
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-5 py-8 sm:py-12">
        <div className="w-full max-w-110">
          <AuthGate access="guest">
            <div className="mb-7 text-center">
              <p className="text-primary mb-3 text-xs font-semibold tracking-[0.2em]">
                ADMIN WORKSPACE
              </p>
              <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
                Welcome back.
              </h1>
              <p className="text-muted-foreground mt-3 text-base">
                Sign in to your Koshbook account.
              </p>
            </div>
            <section
              aria-label="Admin sign in"
              className="bg-card rounded-xl border px-6 pt-1 pb-0 shadow-xs sm:px-9"
            >
              <LoginForm />
            </section>
            <p className="text-muted-foreground mt-6 flex items-center justify-center gap-2 text-sm">
              <LockKeyhole className="size-3.5" aria-hidden="true" />
              Authorized administrators only
            </p>
          </AuthGate>
        </div>
      </main>
      <footer className="text-muted-foreground px-5 py-6 text-center text-xs">
        Koshbook{' '}
        <span className="mx-2" aria-hidden="true">
          /
        </span>{' '}
        Administration
      </footer>
    </div>
  );
}
