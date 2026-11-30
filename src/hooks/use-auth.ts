'use client';

import { useRef } from 'react';
import {
  CancelledError,
  isCancelledError,
  useIsMutating,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { AUTH_QUERY_KEY, LOGIN_MUTATION_KEY } from '@/constants/auth';
import { getErrorMessage, isUnauthorized } from '@/lib/api-error';
import {
  advanceSession,
  sessionRevision,
  recheckSession,
  setSession,
} from '@/lib/auth-cache';
import * as auth from '@/services/auth';
import type { Admin, LoginCredentials } from '@/types/auth';

const sessionStaleTime = 5 * 60 * 1000;
export function useProfile() {
  const changingSession = useIsMutating({ mutationKey: ['auth'] }) > 0;
  return useQuery<Admin | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: ({ signal }) => auth.getProfile(signal),
    enabled: !changingSession,
    staleTime: sessionStaleTime,
    gcTime: 30 * 60 * 1000,
    retry: false,
    refetchOnMount: true,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchInterval: false,
  });
}
export function useAuth() {
  const profile = useProfile();
  // Unknown, stale/refetching and failed verification never render guarded content.
  const isInitialized =
    profile.data !== undefined && !profile.isFetching && !profile.isError;
  return {
    admin: isInitialized ? (profile.data ?? null) : null,
    isAuthenticated: isInitialized && profile.data?.status === 'active',
    isInitialized,
    isFetching: profile.isFetching,
    isError: profile.isError,
    error: profile.error,
    refetch: profile.refetch,
  };
}
export function useLogin() {
  const client = useQueryClient();
  const attempt = useRef(0);
  return useMutation({
    mutationKey: LOGIN_MUTATION_KEY,
    retry: false,
    gcTime: 0,
    onMutate: () => {
      attempt.current = advanceSession(client);
    },
    mutationFn: async (credentials: LoginCredentials) => {
      const revision = attempt.current;
      await auth.login(credentials);
      if (sessionRevision(client) !== revision) throw new CancelledError();
      // Use the shared query so verification is deduplicated and failures remain unknown.
      const admin = await client.fetchQuery({
        queryKey: AUTH_QUERY_KEY,
        queryFn: ({ signal }) => auth.getProfile(signal),
        staleTime: 0,
        retry: false,
      });
      return { admin, revision };
    },
    onSuccess: ({ admin, revision }) => {
      if (sessionRevision(client) !== revision) return;
      setSession(client, admin);
      toast.success('You’re signed in.');
    },
    onError: (error) => {
      if (isCancelledError(error)) {
        recheckSession(client);
        return;
      }
      if (sessionRevision(client) === attempt.current || isUnauthorized(error))
        toast.error(getErrorMessage(error));
    },
  });
}
export function useLogout() {
  const client = useQueryClient();
  const attempt = useRef(0);
  return useMutation({
    mutationKey: ['auth', 'logout'],
    retry: false,
    gcTime: 0,
    onMutate: () => {
      attempt.current = advanceSession(client);
    },
    mutationFn: auth.logout,
    onSuccess: () => {
      if (sessionRevision(client) !== attempt.current) {
        recheckSession(client);
        return;
      }
      setSession(client, null);
      toast.success('You’re signed out.');
    },
    onError: (error) => {
      if (!isUnauthorized(error)) toast.error(getErrorMessage(error));
    },
  });
}
