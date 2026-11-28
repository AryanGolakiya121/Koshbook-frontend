'use client';

import { useId, useRef, useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { joiResolver } from '@hookform/resolvers/joi';
import { format } from 'date-fns';
import { ArrowDownLeft, ArrowUpRight, LoaderCircle, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { DatePicker } from '@/components/common/date-picker';
import { Dropdown } from '@/components/common/dropdown';
import {
  useAddTransaction,
  useUpdateTransaction,
  useTransactionBanks,
} from '@/hooks/use-transactions';
import {
  addTransactionSchema,
  updateTransactionSchema,
  getTransactionChanges,
} from '@/validations/transaction';
import { getErrorMessage } from '@/lib/api-error';
import { formatTransactionAmount } from '@/utils/transaction-format';
import type { AddTransactionRequest, Transaction } from '@/types/transaction';

function defaultValues(transaction?: Transaction): AddTransactionRequest {
  if (transaction)
    return {
      date: transaction.date.slice(0, 10),
      amount:
        formatTransactionAmount(transaction.amount)?.replace(/[₹,]/g, '') ?? '',
      type: transaction.type,
      party: transaction.party,
      bankId: transaction.bankId,
      description: transaction.description ?? '',
    };
  return {
    date: format(new Date(), 'yyyy-MM-dd'),
    amount: '',
    type: 'Credit',
    party: '',
    bankId: '',
    description: '',
  };
}

export function TransactionDialog({
  transaction,
  onClose,
}: {
  transaction?: Transaction;
  onClose: () => void;
}) {
  const id = useId();
  const [original] = useState(() => defaultValues(transaction));
  const editing = Boolean(transaction);
  const submissionLock = useRef(false);
  const addMutation = useAddTransaction();
  const updateMutation = useUpdateTransaction();
  const mutation = editing ? updateMutation : addMutation;
  const banks = useTransactionBanks();
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AddTransactionRequest>({
    resolver: async (values, context, options) => {
      if (!transaction)
        return joiResolver(addTransactionSchema, { abortEarly: false })(
          values,
          context,
          options,
        );
      const result = await joiResolver(updateTransactionSchema, {
        abortEarly: false,
      })(
        Object.assign(getTransactionChanges(values, original), {
          transactionId: transaction._id,
        }),
        context,
        {
          fields: options.fields,
          shouldUseNativeValidation: options.shouldUseNativeValidation,
          ...(options.criteriaMode
            ? { criteriaMode: options.criteriaMode }
            : {}),
        },
      );
      return {
        values: Object.keys(result.errors).length ? {} : values,
        errors: result.errors,
      };
    },
    defaultValues: original,
    shouldFocusError: false,
  });
  const values = useWatch({ control });
  const hasChanges =
    Object.keys(getTransactionChanges({ ...original, ...values }, original))
      .length > 0;
  const busy = isSubmitting || mutation.isPending;

  function changeOpen(next: boolean) {
    if (busy || submissionLock.current) return;
    if (!next) onClose();
  }

  async function submit(values: AddTransactionRequest) {
    if (
      submissionLock.current ||
      transaction?.isLocked ||
      transaction?.isDeleted ||
      (editing && !hasChanges)
    )
      return;
    submissionLock.current = true;
    try {
      if (transaction) {
        await updateMutation.mutateAsync({
          transactionId: transaction._id,
          ...getTransactionChanges(values, original),
        });
      } else {
        await addMutation.mutateAsync(values);
      }
      reset(defaultValues());
      onClose();
    } catch {
      // The mutation reports the API error. Keep the form values for correction/retry.
    } finally {
      submissionLock.current = false;
    }
  }

  return (
    <Dialog open onOpenChange={changeOpen}>
      <DialogContent
        onEscapeKeyDown={(event) => {
          if (busy) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (busy) event.preventDefault();
        }}
      >
        <div className="pr-10">
          <DialogTitle className="text-xl font-semibold tracking-tight">
            {editing ? 'Edit transaction' : 'Add transaction'}
          </DialogTitle>
          <DialogDescription className="text-muted-foreground mt-1 text-sm">
            Record money received or paid in your ledger.
          </DialogDescription>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-3 right-3"
          aria-label="Close transaction dialog"
          disabled={busy}
          onClick={() => changeOpen(false)}
        >
          <X aria-hidden="true" />
        </Button>
        <form
          noValidate
          aria-busy={busy}
          className="mt-6 space-y-4"
          onSubmit={(event) =>
            void handleSubmit(submit, (invalid) => {
              const field = (
                [
                  'date',
                  'amount',
                  'type',
                  'party',
                  'bankId',
                  'description',
                ] as const
              ).find((name) => invalid[name]);
              if (field) document.getElementById(`${id}-${field}`)?.focus();
            })(event)
          }
        >
          <div className="grid min-w-0 gap-4 sm:grid-cols-2">
            <Controller
              name="date"
              control={control}
              render={({ field }) => (
                <DatePicker
                  id={`${id}-date`}
                  label="Date"
                  required
                  value={field.value}
                  onChange={field.onChange}
                  disabled={busy}
                  error={errors.date?.message ?? ''}
                />
              )}
            />
            <div className="min-w-0 space-y-1.5">
              <label
                htmlFor={`${id}-amount`}
                className="block text-sm font-medium"
              >
                Amount (₹){' '}
                <span className="text-destructive" aria-hidden="true">
                  *
                </span>
              </label>
              <Input
                id={`${id}-amount`}
                className="h-10 text-sm"
                inputMode="decimal"
                placeholder="0.00"
                maxLength={15}
                required
                readOnly={busy}
                aria-invalid={Boolean(errors.amount)}
                aria-describedby={`${id}-amount-error`}
                {...register('amount')}
              />
              {errors.amount && (
                <p
                  id={`${id}-amount-error`}
                  role="alert"
                  className="text-destructive text-xs"
                >
                  {errors.amount.message}
                </p>
              )}
            </div>
          </div>
          <fieldset disabled={busy} aria-describedby={`${id}-type-error`}>
            <legend className="mb-2 text-sm font-medium">
              Transaction type
            </legend>
            <div className="grid grid-cols-2 gap-3">
              {(['Credit', 'Debit'] as const).map((type) => (
                <label key={type} className="relative cursor-pointer">
                  <input
                    id={`${id}-${type === 'Credit' ? 'type' : 'debit'}`}
                    type="radio"
                    value={type}
                    className="peer sr-only"
                    {...register('type')}
                  />
                  <span
                    className={`peer-focus-visible:ring-ring flex min-h-11 items-center justify-center gap-2 rounded-md border px-2 text-sm font-medium peer-focus-visible:ring-2 peer-disabled:cursor-not-allowed peer-disabled:opacity-50 ${type === 'Credit' ? 'text-emerald-700 peer-checked:border-emerald-500/50 peer-checked:bg-emerald-500/10 hover:bg-emerald-500/5 dark:text-emerald-300' : 'text-red-700 peer-checked:border-red-500/50 peer-checked:bg-red-500/10 hover:bg-red-500/5 dark:text-red-300'}`}
                  >
                    {type === 'Credit' ? (
                      <ArrowDownLeft className="size-4" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="size-4" aria-hidden="true" />
                    )}
                    {type === 'Credit' ? 'Credit (In)' : 'Debit (Out)'}
                  </span>
                </label>
              ))}
            </div>
            {errors.type && (
              <p
                id={`${id}-type-error`}
                role="alert"
                className="text-destructive mt-1.5 text-xs"
              >
                {errors.type.message}
              </p>
            )}
          </fieldset>
          <div className="space-y-1.5">
            <label
              htmlFor={`${id}-party`}
              className="block text-sm font-medium"
            >
              Party{' '}
              <span className="text-destructive" aria-hidden="true">
                *
              </span>
            </label>
            <Input
              id={`${id}-party`}
              className="h-10 text-sm"
              placeholder="Party name"
              maxLength={150}
              required
              readOnly={busy}
              aria-invalid={Boolean(errors.party)}
              aria-describedby={`${id}-party-error`}
              {...register('party')}
            />
            {errors.party && (
              <p
                id={`${id}-party-error`}
                role="alert"
                className="text-destructive text-xs"
              >
                {errors.party.message}
              </p>
            )}
          </div>
          <Controller
            name="bankId"
            control={control}
            render={({ field }) => (
              <Dropdown
                id={`${id}-bankId`}
                label="Bank"
                placeholder="Select a bank"
                value={field.value}
                onChange={field.onChange}
                options={[
                  ...(transaction &&
                  !banks.data?.some((bank) => bank._id === transaction.bankId)
                    ? [
                        {
                          label: transaction.bank?.name ?? 'Current bank',
                          value: transaction.bankId,
                          disabled: true,
                        },
                      ]
                    : []),
                  ...(banks.data ?? []).map((bank) => ({
                    label: bank.name,
                    value: bank._id,
                  })),
                ]}
                loading={banks.isPending}
                disabled={busy || banks.isError}
                error={errors.bankId?.message ?? ''}
              />
            )}
          />
          {banks.isError ? (
            <div
              role="alert"
              className="text-destructive flex items-center gap-2 text-xs"
            >
              Unable to load banks.
              <Button
                variant="ghost"
                className="h-8 px-2 text-xs"
                disabled={busy || banks.isFetching}
                onClick={() => void banks.refetch()}
              >
                Retry
              </Button>
            </div>
          ) : banks.isSuccess && banks.data.length === 0 ? (
            <p className="text-muted-foreground text-xs">
              No active banks are available. An active bank is required to add a
              transaction.
            </p>
          ) : null}
          <div className="space-y-1.5">
            <label
              htmlFor={`${id}-description`}
              className="block text-sm font-medium"
            >
              Description{' '}
              <span className="text-muted-foreground font-normal">
                (optional)
              </span>
            </label>
            <textarea
              id={`${id}-description`}
              rows={3}
              maxLength={400}
              readOnly={busy}
              aria-invalid={Boolean(errors.description)}
              aria-describedby={`${id}-description-help ${id}-description-error`}
              placeholder="Add a note about this transaction"
              className="border-input bg-background focus-visible:border-ring focus-visible:ring-ring/30 aria-invalid:border-destructive w-full resize-y rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-[3px]"
              {...register('description')}
            />
            <p
              id={`${id}-description-help`}
              className="text-muted-foreground text-xs"
            >
              10–400 characters when provided.{' '}
              {editing &&
                original.description &&
                'Existing descriptions cannot be cleared.'}
            </p>
            {errors.description && (
              <p
                id={`${id}-description-error`}
                role="alert"
                className="text-destructive text-xs"
              >
                {errors.description.message}
              </p>
            )}
          </div>
          {mutation.isError && (
            <p role="alert" className="text-destructive text-sm">
              {getErrorMessage(mutation.error)}
            </p>
          )}
          <div className="flex flex-wrap justify-end gap-3 border-t pt-4">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => changeOpen(false)}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={
                busy ||
                (editing
                  ? !hasChanges ||
                    transaction?.isLocked ||
                    transaction?.isDeleted
                  : banks.isPending ||
                    banks.isError ||
                    banks.data?.length === 0)
              }
            >
              {busy && (
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              {busy ? 'Saving…' : editing ? 'Save changes' : 'Save transaction'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
