import type { QueryClient } from '@tanstack/react-query';

import { AUTH_QUERY_KEY } from '@/constants/auth';
import type { Admin } from '@/types/auth';

export function setSession(client: QueryClient, admin: Admin | null): void {
  // Cancel in-flight reads before replacing identity, so stale responses cannot restore it.
  void client.cancelQueries();
  client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'auth' });
  client.getMutationCache().clear();
  client.setQueryData<Admin | null>(AUTH_QUERY_KEY, admin);
}
