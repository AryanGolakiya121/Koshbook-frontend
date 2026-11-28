'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';

import { AUTH_QUERY_KEY, LOGIN_MUTATION_KEY } from '@/constants/auth';
import { getErrorMessage, isUnauthorized } from '@/lib/api-error';
import { setSession } from '@/lib/auth-cache';
import * as auth from '@/services/auth';
import type { Admin, LoginCredentials } from '@/types/auth';

export function useProfile() {
  return useQuery<Admin | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: ({ signal }) => auth.getProfile(signal),
    staleTime: 0,
    retry: false,
    refetchOnMount: 'always',
    refetchOnWindowFocus: 'always',
    refetchOnReconnect: 'always',
    refetchInterval: (query) => (query.state.data ? 60_000 : false),
  });
}

export function useLogin() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: LOGIN_MUTATION_KEY,
    onMutate: () => client.cancelQueries({ queryKey: AUTH_QUERY_KEY }),
    mutationFn: async (credentials: LoginCredentials) => {
      await auth.login(credentials);
      // Never grant access based on the login response alone.
      return auth.getProfile();
    },
    onSuccess: (admin) => {
      setSession(client, admin);
      toast.success('You’re signed in.');
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useLogout() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ['auth', 'logout'],
    mutationFn: auth.logout,
    onSuccess: () => {
      setSession(client, null);
      toast.success('You’re signed out.');
    },
    onError: (error) => {
      // A 401 already ended the session through the centralized cache handler.
      if (!isUnauthorized(error)) toast.error(getErrorMessage(error));
    },
  });
}
