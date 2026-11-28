'use client';

import { useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, LoaderCircle, LogOut, UserRound } from 'lucide-react';
import { AUTH_QUERY_KEY } from '@/constants/auth';
import { useLogout } from '@/hooks/use-auth';
import { getProfile } from '@/services/auth';
import type { Admin } from '@/types/auth';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';

export function AdminMenu() {
  const { data: admin } = useQuery<Admin | null>({
    queryKey: AUTH_QUERY_KEY,
    queryFn: ({ signal }) => getProfile(signal),
    enabled: false,
  });
  const logout = useLogout();
  const lock = useRef(false);

  async function signOut() {
    if (lock.current) return;
    lock.current = true;
    try {
      await logout.mutateAsync();
    } catch {
      /* The existing logout hook reports failures without clearing the session. */
    } finally {
      lock.current = false;
    }
  }

  if (!admin) return null;
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="gap-2 px-2 sm:gap-3"
          aria-label={
            logout.isPending ? 'Signing out' : 'Open admin profile menu'
          }
          disabled={logout.isPending}
        >
          <span className="bg-primary/10 text-primary flex size-8 shrink-0 items-center justify-center rounded-full">
            {logout.isPending ? (
              <LoaderCircle
                className="animate-spin motion-reduce:animate-none"
                aria-hidden="true"
              />
            ) : (
              <UserRound className="size-4" aria-hidden="true" />
            )}
          </span>
          <span className="hidden max-w-40 truncate text-sm md:block">
            Administrator
          </span>
          <ChevronDown
            className="text-muted-foreground hidden size-3.5 sm:block"
            aria-hidden="true"
          />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end">
        <DropdownMenuLabel className="px-3 py-3 font-normal">
          <p className="text-sm font-semibold">Administrator</p>
          <p className="text-muted-foreground mt-1 text-sm break-all">
            {admin.email}
          </p>
          <p className="text-muted-foreground mt-3 text-xs">
            Account status{' '}
            <span className="text-foreground ml-2 font-medium capitalize">
              {admin.status}
            </span>
          </p>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={logout.isPending}
          onSelect={() => void signOut()}
        >
          <LogOut aria-hidden="true" />
          Sign out
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
