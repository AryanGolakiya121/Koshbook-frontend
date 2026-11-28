'use client';

import { useEffect, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { LoaderCircle, WifiOff } from 'lucide-react';
import { useProfile } from '@/hooks/use-auth';
import { getErrorMessage } from '@/lib/api-error';
import { Button } from '@/components/ui/button';

export function AuthGate({
  children,
  access,
}: {
  children: ReactNode;
  access: 'guest' | 'admin';
}) {
  const profile = useProfile();
  const router = useRouter();
  // Verify each newly mounted gate, but keep the form mounted on background
  // focus checks so switching to a password manager does not erase input.
  const checkingOnMount =
    !profile.isFetchedAfterMount && profile.fetchStatus !== 'idle';
  const verified = profile.isSuccess && !checkingOnMount;
  const redirect =
    verified && (access === 'guest' ? Boolean(profile.data) : !profile.data);

  useEffect(() => {
    if (redirect) router.replace(access === 'guest' ? '/dashboard' : '/login');
  }, [redirect, access, router]);

  if (profile.isError && profile.fetchStatus === 'idle') {
    return (
      <div
        className="mx-auto flex min-h-105 max-w-sm flex-col items-center justify-center gap-4 px-6 text-center"
        role="alert"
      >
        <WifiOff className="text-muted-foreground size-6" aria-hidden="true" />
        <h2 className="text-lg font-semibold">Unable to verify your session</h2>
        <p className="text-muted-foreground text-sm leading-6">
          {getErrorMessage(profile.error)}
        </p>
        <Button variant="outline" onClick={() => void profile.refetch()}>
          Try again
        </Button>
      </div>
    );
  }

  if (!verified || redirect) {
    return (
      <div
        className="text-muted-foreground flex min-h-105 items-center justify-center gap-3 text-sm"
        role="status"
      >
        <LoaderCircle
          className="size-4 animate-spin motion-reduce:animate-none"
          aria-hidden="true"
        />
        Checking your session…
      </div>
    );
  }
  return children;
}
