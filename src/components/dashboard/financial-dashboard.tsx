'use client';

import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  ArrowDownLeft,
  ArrowUpRight,
  LockKeyhole,
  LockKeyholeOpen,
  ReceiptText,
  RefreshCw,
  Wallet,
} from 'lucide-react';
import { useDashboardSummary } from '@/hooks/use-dashboard';
import { useTransactionBanks } from '@/hooks/use-transactions';
import { DashboardCharts } from '@/components/dashboard/dashboard-charts';
import { DatePicker } from '@/components/common/date-picker';
import { Dropdown } from '@/components/common/dropdown';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { dashboardFiltersSchema } from '@/validations/dashboard';
import {
  formatTransactionAmount,
  formatTransactionDate,
} from '@/utils/transaction-format';
import { getErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import type { DashboardFilters, DashboardSummary } from '@/types/dashboard';

const emptyFilters: DashboardFilters = { fromDate: '', toDate: '', bankId: '' };
const linkClass =
  'text-primary focus-visible:ring-ring rounded-sm text-xs font-medium underline-offset-4 outline-none hover:underline focus-visible:ring-2';

function FinancialValue({
  value,
  kind,
}: {
  value: string;
  kind: 'credit' | 'debit' | 'net';
}) {
  const formatted = formatTransactionAmount(value);
  const negative = formatted?.startsWith('−');
  const zero = formatted !== null && !/[1-9]/.test(formatted);
  const color =
    formatted === null || (kind === 'net' && zero)
      ? 'text-muted-foreground'
      : kind === 'debit' || (kind === 'net' && negative)
        ? 'text-destructive'
        : 'text-primary';
  return (
    <span className={cn('tabular-nums', color)}>
      {formatted === null
        ? '—'
        : kind === 'net'
          ? `${!negative && !zero ? '+' : ''}${formatted}`
          : formatted.replace(/^[+−-]/, '')}
    </span>
  );
}

export function FinancialDashboard() {
  const [draft, setDraft] = useState(emptyFilters);
  const [filters, setFilters] = useState(emptyFilters);
  const [error, setError] = useState('');
  const client = useQueryClient();
  const query = useDashboardSummary(filters);
  const allBanks =
    client.getQueryData<DashboardSummary>([
      'dashboard',
      'summary',
      emptyFilters,
    ])?.bankSummary ?? [];
  const banks = useTransactionBanks();
  const data = query.data;
  const hasDates = Boolean(filters.fromDate || filters.toDate);
  const bankOptions = new Map(
    (banks.data ?? []).map((bank) => [
      bank._id,
      { label: bank.name, value: bank._id },
    ]),
  );
  for (const bank of [...allBanks, ...(data?.bankSummary ?? [])])
    bankOptions.set(bank.bankId, {
      label: `${bank.name}${bank.isActive ? '' : ' (Inactive)'}`,
      value: bank.bankId,
    });
  const selected = bankOptions.get(filters.bankId)?.label;
  const scope = hasDates
    ? `${filters.fromDate ? formatTransactionDate(filters.fromDate) : 'All dates'} – ${filters.toDate ? formatTransactionDate(filters.toDate) : 'No upper date limit'}`
    : 'All-time totals';
  return (
    <div className="min-w-0 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
            Dashboard
          </h1>
          <p className="text-muted-foreground mt-1 text-sm">
            Financial activity and reconciliation at a glance.
          </p>
        </div>
        <Button
          variant="outline"
          disabled={query.isFetching}
          onClick={() => void query.refetch()}
        >
          <RefreshCw
            aria-hidden="true"
            className={cn(
              'size-4',
              query.isFetching && 'animate-spin motion-reduce:animate-none',
            )}
          />
          Refresh
        </Button>
      </div>
      <form
        className="bg-card rounded-xl border p-4"
        noValidate
        onSubmit={(event) => {
          event.preventDefault();
          const result = dashboardFiltersSchema.validate(draft);
          setError(result.error?.message ?? '');
          if (!result.error) setFilters({ ...draft });
        }}
      >
        <div className="grid min-w-0 items-end gap-3 sm:grid-cols-2 xl:grid-cols-[1fr_1fr_1fr_auto]">
          <DatePicker
            label="From Date"
            value={draft.fromDate}
            maxDate={draft.toDate}
            onChange={(fromDate) =>
              setDraft((current) => ({ ...current, fromDate }))
            }
          />
          <DatePicker
            label="To Date"
            value={draft.toDate}
            minDate={draft.fromDate}
            onChange={(toDate) =>
              setDraft((current) => ({ ...current, toDate }))
            }
          />
          <Dropdown
            label="Bank"
            value={draft.bankId}
            onChange={(bankId) =>
              setDraft((current) => ({ ...current, bankId }))
            }
            options={[
              { label: 'All banks', value: '' },
              ...bankOptions.values(),
            ]}
            loading={banks.isPending && !data}
          />
          <div className="flex flex-wrap gap-2">
            <Button type="submit">Apply Filters</Button>
            <Button
              variant="ghost"
              disabled={
                !Object.values(draft).some(Boolean) &&
                !Object.values(filters).some(Boolean)
              }
              onClick={() => {
                setDraft(emptyFilters);
                setFilters(emptyFilters);
                setError('');
              }}
            >
              Clear Filters
            </Button>
          </div>
        </div>
        {error && (
          <p role="alert" className="text-destructive mt-2 text-xs">
            {error}
          </p>
        )}
        {banks.isError && (
          <p role="alert" className="text-destructive mt-2 text-xs">
            Bank options could not be refreshed.{' '}
            <button
              type="button"
              className="underline"
              disabled={banks.isFetching}
              onClick={() => void banks.refetch()}
            >
              Retry
            </button>
          </p>
        )}
      </form>
      <p className="text-muted-foreground text-xs" aria-live="polite">
        Applied overview: {scope}
        {selected ? ` · ${selected}` : ' · All banks'}.
      </p>
      {query.isPending ? (
        <div role="status" aria-label="Loading dashboard" className="space-y-4">
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {Array.from({ length: 4 }, (_, index) => (
              <div
                key={index}
                className="bg-card space-y-4 rounded-xl border p-4"
              >
                <div className="bg-muted h-4 w-24 rounded motion-safe:animate-pulse" />
                <div className="bg-muted h-8 w-36 rounded motion-safe:animate-pulse" />
              </div>
            ))}
          </div>
          <div className="bg-muted h-72 rounded-xl motion-safe:animate-pulse" />
          <span className="sr-only">Loading financial dashboard…</span>
        </div>
      ) : query.isError ? (
        <div
          role="alert"
          className="border-destructive/30 bg-destructive/5 rounded-xl border p-5"
        >
          <p className="text-destructive text-sm">
            {getErrorMessage(query.error)}
          </p>
          <Button
            className="mt-3"
            variant="outline"
            disabled={query.isFetching}
            onClick={() => void query.refetch()}
          >
            Retry
          </Button>
        </div>
      ) : (
        data && (
          <>
            <section
              aria-label="Financial summary"
              aria-busy={query.isFetching}
              className="grid min-w-0 gap-3 sm:grid-cols-2 xl:grid-cols-4"
            >
              {(
                [
                  {
                    key: 'totalCredit',
                    label: 'Total Received',
                    kind: 'credit',
                    icon: ArrowDownLeft,
                  },
                  {
                    key: 'totalDebit',
                    label: 'Total Paid',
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
                <div
                  key={key}
                  className="bg-card min-w-0 rounded-xl border p-4"
                >
                  <div className="text-muted-foreground flex items-center justify-between gap-2 text-sm">
                    <h2>{label}</h2>
                    <Icon className="size-4 shrink-0" aria-hidden="true" />
                  </div>
                  <p className="mt-3 text-xl font-semibold break-all tabular-nums">
                    {kind === 'count' ? (
                      data.overview.totalTransactions.toLocaleString('en-IN')
                    ) : (
                      <FinancialValue value={data.overview[key]} kind={kind} />
                    )}
                  </p>
                </div>
              ))}
            </section>
            <DashboardCharts data={data} hasDates={hasDates} />
            <section
              aria-label="Transaction lock status"
              className="grid gap-3 sm:grid-cols-2"
            >
              {(
                [
                  {
                    key: 'lockedTransactions',
                    label: 'Locked Transactions',
                    icon: LockKeyhole,
                  },
                  {
                    key: 'unlockedTransactions',
                    label: 'Unlocked Transactions',
                    icon: LockKeyholeOpen,
                  },
                ] as const
              ).map(({ key, label, icon: Icon }) => (
                <div
                  key={key}
                  className="bg-card flex items-center justify-between gap-3 rounded-xl border p-4"
                >
                  <div className="flex items-center gap-3">
                    <Icon
                      className="text-muted-foreground size-4"
                      aria-hidden="true"
                    />
                    <h2 className="text-sm font-medium">{label}</h2>
                  </div>
                  <p className="text-xl font-semibold tabular-nums">
                    {data.reconciliation[key].toLocaleString('en-IN')}
                  </p>
                </div>
              ))}
            </section>
            <section className="bg-card min-w-0 rounded-xl border">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4">
                <div>
                  <h2 className="text-sm font-semibold">
                    Bank-wise Net Movement
                  </h2>
                  <p className="text-muted-foreground mt-1 text-xs">
                    {data.overview.totalBanks} total banks ·{' '}
                    {data.overview.activeBanks} active · global bank counts
                  </p>
                </div>
                <Link href="/banks" className={linkClass}>
                  View Banks
                </Link>
              </div>
              <div
                className="max-h-80 overflow-auto border-t"
                role="region"
                aria-label="Bank net movement"
                tabIndex={0}
              >
                <Table className="min-w-130">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Bank</TableHead>
                      <TableHead>Status</TableHead>
                      <TableHead className="text-right">Net Movement</TableHead>
                      <TableHead className="text-right">Transactions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.bankSummary.length ? (
                      data.bankSummary.map((bank) => (
                        <TableRow key={bank.bankId}>
                          <TableCell className="max-w-56 truncate font-medium">
                            {bank.name}
                          </TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'rounded-md px-2 py-1 text-xs',
                                bank.isActive
                                  ? 'bg-primary/10 text-primary'
                                  : 'bg-muted text-muted-foreground',
                              )}
                            >
                              {bank.isActive ? 'Active' : 'Inactive'}
                            </span>
                          </TableCell>
                          <TableCell className="text-right whitespace-nowrap">
                            <FinancialValue
                              value={bank.netMovement}
                              kind="net"
                            />
                          </TableCell>
                          <TableCell className="text-right tabular-nums">
                            {bank.totalTransactions.toLocaleString('en-IN')}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={4}
                          className="text-muted-foreground py-8 text-center"
                        >
                          No banks for the applied filters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>
            <section className="bg-card min-w-0 rounded-xl border">
              <div className="flex items-center justify-between gap-3 p-4">
                <h2 className="text-sm font-semibold">Recent Transactions</h2>
                <Link href="/transactions" className={linkClass}>
                  View All
                </Link>
              </div>
              <div
                className="overflow-x-auto border-t"
                role="region"
                aria-label="Recent transactions"
                tabIndex={0}
              >
                <Table className="min-w-160">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Date</TableHead>
                      <TableHead>Party</TableHead>
                      <TableHead>Bank</TableHead>
                      <TableHead>Type</TableHead>
                      <TableHead className="text-right">Amount</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {data.recentTransactions.length ? (
                      data.recentTransactions.map((transaction) => (
                        <TableRow key={transaction._id}>
                          <TableCell className="whitespace-nowrap tabular-nums">
                            {formatTransactionDate(transaction.date)}
                          </TableCell>
                          <TableCell className="max-w-56 truncate font-medium">
                            {transaction.party}
                          </TableCell>
                          <TableCell>{transaction.bank?.name ?? '—'}</TableCell>
                          <TableCell>
                            <span
                              className={cn(
                                'rounded-md px-2 py-1 text-xs font-medium',
                                transaction.type === 'Credit'
                                  ? 'bg-primary/10 text-primary'
                                  : 'bg-destructive/10 text-destructive',
                              )}
                            >
                              {transaction.type}
                            </span>
                          </TableCell>
                          <TableCell
                            className={cn(
                              'text-right font-medium whitespace-nowrap tabular-nums',
                              transaction.type === 'Credit'
                                ? 'text-primary'
                                : 'text-destructive',
                            )}
                          >
                            {formatTransactionAmount(
                              transaction.amount,
                              transaction.type,
                            ) ?? '—'}
                          </TableCell>
                        </TableRow>
                      ))
                    ) : (
                      <TableRow>
                        <TableCell
                          colSpan={5}
                          className="text-muted-foreground py-8 text-center"
                        >
                          No transactions for the applied filters.
                        </TableCell>
                      </TableRow>
                    )}
                  </TableBody>
                </Table>
              </div>
            </section>
          </>
        )
      )}
    </div>
  );
}
