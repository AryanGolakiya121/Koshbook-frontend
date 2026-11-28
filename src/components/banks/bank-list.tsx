'use client';

import { useEffect, useRef, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Eye,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  Landmark,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
  ReceiptText,
  RefreshCw,
  Search,
  Wallet,
  X,
} from 'lucide-react';
import { useBankSummary } from '@/hooks/use-banks';
import { BankDialog, BankStatusDialog } from '@/components/banks/bank-dialog';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tooltip, TooltipProvider } from '@/components/ui/tooltip';
import { Dropdown } from '@/components/common/dropdown';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import {
  Table,
  TableHeader,
  TableBody,
  TableHead,
  TableRow,
  TableCell,
} from '@/components/ui/table';
import {
  formatTransactionAmount,
  formatTransactionDate,
} from '@/utils/transaction-format';
import { getErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import type { Bank } from '@/types/bank';

function Money({
  value,
  kind,
  className,
}: {
  value: string | undefined;
  kind: 'credit' | 'debit' | 'net';
  className?: string;
}) {
  const formatted = value === undefined ? null : formatTransactionAmount(value);
  const negative = formatted?.startsWith('−') ?? false;
  const zero = formatted !== null && !/[1-9]/.test(formatted);
  const unsigned = formatted?.replace(/^[+−-]/, '');
  const tone =
    formatted === null || (kind === 'net' && zero)
      ? 'text-muted-foreground'
      : kind === 'credit' || (kind === 'net' && !negative)
        ? 'text-emerald-700 dark:text-emerald-300'
        : 'text-red-700 dark:text-red-300';
  return (
    <span className={cn('tabular-nums', tone, className)}>
      {formatted === null
        ? '—'
        : kind === 'net'
          ? `${zero ? '' : negative ? '−' : '+'}${unsigned}`
          : unsigned}
    </span>
  );
}

export function BankList() {
  const detailsTrigger = useRef<HTMLElement | null>(null);
  function openDetails(bankId: string) {
    detailsTrigger.current = document.getElementById(`bank-details-${bankId}`);
    setSelectedBankId(bankId);
  }
  const [selectedBankId, setSelectedBankId] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [request, setRequest] = useState({ bank: '', page: 1, limit: 10 });
  const [editing, setEditing] = useState<{ bank?: Bank } | null>(null);
  const [statusBank, setStatusBank] = useState<Bank | null>(null);
  useEffect(() => {
    if (search.trim() === request.bank) return;
    const timer = setTimeout(
      () =>
        setRequest((current) => ({ ...current, bank: search.trim(), page: 1 })),
      400,
    );
    return () => clearTimeout(timer);
  }, [search, request.bank]);
  const query = useBankSummary(request);
  const data = query.data;
  const selectedBank = data?.banks.find((bank) => bank._id === selectedBankId);
  if (
    data &&
    query.isSuccess &&
    !query.isPlaceholderData &&
    !query.isFetching &&
    request.page > Math.max(1, data.totalPages)
  ) {
    setRequest({ ...request, page: Math.max(1, data.totalPages) });
  }
  const overview = !query.isError && !query.isPlaceholderData ? data?.overview : undefined;
  const loading = query.isPending || query.isPlaceholderData;
  const start = data?.banks.length ? (data.currentPage - 1) * data.limit + 1 : 0;
  const end = data?.banks.length ? Math.min(start + data.banks.length - 1, data.totalCount) : 0;
  const busy = query.isFetching || search.trim() !== request.bank;
  function page(next: number) {
    setRequest((current) => ({ ...current, page: next }));
  }

  return (
    <div className="min-w-0 space-y-5">
      <Dialog
        open={selectedBankId !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedBankId(null);
        }}
      >
        <DialogContent
          aria-busy={query.isFetching}
          onCloseAutoFocus={(event) => {
            event.preventDefault();
            detailsTrigger.current?.focus();
          }}
        >
          <DialogTitle className="pr-10 text-xl font-semibold tracking-tight">
            Bank details
          </DialogTitle>
          <DialogDescription className="text-muted-foreground mt-1 text-sm">
            Financial activity and reconciliation for this bank.
          </DialogDescription>
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-3 right-3"
            aria-label="Close bank details"
            onClick={() => setSelectedBankId(null)}
          >
            <X aria-hidden="true" />
          </Button>
          <div className="mt-5">
            {query.isError ? (
              <p role="alert" className="text-destructive text-sm">
                Unable to refresh bank details. Close this dialog and retry.
              </p>
            ) : selectedBank ? (
              <BankCard bank={selectedBank} />
            ) : (
              <p className="text-muted-foreground text-sm">
                This bank is no longer in the current results.
              </p>
            )}
          </div>
        </DialogContent>
      </Dialog>
      {editing && <BankDialog {...editing} onClose={() => setEditing(null)} />}
      {statusBank && (
        <BankStatusDialog
          bank={statusBank}
          onClose={() => setStatusBank(null)}
        />
      )}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Bank Accounts
          </h1>
          <p className="text-muted-foreground text-sm">
            {overview
              ? `${overview.totalBanks} banks · ${overview.activeBanks} active${request.bank ? ' · matching search' : ''}`
              : 'Manage your banks and review ledger activity.'}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            <RefreshCw
              className={cn(
                'size-4',
                query.isFetching && 'animate-spin motion-reduce:animate-none',
              )}
              aria-hidden="true"
            />
            Refresh
          </Button>
          <Button onClick={() => setEditing({})}>
            <Plus aria-hidden="true" />
            Add Bank
          </Button>
        </div>
      </div>
      <section
        aria-label="Bank financial overview"
        aria-busy={loading}
        className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4"
      >
        {(
          [
            {
              key: 'totalCredit',
              label: 'Total Credit',
              kind: 'credit',
              icon: ArrowDownLeft,
            },
            {
              key: 'totalDebit',
              label: 'Total Debit',
              kind: 'debit',
              icon: ArrowUpRight,
            },
            {
              key: 'netMovement',
              label: 'Net Movement',
              kind: 'net',
              icon: Wallet,
            },
            {
              key: 'totalTransactions',
              label: 'Total Transactions',
              kind: 'count',
              icon: ReceiptText,
            },
          ] as const
        ).map(({ key, label, kind, icon: Icon }) => (
          <div key={key} className="bg-card min-w-0 rounded-xl border p-4">
            <div className="text-muted-foreground flex items-center justify-between gap-2 text-sm">
              <h2>{label}</h2>
              <Icon className="size-4 shrink-0" aria-hidden="true" />
            </div>
            {loading ? (
              <div className="bg-muted mt-3 h-7 w-32 rounded motion-safe:animate-pulse" />
            ) : (
              <p className="mt-3 text-xl font-semibold wrap-break-word tabular-nums">
                {kind === 'count' ? (
                  (overview?.totalTransactions.toLocaleString('en-IN') ?? '—')
                ) : (
                  <Money value={overview?.[key]} kind={kind} />
                )}
              </p>
            )}
          </div>
        ))}
      </section>
      <div className="relative max-w-md">
        <label htmlFor="bank-search" className="sr-only">
          Search banks
        </label>
        <Search
          className="text-muted-foreground pointer-events-none absolute top-3.5 left-3 size-4"
          aria-hidden="true"
        />
        <Input
          id="bank-search"
          type="search"
          placeholder="Search bank names…"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          className="pr-11 pl-9"
        />
        {search && (
          <Button
            variant="ghost"
            size="icon"
            className="absolute top-0 right-0"
            aria-label="Clear bank search"
            onClick={() => {
              setSearch('');
              setRequest((current) => ({ ...current, bank: '', page: 1 }));
            }}
          >
            <X aria-hidden="true" />
          </Button>
        )}
      </div>
      {query.isError && (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4"
        >
          <p className="text-destructive text-sm">
            {getErrorMessage(query.error)}
          </p>
          <Button
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Retry
          </Button>
        </div>
      )}
      <section
        aria-label="Bank listing"
        className="bg-card min-w-0 rounded-xl border"
      >
        <div className="p-4">
          <div>
            <h2 className="text-sm font-semibold">Bank-wise Overview</h2>
            <p className="text-muted-foreground mt-1 text-xs">
              Currently displayed page of banks
              {data ? ` · Page ${data.currentPage}` : ''}
            </p>
          </div>
        </div>
        <div
          className="max-h-[65vh] overflow-auto border-t"
          role="region"
          aria-label="Bank-wise overview table"
          tabIndex={0}
          aria-busy={query.isFetching}
        >
          <TooltipProvider delayDuration={200}>
            <Table className="min-w-220">
              <TableHeader>
                <TableRow>
                  <TableHead>Bank</TableHead>
                  <TableHead>Status</TableHead>
                  {[
                    'Total Credit',
                    'Total Debit',
                    'Net Movement',
                    'Transactions',
                  ].map((label) => (
                    <TableHead key={label} className="text-right">
                      {label}
                    </TableHead>
                  ))}
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 3 }, (_, index) => (
                    <TableRow key={index} aria-hidden="true">
                      {Array.from({ length: 7 }, (_, cell) => (
                        <TableCell key={cell}>
                          <div className="bg-muted h-5 rounded motion-safe:animate-pulse" />
                        </TableCell>
                      ))}
                    </TableRow>
                  ))
                ) : query.isError ? (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-muted-foreground text-center"
                    >
                      Overview unavailable. Retry to load bank data.
                    </TableCell>
                  </TableRow>
                ) : data?.banks.length ? (
                  data.banks.map((bank) => (
                    <TableRow key={bank._id}>
                      <TableCell className="max-w-56 font-medium">
                        <Tooltip content={bank.name}>
                          <button
                            type="button"
                            className="text-primary focus-visible:ring-ring block max-w-full cursor-pointer truncate rounded-sm text-left underline-offset-4 outline-none hover:underline focus-visible:ring-2"
                            aria-haspopup="dialog"
                            id={`bank-details-${bank._id}`}
                            onClick={() => openDetails(bank._id)}
                          >
                            {bank.name}
                          </button>
                        </Tooltip>
                      </TableCell>
                      <TableCell>
                        <span
                          className={cn(
                            'inline-block rounded-md px-2 py-0.5 text-xs font-medium',
                            bank.isActive
                              ? 'bg-primary/10 text-primary'
                              : 'bg-muted text-muted-foreground',
                          )}
                        >
                          {bank.isActive ? 'Active' : 'Inactive'}
                        </span>
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Money value={bank.totalCredit} kind="credit" />
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Money value={bank.totalDebit} kind="debit" />
                      </TableCell>
                      <TableCell className="text-right whitespace-nowrap">
                        <Money value={bank.netMovement} kind="net" />
                      </TableCell>
                      <TableCell className="text-right tabular-nums">
                        {bank.totalTransactions.toLocaleString('en-IN')}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="size-8"
                              aria-label={`Actions for ${bank.name}`}
                            >
                              <MoreHorizontal aria-hidden="true" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-56">
                            <DropdownMenuItem
                              onSelect={() => openDetails(bank._id)}
                            >
                              <Eye aria-hidden="true" />
                              View Details
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              disabled={!bank.isActive}
                              onSelect={() => setEditing({ bank })}
                            >
                              <Pencil aria-hidden="true" />
                              Edit Bank
                            </DropdownMenuItem>
                            {!bank.isActive && (
                              <p className="text-muted-foreground px-3 py-2 text-xs">
                                Activate this bank before editing.
                              </p>
                            )}
                            <DropdownMenuItem
                              onSelect={() => setStatusBank(bank)}
                            >
                              <Power aria-hidden="true" />
                              {bank.isActive ? 'Deactivate' : 'Activate'} Bank
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell
                      colSpan={7}
                      className="text-muted-foreground text-center"
                    >
                      No banks to display.
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </TooltipProvider>
        </div>
      </section>
      {!loading && !query.isError && data?.banks.length === 0 && (
        <div className="bg-card rounded-xl border px-4 py-10 text-center">
          <Landmark
            className="text-muted-foreground mx-auto size-6"
            aria-hidden="true"
          />
          <h2 className="mt-3 font-medium">
            {request.bank ? 'No matching banks' : 'No bank accounts yet'}
          </h2>
          <p className="text-muted-foreground mt-1 text-sm">
            {request.bank
              ? 'Try a different bank name.'
              : 'Add your first bank to get started.'}
          </p>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-4 border-t pt-4">
        <p className="text-muted-foreground text-sm" aria-live="polite">
          {data && !query.isError
            ? `${start}–${end} of ${data.totalCount} banks`
            : 'Bank count unavailable'}
        </p>
        <div className="flex flex-wrap items-center gap-3">
          <Dropdown
            className="w-28"
            placeholder="Page size"
            value={String(request.limit)}
            options={[10, 25, 50, 100].map((limit) => ({
              label: `${limit} / page`,
              value: String(limit),
            }))}
            disabled={busy}
            onChange={(value) =>
              setRequest((current) => ({
                ...current,
                limit: Number(value),
                page: 1,
              }))
            }
          />
          <span className="text-muted-foreground text-xs">
            Page {data?.currentPage ?? request.page} of{' '}
            {data ? Math.max(1, data.totalPages) : '—'}
          </span>
          <div className="flex gap-1">
            {[
              {
                label: 'First page',
                icon: ChevronFirst,
                target: 1,
                disabled: request.page <= 1,
              },
              {
                label: 'Previous page',
                icon: ChevronLeft,
                target: request.page - 1,
                disabled: request.page <= 1,
              },
              {
                label: 'Next page',
                icon: ChevronRight,
                target: request.page + 1,
                disabled: !data || request.page >= data.totalPages,
              },
              {
                label: 'Last page',
                icon: ChevronLast,
                target: data?.totalPages ?? 1,
                disabled: !data || request.page >= data.totalPages,
              },
            ].map(({ label, icon: Icon, target, disabled }) => (
              <Button
                key={label}
                variant="outline"
                size="icon"
                className="size-9"
                aria-label={label}
                disabled={busy || query.isError || disabled}
                onClick={() => page(target)}
              >
                <Icon className="size-4" aria-hidden="true" />
              </Button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function BankCard({ bank }: { bank: Bank }) {
  const progress =
    bank.totalTransactions > 0
      ? Math.min(
          100,
          Math.max(
            0,
            Math.round(
              (bank.matchedTransactions / bank.totalTransactions) * 100,
            ),
          ),
        )
      : 0;
  return (
    <article className="bg-card flex min-w-0 flex-col rounded-xl border p-5">
      <div className="flex items-start gap-3">
        <div className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-lg">
          <Landmark className="size-5" aria-hidden="true" />
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="font-semibold wrap-break-word" title={bank.name}>
            {bank.name}
          </h2>
          <span
            className={cn(
              'mt-1 inline-block rounded-md px-2 py-0.5 text-xs font-medium',
              bank.isActive
                ? 'bg-primary/10 text-primary'
                : 'bg-muted text-muted-foreground',
            )}
          >
            {bank.isActive ? 'Active' : 'Inactive'}
          </span>
        </div>
      </div>
      {bank.description?.trim() && (
        <p
          className="text-muted-foreground mt-3 text-xs leading-5 wrap-break-word"
          title={bank.description}
        >
          {bank.description}
        </p>
      )}
      <div className="mt-auto pt-5">
        <p className="text-muted-foreground text-xs">Net Movement</p>
        <p className="mt-1 text-2xl font-semibold tracking-tight wrap-break-word">
          <Money value={bank.netMovement} kind="net" />
        </p>
      </div>
      <div className="mt-5 grid grid-cols-2 gap-3 border-y py-4">
        <div>
          <p className="text-muted-foreground text-xs">Total Credit</p>
          <p className="mt-1 text-sm font-semibold wrap-break-word">
            <Money value={bank.totalCredit} kind="credit" />
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            {bank.creditTransactions.toLocaleString('en-IN')} transactions
          </p>
        </div>
        <div>
          <p className="text-muted-foreground text-xs">Total Debit</p>
          <p className="mt-1 text-sm font-semibold wrap-break-word">
            <Money value={bank.totalDebit} kind="debit" />
          </p>
          <p className="text-muted-foreground mt-1 text-xs">
            {bank.debitTransactions.toLocaleString('en-IN')} transactions
          </p>
        </div>
      </div>
      <div className="mt-4 flex justify-between gap-3 text-sm">
        <span className="text-muted-foreground">Total Transactions</span>
        <span className="font-medium tabular-nums">
          {bank.totalTransactions.toLocaleString('en-IN')}
        </span>
      </div>
      <div className="text-muted-foreground mt-4 flex flex-wrap justify-between gap-2 text-xs">
        <span>{bank.matchedTransactions.toLocaleString('en-IN')} matched</span>
        <span>
          {bank.unmatchedTransactions.toLocaleString('en-IN')} unmatched
        </span>
      </div>
      <div
        role="progressbar"
        aria-label={`Reconciliation for ${bank.name}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={progress}
        className="bg-muted mt-2 h-1.5 overflow-hidden rounded-full"
      >
        <div
          className="bg-primary/70 h-full rounded-full"
          style={{ width: `${progress}%` }}
        />
      </div>
      <div className="text-muted-foreground mt-2 flex flex-wrap justify-between gap-2 text-xs">
        <span>{progress}% matched</span>
        <span>
          {bank.lastTransactionDate
            ? `Last transaction ${formatTransactionDate(bank.lastTransactionDate)}`
            : 'No transactions yet'}
        </span>
      </div>
    </article>
  );
}
