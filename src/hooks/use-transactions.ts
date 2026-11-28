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
        mutation.options.mutationKey?.[2] === transactionId,
    }) > 0
  );
}

export function useTransactionLock(
  transactionId: string,
  unlocking: boolean,
  readPassword: () => string,
) {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ['transactions', unlocking ? 'unlock' : 'lock', transactionId],
    // Read the password only when submitting; never retain it as mutation variables.
    mutationFn: () =>
      unlocking
        ? unlockTransaction({ transactionId, password: readPassword() })
        : lockTransaction({ transactionId }),
    gcTime: 0,
    retry: false,
    onSuccess: async () => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['dashboard'] }),
        client.invalidateQueries({ queryKey: ['transactions'] }),
      ]);
      toast.success(
        unlocking
          ? 'Transaction unlocked successfully.'
          : 'Transaction locked successfully.',
      );
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}

export function useTransactionMatch(transactionId: string) {
  const client = useQueryClient();
  return useMutation({
    mutationKey: ['transactions', 'match', transactionId],
    mutationFn: (isMatched: boolean) =>
      matchTransaction({ transactionId, isMatched }),
    retry: false,
    onSuccess: async (_data, isMatched) => {
      await Promise.all([
        client.invalidateQueries({ queryKey: ['dashboard'] }),
        client.invalidateQueries({ queryKey: ['transactions'] }),
      ]);
      toast.success(
        isMatched ? 'Transaction matched.' : 'Transaction unmatched.',
      );
    },
    onError: (error) => toast.error(getErrorMessage(error)),
  });
}
