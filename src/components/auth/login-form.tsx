'use client';

import { useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { joiResolver } from '@hookform/resolvers/joi';
import { Eye, EyeOff, LoaderCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useLogin } from '@/hooks/use-auth';
import { loginSchema } from '@/validations/auth';
import { getErrorMessage } from '@/lib/api-error';
import type { LoginCredentials } from '@/types/auth';

export function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);
  const submissionLock = useRef(false);
  const login = useLogin();
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginCredentials>({
    resolver: joiResolver(loginSchema, { abortEarly: false }),
    defaultValues: { email: '', password: '' },
  });
  const busy = isSubmitting || login.isPending;

  async function onSubmit(credentials: LoginCredentials) {
    if (submissionLock.current) return;
    submissionLock.current = true;
    try {
      await login.mutateAsync(credentials);
    } catch {
      /* Error is shown inline and announced by the mutation's toast. */
    } finally {
      submissionLock.current = false;
    }
  }

  return (
    <form
      onSubmit={(event) => void handleSubmit(onSubmit)(event)}
      noValidate
      aria-busy={busy}
      className="mt-8"
    >
      <div>
        <label htmlFor="email" className="mb-2 block text-sm font-medium">
          Email address
        </label>
        <Input
          id="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          placeholder="you@company.com"
          readOnly={busy}
          aria-invalid={Boolean(errors.email)}
          aria-describedby="email-error"
          {...register('email')}
        />
        <p
          id="email-error"
          className="text-destructive min-h-12 pt-1.5 text-sm"
          aria-live="polite"
        >
          {errors.email?.message}
        </p>
      </div>
      <div className="mt-3">
        <label htmlFor="password" className="mb-2 block text-sm font-medium">
          Password
        </label>
        <div className="relative">
          <Input
            id="password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            className="pr-12"
            readOnly={busy}
            aria-invalid={Boolean(errors.password)}
            aria-describedby="password-error"
            {...register('password')}
          />
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground absolute top-0.5 right-0.5"
            aria-label={showPassword ? 'Hide password' : 'Show password'}
            aria-pressed={showPassword}
            onClick={() => setShowPassword(!showPassword)}
          >
            {showPassword ? (
              <EyeOff aria-hidden="true" />
            ) : (
              <Eye aria-hidden="true" />
            )}
          </Button>
        </div>
        <p
          id="password-error"
          className="text-destructive min-h-12 pt-1.5 text-sm"
          aria-live="polite"
        >
          {errors.password?.message}
        </p>
      </div>
      <Button type="submit" disabled={busy} className="h-12 w-full text-base">
        {busy && (
          <LoaderCircle
            className="animate-spin motion-reduce:animate-none"
            aria-hidden="true"
          />
        )}
        {busy ? 'Signing in…' : 'Sign in'}
      </Button>
      <div className="min-h-20 pt-4" aria-live="polite">
        {login.isError && (
          <p className="text-destructive text-sm leading-5">
            {getErrorMessage(login.error)}
          </p>
        )}
      </div>
    </form>
  );
}
