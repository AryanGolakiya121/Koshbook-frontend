import type { ReactNode } from 'react';
import { AuthGate } from '@/components/auth/auth-gate';
import { DashboardShell } from '@/components/dashboard/dashboard-shell';

export default function ProtectedLayout({ children }: { children: ReactNode }) {
  return (
    <AuthGate>
      <DashboardShell>
        {children}
        </DashboardShell>
    </AuthGate>
  );
}
