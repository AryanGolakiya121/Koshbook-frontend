'use client';

import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryClient,
} from '@tanstack/react-query';
import { toast } from 'sonner';
import { getBankSummary, saveBank, changeBankStatus } from '@/services/banks';
import { getErrorMessage } from '@/lib/api-error';
import type { BankSummaryRequest } from '@/types/bank';

// Refresh summary, active bank options and cached historical transaction labels.
async function refreshBanks(client: QueryClient) {
  await Promise.all([
    client.invalidateQueries({ queryKey: ['dashboard'] }),
    client.invalidateQueries({ queryKey: ['banks'] }),
    client.invalidateQueries({ queryKey: ['transactions'] }),
  ]);
}
export function useBankSummary(request: BankSummaryRequest) {
  return useQuery({
    queryKey: ['banks', 'summary', request],
    queryFn: ({ signal }) => getBankSummary(request, signal),
    placeholderData: keepPreviousData,
  });
}
export function useSaveBank() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ['banks', 'save'],
    mutationFn: saveBank,
    retry: false,
    onSuccess: async (_data, request) => {
      await refreshBanks(client);
      toast.success(
        'bankId' in request
          ? 'Bank updated successfully.'
          : 'Bank added successfully.',
      );
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}
export function useBankStatus() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ['banks', 'status'],
    mutationFn: changeBankStatus,
    retry: false,
    onSuccess: async (_data, request) => {
      await refreshBanks(client);
      toast.success(request.isActive ? 'Bank activated.' : 'Bank deactivated.');
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}
