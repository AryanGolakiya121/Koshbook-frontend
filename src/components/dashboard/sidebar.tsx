import Link from 'next/link';
import { BookOpen, ShieldCheck } from 'lucide-react';
import { DASHBOARD_NAVIGATION } from '@/constants/navigation';
import { cn } from '@/lib/utils';

export function Sidebar({
  collapsed = false,
  pathname,
  onNavigate,
}: {
  collapsed?: boolean;
  pathname: string;
  onNavigate?: () => void;
}) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <Link
        href="/dashboard"
        onClick={() => onNavigate?.()}
        aria-label="Koshbook — Go to dashboard"
        title={collapsed ? 'Koshbook' : undefined}
        className={cn(
          'flex h-18 shrink-0 items-center gap-3 border-b px-5',
          'transition-colors hover:bg-accent/50',
          'outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring',
          collapsed && 'justify-center px-0',
        )}
      >
        <span className="bg-primary text-primary-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
          <BookOpen className="size-5" strokeWidth={1.6} aria-hidden="true" />
        </span>
        <span
          className={cn(
            'text-base font-semibold tracking-tight',
            collapsed && 'sr-only',
          )}
        >
          Koshbook
        </span>
      </Link>
      <nav
        aria-label="Main navigation"
        className="min-h-0 flex-1 overflow-y-auto px-3 py-5"
      >
        <p
          className={cn(
            'text-muted-foreground mb-3 px-3 text-xs font-medium tracking-widest uppercase',
            collapsed && 'sr-only',
          )}
        >
          Workspace
        </p>
        <ul className="space-y-1">
          {DASHBOARD_NAVIGATION.map(({ label, href, icon: Icon, upcoming }) => {
            const active =
              !upcoming &&
              (pathname === href || pathname.startsWith(`${href}/`));
            const classes = cn(
              'flex min-h-11 w-full items-center gap-3 rounded-md px-3 text-sm font-medium outline-none focus-visible:ring-2 focus-visible:ring-ring',
              collapsed && 'justify-center px-0',
              active ? 'bg-primary/10 text-primary' : 'text-muted-foreground',
              !upcoming && !active && 'hover:bg-accent hover:text-foreground',
            );
            return (
              <li key={label}>
                {upcoming ? (
                  <button
                    type="button"
                    disabled
                    className={cn(classes, 'cursor-not-allowed')}
                    title={`${label} — upcoming`}
                    aria-label={`${label} — upcoming`}
                  >
                    <Icon
                      className="size-4.5 shrink-0 opacity-60"
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                    <span
                      className={cn(
                        'flex flex-1 items-center justify-between gap-2 text-left',
                        collapsed && 'sr-only',
                      )}
                    >
                      {label}
                      <span className="text-[11px] font-normal">Upcoming</span>
                    </span>
                  </button>
                ) : (
                  <Link
                    href={href}
                    onClick={() => onNavigate?.()}
                    className={classes}
                    aria-current={active ? 'page' : undefined}
                    title={collapsed ? label : undefined}
                  >
                    <Icon
                      className="size-4.5 shrink-0"
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                    <span className={cn(collapsed && 'sr-only')}>{label}</span>
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      </nav>
      <div
        className={cn(
          'text-muted-foreground flex shrink-0 items-center gap-3 border-t px-6 py-5 text-xs',
          collapsed && 'justify-center px-0',
        )}
        title="Administrator access"
      >
        <ShieldCheck className="size-4.5 shrink-0" aria-hidden="true" />
        <span className={cn(collapsed && 'sr-only')}>Administrator access</span>
      </div>
    </div>
  );
}
