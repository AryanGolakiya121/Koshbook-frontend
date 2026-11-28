'use client';
import { useQuery } from '@tanstack/react-query';
import { getDashboardSummary } from '@/services/dashboard';
import type { DashboardFilters } from '@/types/dashboard';
export function useDashboardSummary(filters: DashboardFilters) {
  return useQuery({
    queryKey: ['dashboard', 'summary', filters],
    queryFn: ({ signal }) => getDashboardSummary(filters, signal),
  });
}
