import {
  lockTransactionSchema,
  unlockTransactionSchema,
  matchTransactionSchema,
  deleteTransactionIdSchema,
} from '@/validations/transaction';
import { ApiError } from '@/lib/api-error';
import { api } from '@/lib/api';
import type { ApiResponse } from '@/types/auth';
import type {
  AddTransactionRequest,
  TransactionIdRequest,
  UnlockTransactionRequest,
  MatchTransactionRequest,
  MatchTransactionResult,
  UpdateTransactionRequest,
  TransactionBankOption,
  TransactionList,
  TransactionListRequest,
} from '@/types/transaction';

export async function listTransactions(
  request: TransactionListRequest,
  signal: AbortSignal,
): Promise<TransactionList> {
  // The existing Express app mounts this router under singular /transaction.
  const { data } = await api.post<ApiResponse<TransactionList>>(
    '/transaction/list',
    {
      ...Object.fromEntries(
        Object.entries(request).filter(
          ([, value]) => value !== '' && value !== undefined,
        ),
      ),
      page: String(request.page),
      limit: String(request.limit),
    },
    { signal },
  );
  return data.data;
}

export async function listTransactionBanks(
  signal: AbortSignal,
): Promise<TransactionBankOption[]> {
  const { data } = await api.get<ApiResponse<TransactionBankOption[]>>(
    '/bank/list',
    { signal },
  );
  return data.data;
}

export async function addTransaction(
  request: AddTransactionRequest,
): Promise<void> {
  const { description, ...fields } = request;
  // Blank descriptions must be omitted: the backend validates 10–400 characters when supplied.
  await api.post('/transaction/add', {
    ...fields,
    ...(description?.trim() ? { description: description.trim() } : {}),
  });
}

export async function updateTransaction(
  request: UpdateTransactionRequest,
): Promise<void> {
  await api.patch('/transaction/update', request);
}

export async function deleteTransaction(transactionId: string): Promise<void> {
  const { error } = deleteTransactionIdSchema.validate(transactionId);
  if (error) throw new ApiError(error.message, null);
  await api.delete(`/transaction/delete/${transactionId}`);
}

export async function lockTransaction(
  request: TransactionIdRequest,
): Promise<void> {
  const { error } = lockTransactionSchema.validate(request);
  if (error) throw new ApiError(error.message, null);
  await api.patch('/transaction/lock/', request);
}
export async function unlockTransaction(
  request: UnlockTransactionRequest,
): Promise<void> {
  const { error } = unlockTransactionSchema.validate(request);
  if (error) throw new ApiError(error.message, null);
  await api.post('/transaction/unlock', request);
}
export async function matchTransaction(
  request: MatchTransactionRequest,
): Promise<MatchTransactionResult | null> {
  const { error } = matchTransactionSchema.validate(request);
  if (error) throw new ApiError(error.message, null);
  const { data } = await api.patch<ApiResponse<MatchTransactionResult | null>>(
    '/transaction/match',
    request,
  );
  return data.data ?? null;
}
