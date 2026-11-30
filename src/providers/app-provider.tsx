'use client';

import { useEffect, useState, type ReactNode } from 'react';
import {
  MutationCache,
  QueryCache,
  QueryClient,
  QueryClientProvider,
} from '@tanstack/react-query';
import { ThemeProvider, useTheme } from 'next-themes';
import { Toaster, toast } from 'sonner';

import { AUTH_QUERY_KEY, LOGIN_MUTATION_KEY } from '@/constants/auth';
import { ApiError, isUnauthorized } from '@/lib/api-error';
import {
  recheckSession,
  SESSION_EVENT_KEY,
  sessionRevision,
  setSession,
} from '@/lib/auth-cache';
import type { Admin } from '@/types/auth';

function Notifications() {
  const { resolvedTheme } = useTheme();
  return (
    <Toaster
      theme={resolvedTheme === 'dark' ? 'dark' : 'light'}
      position="top-right"
      richColors
      closeButton
    />
  );
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [client] = useState(() => {
    const mutationRevisions = new WeakMap<object, number>();
    function handleSessionError(error: unknown) {
      if (!isUnauthorized(error)) return;
      const hadSession = Boolean(
        queryClient.getQueryData<Admin | null>(AUTH_QUERY_KEY),
      );
      setSession(queryClient, null, hadSession);
      if (hadSession)
        toast.error('Your session has ended. Please sign in again.', {
          id: 'session-expired',
        });
    }
    const queryClient = new QueryClient({
      queryCache: new QueryCache({ onError: handleSessionError }),
      mutationCache: new MutationCache({
        onMutate: (_variables, mutation) => {
          mutationRevisions.set(mutation, sessionRevision(queryClient));
        },
        onError: (error, _variables, _context, mutation) => {
          if (
            mutation.options.mutationKey?.[0] !== 'auth' &&
            mutationRevisions.get(mutation) !== sessionRevision(queryClient)
          )
            return;
          // This endpoint uses 401 for a wrong confirmation password as well as session expiry.
          if (
            mutation.options.mutationKey?.[0] === 'transactions' &&
            mutation.options.mutationKey?.[1] === 'unlock' &&
            error instanceof ApiError &&
            error.status === 401 &&
            error.message === 'Invalid admin password'
          )
            return;
          if (mutation.options.mutationKey?.[1] !== LOGIN_MUTATION_KEY[1])
            handleSessionError(error);
        },
      }),
      defaultOptions: {
        queries: {
          networkMode: 'always',
          staleTime: 30_000,
          retry: (count, error) => !isUnauthorized(error) && count < 1,
        },
        mutations: { retry: false, networkMode: 'always' },
      },
    });
    return queryClient;
  });

  useEffect(() => {
    function receive(message: unknown) {
      if (
        typeof message !== 'object' ||
        message === null ||
        !('kind' in message)
      )
        return;
      if (message.kind === 'ended') setSession(client, null, false);
      else if (message.kind === 'changed') recheckSession(client);
    }
    const channel =
      typeof BroadcastChannel !== 'undefined'
        ? new BroadcastChannel(SESSION_EVENT_KEY)
        : null;
    if (channel)
      channel.onmessage = (event: MessageEvent<unknown>) => receive(event.data);
    function storage(event: StorageEvent) {
      if (event.key !== SESSION_EVENT_KEY || !event.newValue) return;
      try {
        receive(JSON.parse(event.newValue));
      } catch {
        /* Ignore unrelated/malformed notifications. */
      }
    }
    function restore(event: PageTransitionEvent) {
      if (event.persisted) recheckSession(client);
    }
    window.addEventListener('storage', storage);
    window.addEventListener('pageshow', restore);
    return () => {
      channel?.close();
      window.removeEventListener('storage', storage);
      window.removeEventListener('pageshow', restore);
    };
  }, [client]);

  return (
    <ThemeProvider
      attribute="class"
      defaultTheme="system"
      enableSystem
      disableTransitionOnChange
    >
      <QueryClientProvider client={client}>
        {children}
        <Notifications />
      </QueryClientProvider>
    </ThemeProvider>
  );
}
