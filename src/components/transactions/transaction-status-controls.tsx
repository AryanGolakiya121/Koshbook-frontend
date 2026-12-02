'use client';

import { useId, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { joiResolver } from '@hookform/resolvers/joi';
import {
  Eye,
  EyeOff,
  LoaderCircle,
  LockKeyhole,
  LockKeyholeOpen,
} from 'lucide-react';
import { Checkbox } from '@/components/ui/checkbox';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Tooltip } from '@/components/ui/tooltip';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
} from '@/components/ui/alert-dialog';
import {
  useTransactionLock,
  useTransactionMatch,
  useTransactionStatusPending,
} from '@/hooks/use-transactions';
import {
  lockTransactionSchema,
  unlockTransactionSchema,
} from '@/validations/transaction';
import { getErrorMessage } from '@/lib/api-error';
import { formatTransactionAmount } from '@/utils/transaction-format';
import type { Transaction, TransactionIdsRequest } from '@/types/transaction';

export function TransactionMatchControl({
  transaction,
}: {
  transaction: Transaction;
}) {
  const mutation = useTransactionMatch();
  const pending = useTransactionStatusPending(transaction._id);
  const submitting = useRef(false);
  const blocked = transaction.isLocked || transaction.isDeleted;
  async function change(checked: boolean | 'indeterminate') {
    if (
      submitting.current ||
      pending ||
      blocked ||
      checked === 'indeterminate' ||
      checked === transaction.isMatched
    )
      return;
    submitting.current = true;
    try {
      await mutation.mutateAsync({
        transactionIds: [transaction._id],
        isMatched: checked,
      });
    } catch {
      /* Reported by the mutation. */
    } finally {
      submitting.current = false;
    }
  }
  return (
    <Tooltip
      content={
        transaction.isDeleted
          ? 'Deleted transactions cannot be reconciled.'
          : transaction.isLocked
            ? 'Unlock this transaction before changing its matched status.'
            : transaction.isMatched
              ? 'Mark as unmatched'
              : 'Mark as matched'
      }
    >
      <label
        className="inline-flex min-h-9 items-center gap-2 text-xs whitespace-nowrap"
        aria-busy={pending}
      >
        <Checkbox
          checked={transaction.isMatched}
          disabled={pending || blocked}
          onCheckedChange={(checked) => void change(checked)}
          aria-label={`Matched status for ${transaction.party}`}
        />
        <span
          className={
            transaction.isMatched ? 'text-primary' : 'text-muted-foreground'
          }
        >
          {transaction.isMatched ? 'Matched' : 'Unmatched'}
        </span>
      </label>
    </Tooltip>
  );
}

export function TransactionLockControl({
  transaction,
}: {
  transaction: Transaction;
}) {
  const [selected, setSelected] = useState<Transaction | null>(null);
  const pending = useTransactionStatusPending(transaction._id);
  const action = transaction.isLocked ? 'Unlock' : 'Lock';
  return (
    <>
      <Tooltip
        content={
          transaction.isDeleted
            ? 'Deleted transactions cannot be locked or unlocked.'
            : `${action} transaction`
        }
      >
        <span className="mx-auto flex w-fit">
          <Button
            variant="ghost"
            size="icon"
            className="text-muted-foreground size-9"
            disabled={pending || transaction.isDeleted}
            aria-label={`${action} transaction for ${transaction.party}`}
            onClick={() => setSelected(transaction)}
          >
            {transaction.isLocked ? (
              <LockKeyhole className="size-4" aria-hidden="true" />
            ) : (
              <LockKeyholeOpen className="size-4" aria-hidden="true" />
            )}
          </Button>
        </span>
      </Tooltip>
      {selected && (
        <TransactionLockDialog
          transactions={[selected]}
          unlocking={selected.isLocked}
          onClose={() => setSelected(null)}
        />
      )}
    </>
  );
}

export function TransactionLockDialog({
  transactions,
  unlocking,
  onSuccess,
  onClose,
}: {
  transactions: Transaction[];
  unlocking: boolean;
  onSuccess?: () => void;
  onClose: () => void;
}) {
  const transaction = transactions.length === 1 ? transactions[0] : undefined;
  const transactionIds = transactions
    .filter((row) => !row.isDeleted && row.isLocked === unlocking)
    .map((row) => row._id);
  const action = unlocking ? 'Unlock' : 'Lock';
  const id = useId();
  const [visible, setVisible] = useState(false);
  const submitting = useRef(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const {
    register,
    handleSubmit,
    getValues,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<TransactionIdsRequest & { password?: string }>({
    resolver: joiResolver(
      unlocking ? unlockTransactionSchema : lockTransactionSchema,
      { abortEarly: false },
    ),
    defaultValues: unlocking
      ? { transactionIds, password: '' }
      : { transactionIds },
  });
  const mutation = useTransactionLock(
    transactionIds,
    unlocking,
    () => getValues('password') ?? '',
  );
  const busy = isSubmitting || mutation.isPending;
  function close() {
    if (submitting.current || busy) return;
    reset();
    setVisible(false);
    onClose();
  }
  async function submit() {
    if (submitting.current || transactionIds.length === 0) return;
    submitting.current = true;
    try {
      await mutation.mutateAsync();
      reset();
      setVisible(false);
      onSuccess?.();
      onClose();
    } catch {
      /* Keep the dialog open; the mutation reports the API error. */
    } finally {
      submitting.current = false;
    }
  }
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <AlertDialogContent
        onOpenAutoFocus={(event) => {
          event.preventDefault();
          cancelRef.current?.focus();
        }}
        onEscapeKeyDown={(event) => {
          if (submitting.current) event.preventDefault();
        }}
      >
        <AlertDialogTitle className="text-xl font-semibold tracking-tight">
          {action} {transaction ? 'transaction' : 'selected transactions'}?
        </AlertDialogTitle>
        <AlertDialogDescription className="text-muted-foreground mt-2 text-sm">
          {transactionIds.length} eligible{' '}
          {transactionIds.length === 1 ? 'transaction' : 'transactions'}.{' '}
          {unlocking
            ? 'Enter your admin password once to allow changes to the eligible transactions.'
            : 'Lock the eligible transactions to prevent edits, deletion and reconciliation changes.'}
        </AlertDialogDescription>
        <div className="bg-muted/30 my-5 flex flex-wrap justify-between gap-3 rounded-lg border p-4 text-sm">
          <span className="min-w-0 wrap-break-word">
            {transaction?.party ??
              `${transactionIds.length} eligible transactions`}
          </span>
          <span className="font-medium tabular-nums">
            {transaction
              ? (formatTransactionAmount(
                  transaction.amount,
                  transaction.type,
                ) ?? '—')
              : `${action} selected`}
          </span>
        </div>
        <form
          noValidate
          aria-busy={busy}
          onSubmit={(event) => void handleSubmit(submit)(event)}
          className="space-y-4"
        >
          {unlocking && (
            <div className="space-y-1.5">
              <label htmlFor={id} className="text-sm font-medium">
                Admin password
              </label>
              <div className="relative">
                <Input
                  id={id}
                  type={visible ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  readOnly={busy}
                  className="pr-11"
                  aria-invalid={Boolean(errors.password)}
                  aria-describedby={`${id}-error`}
                  {...register('password')}
                />
                <Button
                  variant="ghost"
                  size="icon"
                  className="absolute top-0 right-0"
                  disabled={busy}
                  aria-label={visible ? 'Hide password' : 'Show password'}
                  aria-pressed={visible}
                  onClick={() => setVisible(!visible)}
                >
                  {visible ? (
                    <EyeOff aria-hidden="true" />
                  ) : (
                    <Eye aria-hidden="true" />
                  )}
                </Button>
              </div>
              {errors.password && (
                <p
                  id={`${id}-error`}
                  role="alert"
                  className="text-destructive text-xs"
                >
                  {errors.password.message}
                </p>
              )}
            </div>
          )}
          {errors.transactionIds && (
            <p role="alert" className="text-destructive text-sm">
              {errors.transactionIds.message}
            </p>
          )}
          {mutation.isError && (
            <p role="alert" className="text-destructive text-sm">
              {getErrorMessage(mutation.error)}
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
            <Button
              ref={cancelRef}
              variant="outline"
              disabled={busy}
              onClick={close}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || transactionIds.length === 0}
            >
              {busy && (
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              {busy
                ? `${unlocking ? 'Unlocking' : 'Locking'}…`
                : `${action} ${transaction ? 'Transaction' : 'Selected'}`}
            </Button>
          </div>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
