'use client';

import { useId, useRef, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { joiResolver } from '@hookform/resolvers/joi';
import { LoaderCircle, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
  AlertDialogCancel,
  AlertDialogAction,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useSaveBank, useBankStatus } from '@/hooks/use-banks';
import {
  bankFormSchema,
  updateBankSchema,
  getBankChanges,
} from '@/validations/bank';
import { getErrorMessage } from '@/lib/api-error';
import type { Bank, BankFormValues } from '@/types/bank';

export function BankDialog({
  bank,
  onClose,
}: {
  bank?: Bank;
  onClose: () => void;
}) {
  const id = useId();
  const [original] = useState<BankFormValues>(() => ({
    name: bank?.name ?? '',
    description: bank?.description ?? '',
  }));
  const mutation = useSaveBank();
  const submitting = useRef(false);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<BankFormValues>({
    defaultValues: original,
    resolver: async (values, context, options) => {
      if (!bank)
        return joiResolver(bankFormSchema, { abortEarly: false })(
          values,
          context,
          options,
        );
      const result = await joiResolver(updateBankSchema, { abortEarly: false })(
        { bankId: bank._id, ...getBankChanges(values, original) },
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
  });
  const values = useWatch({ control });
  const changed =
    Object.keys(getBankChanges({ ...original, ...values }, original)).length >
    0;
  const busy = isSubmitting || mutation.isPending;
  function close() {
    if (submitting.current || busy) return;
    reset();
    onClose();
  }
  async function submit(values: BankFormValues) {
    if (submitting.current || (bank && (!bank.isActive || !changed))) return;
    submitting.current = true;
    try {
      await mutation.mutateAsync(
        bank
          ? { bankId: bank._id, ...getBankChanges(values, original) }
          : values,
      );
      reset();
      onClose();
    } catch {
      /* Preserve values; the mutation reports the backend error. */
    } finally {
      submitting.current = false;
    }
  }
  return (
    <Dialog
      open
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <DialogContent
        onEscapeKeyDown={(event) => {
          if (submitting.current) event.preventDefault();
        }}
        onPointerDownOutside={(event) => {
          if (submitting.current) event.preventDefault();
        }}
      >
        <DialogTitle className="pr-10 text-xl font-semibold tracking-tight">
          {bank ? 'Edit bank' : 'Add bank'}
        </DialogTitle>
        <DialogDescription className="text-muted-foreground mt-1 text-sm">
          Manage the bank details used in your ledger.
        </DialogDescription>
        <Button
          variant="ghost"
          size="icon"
          className="absolute top-3 right-3"
          aria-label="Close bank dialog"
          disabled={busy}
          onClick={close}
        >
          <X aria-hidden="true" />
        </Button>
        <form
          noValidate
          aria-busy={busy}
          onSubmit={(event) => void handleSubmit(submit)(event)}
          className="mt-6 space-y-4"
        >
          <div className="space-y-1.5">
            <label htmlFor={`${id}-name`} className="text-sm font-medium">
              Bank name{' '}
              <span aria-hidden="true" className="text-destructive">
                *
              </span>
            </label>
            <Input
              id={`${id}-name`}
              maxLength={100}
              required
              readOnly={busy}
              autoComplete="off"
              placeholder="Bank name"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={`${id}-name-error`}
              {...register('name')}
            />
            {errors.name && (
              <p
                id={`${id}-name-error`}
                role="alert"
                className="text-destructive text-xs"
              >
                {errors.name.message}
              </p>
            )}
          </div>
          <div className="space-y-1.5">
            <label
              htmlFor={`${id}-description`}
              className="text-sm font-medium"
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
              className="border-input bg-background focus-visible:ring-ring/30 aria-invalid:border-destructive w-full resize-y rounded-md border px-3 py-2 text-sm outline-none focus-visible:ring-[3px]"
              {...register('description')}
            />
            <p
              id={`${id}-description-help`}
              className="text-muted-foreground text-xs"
            >
              10–400 characters when provided.
              {bank?.description && ' Existing descriptions cannot be cleared.'}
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
            <Button variant="outline" disabled={busy} onClick={close}>
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={busy || Boolean(bank && (!changed || !bank.isActive))}
            >
              {busy && (
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              {busy ? 'Saving…' : bank ? 'Save changes' : 'Add Bank'}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

export function BankStatusDialog({
  bank,
  onClose,
}: {
  bank: Bank;
  onClose: () => void;
}) {
  const mutation = useBankStatus();
  const submitting = useRef(false);
  const action = bank.isActive ? 'Deactivate' : 'Activate';
  async function confirm() {
    if (submitting.current) return;
    submitting.current = true;
    try {
      await mutation.mutateAsync({
        bankId: bank._id,
        isActive: !bank.isActive,
      });
      onClose();
    } catch {
      /* Keep the confirmation open on failure. */
    } finally {
      submitting.current = false;
    }
  }
  return (
    <AlertDialog
      open
      onOpenChange={(open) => {
        if (!open && !submitting.current) onClose();
      }}
    >
      <AlertDialogContent
        onEscapeKeyDown={(event) => {
          if (submitting.current) event.preventDefault();
        }}
        aria-busy={mutation.isPending}
      >
        <AlertDialogTitle className="text-xl font-semibold tracking-tight">
          {action} bank?
        </AlertDialogTitle>
        <AlertDialogDescription className="text-muted-foreground mt-2 text-sm">
          <span className="text-foreground font-medium break-words">
            {bank.name}
          </span>
          {bank.isActive
            ? ' will no longer be available for new transactions. Historical transactions remain unchanged.'
            : ' will be available for new transactions.'}
        </AlertDialogDescription>
        {mutation.isError && (
          <p role="alert" className="text-destructive mt-4 text-sm">
            {getErrorMessage(mutation.error)}
          </p>
        )}
        <div className="mt-5 flex flex-col-reverse gap-3 border-t pt-4 sm:flex-row sm:justify-end">
          <AlertDialogCancel asChild>
            <Button variant="outline" disabled={mutation.isPending}>
              Cancel
            </Button>
          </AlertDialogCancel>
          <AlertDialogAction asChild>
            <Button
              disabled={mutation.isPending}
              className={
                bank.isActive
                  ? 'bg-destructive hover:bg-destructive/90 text-white'
                  : ''
              }
              onClick={(event) => {
                event.preventDefault();
                void confirm();
              }}
            >
              {mutation.isPending && (
                <LoaderCircle
                  className="size-4 animate-spin motion-reduce:animate-none"
                  aria-hidden="true"
                />
              )}
              {mutation.isPending ? 'Updating…' : `${action} Bank`}
            </Button>
          </AlertDialogAction>
        </div>
      </AlertDialogContent>
    </AlertDialog>
  );
}
