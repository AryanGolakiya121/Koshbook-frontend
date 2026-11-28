'use client';

import { useState, type ReactNode } from 'react';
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
import { setSession } from '@/lib/auth-cache';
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
    function handleSessionError(error: unknown) {
      if (!isUnauthorized(error)) return;
      const hadSession = Boolean(
        queryClient.getQueryData<Admin | null>(AUTH_QUERY_KEY),
      );
      setSession(queryClient, null);
      if (hadSession)
        toast.error('Your session has ended. Please sign in again.', {
          id: 'session-expired',
        });
    }
    const queryClient = new QueryClient({
      queryCache: new QueryCache({ onError: handleSessionError }),
      mutationCache: new MutationCache({
        onError: (error, _variables, _context, mutation) => {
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
