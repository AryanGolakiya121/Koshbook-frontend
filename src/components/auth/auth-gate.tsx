'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle, WifiOff } from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { getErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';

type AuthGateProps = {
  children: ReactNode;
  access?: 'guest' | 'admin';
};

export function AuthGate({ children, access = 'admin' }: AuthGateProps) {
  const router = useRouter();

  const {
    isAuthenticated,
    isInitialized,
    isFetching,
    isError,
    error,
    refetch,
  } = useAuth();

  const shouldRedirect = isInitialized && (access === 'guest' ? isAuthenticated : !isAuthenticated);

  useEffect(() => {
    if (shouldRedirect) {
      router.replace(access === 'guest' ? '/dashboard' : '/login');
    }
  }, [shouldRedirect, access, router]);

  // Session verification failed
  if (isError) {
    return (
      <div
        className="mx-auto flex min-h-105 max-w-sm flex-col items-center justify-center gap-4 px-6 text-center"
        role="alert"
      >
        <WifiOff className="text-muted-foreground size-6" aria-hidden="true" />

        <h2 className="text-lg font-semibold">Unable to verify your session</h2>

        <p className="text-muted-foreground text-sm leading-6">
          {getErrorMessage(error)}
        </p>

        <Button
          variant="outline"
          disabled={isFetching}
          onClick={() => void refetch()}
        >
          {isFetching ? 'Checking...' : 'Try again'}
        </Button>
      </div>
    );
  }

  // Initial session verification or redirect
  if (!isInitialized || shouldRedirect) {
    return (
      <div
        className="text-muted-foreground flex min-h-105 items-center justify-center gap-3 text-sm"
        role="status"
      >
        <LoaderCircle
          className="size-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />

        {shouldRedirect ? 'Redirecting…' : 'Checking your session…'}
      </div>
    );
  }

  return children;
}
