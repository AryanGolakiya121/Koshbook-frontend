import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import type { ApiResponse } from '@/types/auth';
import type { DashboardFilters, DashboardSummary } from '@/types/dashboard';
import { dashboardFiltersSchema } from '@/validations/dashboard';
export async function getDashboardSummary(
  filters: DashboardFilters,
  signal: AbortSignal,
): Promise<DashboardSummary> {
  const { error } = dashboardFiltersSchema.validate(filters);
  if (error) throw new ApiError(error.message, null);
  const { data } = await api.get<ApiResponse<DashboardSummary>>(
    '/dashboard/summary',
    {
      params: Object.fromEntries(
        Object.entries(filters).filter(([, value]) => value !== ''),
      ),
      signal,
    },
  );
  return data.data;
}
