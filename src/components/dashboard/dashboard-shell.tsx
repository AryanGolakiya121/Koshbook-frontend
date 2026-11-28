'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  ChevronRight,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { Sidebar } from '@/components/dashboard/sidebar';
import { AdminMenu } from '@/components/dashboard/admin-menu';
import { ThemeToggle } from '@/components/theme-toggle';
import { Button } from '@/components/ui/button';
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet';
import { DASHBOARD_NAVIGATION } from '@/constants/navigation';
import { cn } from '@/lib/utils';

export function DashboardShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const desktopToggle = useRef<HTMLButtonElement>(null);
  const segments = pathname.split('/').filter(Boolean);

  useEffect(() => {
    const desktop = window.matchMedia('(min-width: 1024px)');
    function closeOnDesktop(event: MediaQueryListEvent) {
      if (event.matches) setMobileOpen(false);
    }
    desktop.addEventListener('change', closeOnDesktop);
    return () => desktop.removeEventListener('change', closeOnDesktop);
  }, []);

  return (
    <div className="bg-muted/25 flex h-dvh min-w-0 overflow-hidden">
      <a
        href="#dashboard-content"
        className="bg-background focus-visible:ring-ring sr-only fixed top-3 left-3 z-60 rounded-md p-3 focus:not-sr-only focus:outline-none focus-visible:ring-2"
      >
        Skip to content
      </a>
      <aside
        id="desktop-sidebar"
        aria-label="Workspace sidebar"
        className={cn(
          'bg-background hidden h-full shrink-0 border-r lg:block',
          collapsed ? 'w-20' : 'w-64',
        )}
      >
        <Sidebar collapsed={collapsed} pathname={pathname} />
      </aside>
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="bg-background flex h-18 shrink-0 items-center gap-2 border-b px-3 sm:gap-4 sm:px-6">
          <Button
            ref={desktopToggle}
            variant="ghost"
            size="icon"
            className="hidden lg:inline-flex"
            aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-controls="desktop-sidebar"
            aria-expanded={!collapsed}
            onClick={() => setCollapsed(!collapsed)}
          >
            {collapsed ? (
              <PanelLeftOpen className="size-4.5" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="size-4.5" aria-hidden="true" />
            )}
          </Button>
          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="size-5" aria-hidden="true" />
              </Button>
            </SheetTrigger>
            <SheetContent
              onCloseAutoFocus={(event) => {
                if (window.matchMedia('(min-width: 1024px)').matches) {
                  event.preventDefault();
                  desktopToggle.current?.focus();
                }
              }}
            >
              <SheetTitle className="sr-only">Workspace navigation</SheetTitle>
              <SheetDescription className="sr-only">
                Navigate Koshbook. Upcoming modules are not available yet.
              </SheetDescription>
              <Sidebar
                pathname={pathname}
                onNavigate={() => setMobileOpen(false)}
              />
            </SheetContent>
          </Sheet>
          <nav
            aria-label="Breadcrumb"
            className="min-w-0 flex-1 overflow-hidden"
          >
            <ol className="flex items-center gap-2 text-sm">
              <li className="text-muted-foreground hidden shrink-0 sm:block">
                Workspace
              </li>
              {segments.map((segment, index) => {
                const href = `/${segments.slice(0, index + 1).join('/')}`;
                const label =
                  DASHBOARD_NAVIGATION.find((item) => item.href === href)
                    ?.label ?? segment.replaceAll('-', ' ');
                const last = index === segments.length - 1;
                return (
                  <li key={href} className="flex min-w-0 items-center gap-2">
                    <ChevronRight
                      className={cn(
                        'text-muted-foreground size-3.5 shrink-0',
                        index === 0 && 'hidden sm:block',
                      )}
                      aria-hidden="true"
                    />
                    {last ? (
                      <span
                        aria-current="page"
                        className="truncate font-medium capitalize"
                      >
                        {label}
                      </span>
                    ) : (
                      <Link
                        href={href}
                        className="text-muted-foreground focus-visible:ring-ring hover:text-foreground truncate rounded-sm capitalize focus-visible:ring-2 focus-visible:outline-none"
                      >
                        {label}
                      </Link>
                    )}
                  </li>
                );
              })}
            </ol>
          </nav>
          <div className="flex shrink-0 items-center gap-1 sm:gap-3">
            <ThemeToggle />
            <span className="bg-border mx-1 h-6 w-px" aria-hidden="true" />
            <AdminMenu />
          </div>
        </header>
        <main
          id="dashboard-content"
          tabIndex={-1}
          className="min-h-0 min-w-0 flex-1 overflow-y-auto overscroll-contain p-5 outline-none sm:p-8"
        >
          <div className="mx-auto w-full max-w-7xl">{children}</div>
        </main>
      </div>
    </div>
  );
}
