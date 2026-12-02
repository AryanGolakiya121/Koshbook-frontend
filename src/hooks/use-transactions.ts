'use client';

import {
  keepPreviousData,
  useMutation,
  useIsMutating,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import {
  addTransaction,
  lockTransaction,
  unlockTransaction,
  matchTransaction,
  deleteTransaction,
  updateTransaction,
  listTransactions,
  listTransactionBanks,
} from '@/services/transactions';
import type { TransactionListRequest } from '@/types/transaction';
import { toast } from 'sonner';
import { getErrorMessage } from '@/lib/api-error';

export function useTransactions(request: TransactionListRequest) {
  return useQuery({
    queryKey: ['transactions', request],
    queryFn: ({ signal }) => listTransactions(request, signal),
    placeholderData: keepPreviousData,
  });
}

export function useTransactionBanks() {
  return useQuery({
    queryKey: ['banks', 'filter-options'],
    queryFn: ({ signal }) => listTransactionBanks(signal),
    staleTime: 300_000,
  });
}

export function useAddTransaction() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ['transactions', 'add'],
    mutationFn: addTransaction,
    retry: false,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['dashboard'] });
      void client.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Transaction added successfully.');
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useUpdateTransaction() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ['transactions', 'update'],
    mutationFn: updateTransaction,
    retry: false,
    onSuccess: () => {
      void client.invalidateQueries({ queryKey: ['dashboard'] });
      void client.invalidateQueries({ queryKey: ['transactions'] });
      toast.success('Transaction updated successfully.');
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useDeleteTransaction() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ['transactions', 'delete'],
    mutationFn: deleteTransaction,
    retry: false,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['dashboard'] }),
        client.invalidateQueries({ queryKey: ['transactions'] }),
      ]);
      toast.success('Transaction deleted successfully.');
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useTransactionStatusPending(transactionId: string) {
  return (
    useIsMutating({
      predicate: (mutation) =>
        mutation.options.mutationKey?.[0] === 'transactions' &&
        (mutation.options.mutationKey?.[2] === transactionId ||
          (Array.isArray(mutation.options.mutationKey?.[2]) &&
            mutation.options.mutationKey[2].includes(transactionId)) ||
          (mutation.options.mutationKey?.[1] === 'match' &&
            typeof mutation.state.variables === 'object' &&
            mutation.state.variables !== null &&
            'transactionIds' in mutation.state.variables &&
            Array.isArray(mutation.state.variables.transactionIds) &&
            mutation.state.variables.transactionIds.includes(transactionId))),
    }) > 0
  );
}

export function useTransactionLock(
  transactionIds: string[],
  unlocking: boolean,
  readPassword: () => string,
) {
  const client = useQueryClient();
  return useMutation({
    mutationKey: [
      'transactions',
      unlocking ? 'unlock' : 'lock',
      transactionIds,
    ],
    // Read the password only when submitting; never retain it as mutation variables.
    mutationFn: () =>
      unlocking
        ? unlockTransaction({ transactionIds, password: readPassword() })
        : lockTransaction({ transactionIds }),
    gcTime: 0,
    retry: false,
    onSuccess: async (message) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['dashboard'] }),
        client.invalidateQueries({ queryKey: ['transactions'] }),
        client.invalidateQueries({ queryKey: ['banks'] }),
      ]);
      toast.success(message, {
        description: 'The latest transaction statuses have been refreshed.',
      });
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useTransactionMatch() {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ['transactions', 'match'],
    mutationFn: matchTransaction,
    retry: false,
    onSuccess: async (result) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['dashboard'] }),
        client.invalidateQueries({ queryKey: ['transactions'] }),
        client.invalidateQueries({ queryKey: ['banks'] }),
      ]);
      const counts = [
        [result?.modifiedCount, 'updated'],
        [result?.matchedCount, 'eligible'],
        [result?.skippedCount, 'skipped'],
        [result?.requestedCount, 'requested'],
      ]
        .filter(
          ([count]) =>
            typeof count === 'number' && Number.isInteger(count) && count >= 0,
        )
        .map(([count, label]) => `${count} ${label}`);
      if (counts.length) {
        const message = counts.join(' · ');
        if (typeof result?.skippedCount === 'number' && result.skippedCount > 0)
          toast.warning(message);
        else toast.success(message);
      } else {
        toast.success(
          'Match status request completed. The latest transaction statuses have been refreshed.',
        );
      }
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}
