'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { Download, LoaderCircle } from 'lucide-react';
import { toast } from 'sonner';
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useTransactionBanks } from '@/hooks/use-transactions';
import { getErrorMessage } from '@/lib/api-error';
import type { TransactionListRequest } from '@/types/transaction';

export function TransactionPdfDialog({
  request,
}: {
  request: TransactionListRequest;
}) {
  const [open, setOpen] = useState(false);
  const [filename, setFilename] = useState('');
  const [error, setError] = useState('');
  const id = useId();
  const submitting = useRef(false);
  const controller = useRef<AbortController | null>(null);
  const banks = useTransactionBanks();
  useEffect(() => () => controller.current?.abort(), []);
  const mutation = useMutation({
    mutationKey: ['transactions', 'export-pdf'],
    retry: false,
    gcTime: 0,
    mutationFn: async (options: {
      request: TransactionListRequest;
      filename: string;
      bankLabel: string;
    }) => {
      const abort = new AbortController();
      controller.current = abort;
      const { fetchStatement, createStatementPdf } =
        await import('@/utils/transaction-pdf');
      const statement = await fetchStatement(options.request, abort.signal);
      const bankLabel =
        options.bankLabel ||
        statement.transactions.find(
          (row) => row.bankId === options.request.bank,
        )?.bank?.name ||
        'Selected bank';
      const doc = await createStatementPdf(
        statement,
        options.request,
        bankLabel,
        abort.signal,
      );
      abort.signal.throwIfAborted();
      await doc.save(options.filename, { returnPromise: true });
    },
    onError: (err) => {
      if (!controller.current?.signal.aborted)
        toast.error(getErrorMessage(err));
    },
  });
  function changeOpen(next: boolean) {
    if (submitting.current) return;
    if (!next) {
      setFilename('');
      setError('');
      mutation.reset();
    }
    setOpen(next);
  }
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current) return;
    const base = filename.trim().replace(/\.pdf$/i, '');
    if (
      !base ||
      base.length > 100 ||
      /[<>:"/\\|?*]/.test(base) ||
      Array.from(base).some((character) => character.charCodeAt(0) < 32) ||
      /[. ]$/.test(base)
    ) {
      setError(
        'Enter a filename of up to 100 characters without slashes, control characters or reserved symbols.',
      );
      return;
    }
    setError('');
    submitting.current = true;
    try {
      await mutation.mutateAsync({
        request: { ...request },
        filename: `${base}.pdf`,
        bankLabel:
          banks.data?.find((bank) => bank._id === request.bank)?.name ?? '',
      });
      toast.success('Transaction statement downloaded.');
      setOpen(false);
      setFilename('');
      mutation.reset();
    } catch {
      /* The mutation reports the error; preserve the filename for retry. */
    } finally {
      submitting.current = false;
    }
  }
  return (
    <Dialog open={open} onOpenChange={changeOpen}>
      <DialogTrigger asChild>
        <Button variant="outline" disabled={mutation.isPending}>
          <Download aria-hidden="true" />
          Download PDF
        </Button>
      </DialogTrigger>
      <DialogContent
        onEscapeKeyDown={(event) => {
          if (submitting.current) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (submitting.current) event.preventDefault();
        }}
      >
        <DialogTitle className="text-xl font-semibold tracking-tight">
          Download transaction statement
        </DialogTitle>
        <DialogDescription className="text-muted-foreground mt-2 text-sm">
          Export all matching transactions with your applied filters and
          sorting. Maximum 2,000 records per statement.
        </DialogDescription>
        <form
          className="mt-5 space-y-4"
          onSubmit={(event) => void submit(event)}
          noValidate
          aria-busy={mutation.isPending}
        >
          <div className="space-y-1.5">
            <label htmlFor={id} className="text-sm font-medium">
              Filename
            </label>
            <Input
              id={id}
              value={filename}
              onChange={(event) => setFilename(event.target.value)}
              placeholder="Enter statement filename"
              maxLength={104}
              required
              readOnly={mutation.isPending}
              aria-invalid={Boolean(error)}
              aria-describedby={`${id}-help ${id}-error`}
            />
            <p id={`${id}-help`} className="text-muted-foreground text-xs">
              The .pdf extension will be added automatically.
            </p>
            {error && (
              <p
                id={`${id}-error`}
                role="alert"
                className="text-destructive text-xs"
              >
                {error}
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
              disabled={mutation.isPending}
              onClick={() => changeOpen(false)}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={mutation.isPending}>
              {mutation.isPending ? (
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              ) : (
                <Download aria-hidden="true" />
              )}
              {mutation.isPending ? 'Preparing PDF…' : 'Download PDF'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
