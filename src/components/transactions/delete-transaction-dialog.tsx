'use client';

import { useRef } from 'react';
import { LoaderCircle, Trash2 } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { useDeleteTransaction } from '@/hooks/use-transactions';
import { getErrorMessage } from '@/lib/api-error';
import type { Transaction } from '@/types/transaction';
import {
  formatTransactionAmount,
  formatTransactionDate,
} from '@/utils/transaction-format';

export function DeleteTransactionDialog({
  transaction,
  onClose,
}: {
  transaction: Transaction;
  onClose: () => void;
}) {
  const mutation = useDeleteTransaction();
  const submitting = useRef(false);
  const blocked = transaction.isLocked || transaction.isDeleted;

  async function confirmDelete() {
    if (submitting.current || blocked) return;
    submitting.current = true;
    try {
      await mutation.mutateAsync(transaction._id);
      onClose();
    } catch {
      // Keep the confirmation open; the mutation reports the API error.
    } finally {
      submitting.current = false;
    }
  }

  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !submitting.current && !mutation.isPending) onClose();
      }}
    >
      <AlertDialogContent
        aria-busy={mutation.isPending}
        onEscapeKeyDown={(event) => {
          if (submitting.current) event.preventDefault();
        }}
      >
        <AlertDialogTitle className="flex items-center gap-2 text-xl font-semibold tracking-tight">
          <Trash2 className="text-destructive size-5" aria-hidden="true" />
          Delete transaction?
        </AlertDialogTitle>
        <AlertDialogDescription className="text-muted-foreground mt-2 text-sm">
          Confirm the transaction details below before deleting this ledger
          entry.
        </AlertDialogDescription>
        <dl className="bg-muted/30 my-5 grid grid-cols-[auto_minmax(0,1fr)] gap-x-4 gap-y-3 rounded-lg border p-4 text-sm">
          {[
            ['Party', transaction.party],
            ['Date', formatTransactionDate(transaction.date)],
            ['Bank', transaction.bank?.name ?? '—'],
            ['Type', transaction.type],
            [
              'Amount',
              formatTransactionAmount(transaction.amount, transaction.type) ??
                '—',
            ],
          ].map(([label, value]) => (
            <div key={label} className="contents">
              <dt className="text-muted-foreground">{label}</dt>
              <dd className="text-right font-medium break-words tabular-nums">
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {mutation.isError && (
          <p role="alert" className="text-destructive mb-4 text-sm">
            {getErrorMessage(mutation.error)}
          </p>
        )}
        <div className="flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
          <AlertDialogCancel asChild>
            <Button variant="outline" disabled={mutation.isPending}>
              Cancel
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button
              disabled={mutation.isPending || blocked}
              className="bg-destructive hover:bg-destructive/90 text-white"
              onClick={(event) => {
                event.preventDefault();
                void confirmDelete();
              }}
            >
              {mutation.isPending ? (
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Trash2 aria-hidden="true" />
              )}
              {mutation.isPending ? 'Deleting…' : 'Delete Transaction'}
            </Button>
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
