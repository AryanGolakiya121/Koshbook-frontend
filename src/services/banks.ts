import { api } from '@/lib/api';
import { ApiError } from '@/lib/api-error';
import type { ApiResponse } from '@/types/auth';
import type {
  BankSummary,
  BankSummaryRequest,
  AddBankRequest,
  UpdateBankRequest,
  BankStatusRequest,
} from '@/types/bank';
import {
  bankFormSchema,
  updateBankSchema,
  bankStatusSchema,
} from '@/validations/bank';

export async function getBankSummary(
  request: BankSummaryRequest,
  signal: AbortSignal,
): Promise<BankSummary> {
  const { data } = await api.get<ApiResponse<BankSummary>>('/bank/summary', {
    params: request,
    signal,
  });
  return data.data;
}
export async function saveBank(
  request: AddBankRequest | UpdateBankRequest,
): Promise<void> {
  const editing = 'bankId' in request;
  const { error } = (editing ? updateBankSchema : bankFormSchema).validate(
    request,
  );
  if (error) throw new ApiError(error.message, null);
  if (editing) await api.patch('/bank/update', request);
  else
    await api.post('/bank/add', {
      name: request.name.trim().replace(/\s+/g, ' '),
      ...(request.description?.trim()
        ? { description: request.description.trim() }
        : {}),
    });
}
export async function changeBankStatus(
  request: BankStatusRequest,
): Promise<void> {
  const { error } = bankStatusSchema.validate(request);
  if (error) throw new ApiError(error.message, null);
  await api.patch('/bank/change-status', request);
}
