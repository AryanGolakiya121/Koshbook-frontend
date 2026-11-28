'use client';

import { useCallback, useMemo, useState } from 'react';
import {
  useTable,
  type PaginationState,
  type SortingState,
} from '@tanstack/react-table';
import {
  Trash2,
  MoreHorizontal,
  Pencil,
  Plus,
  ArrowDown,
  ArrowDownLeft,
  ArrowUpRight,
  Wallet,
  ArrowUp,
  ArrowUpDown,
  ChevronFirst,
  ChevronLast,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  ReceiptText,
  TriangleAlert,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table';
import { TooltipProvider } from '@/components/ui/tooltip';
import {
  PAGE_SIZES,
  SORT_FIELDS,
  transactionColumns,
  transactionFeatures,
} from '@/components/transactions/transaction-columns';
import { useTransactions } from '@/hooks/use-transactions';
import { DeleteTransactionDialog } from '@/components/transactions/delete-transaction-dialog';
import { TransactionPdfDialog } from '@/components/transactions/transaction-pdf-dialog';
import { TransactionDialog } from '@/components/transactions/add-transaction-dialog';
import {
  EMPTY_FILTERS,
  TransactionFilterToolbar,
} from '@/components/transactions/transaction-filters';
import type { Transaction, TransactionFilters } from '@/types/transaction';
import { getErrorMessage } from '@/lib/api-error';
import { cn } from '@/lib/utils';
import { formatTransactionAmount } from '@/utils/transaction-format';

export function TransactionList() {
  const [deleting, setDeleting] = useState<Transaction | null>(null);
  const [dialog, setDialog] = useState<{ transaction?: Transaction } | null>(
    null,
  );
  const columns = useMemo<typeof transactionColumns>(
    () => [
      ...transactionColumns,
      {
        id: 'actions',
        header: 'Actions',
        enableSorting: false,
        cell: ({ row }) => (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                aria-label={`Actions for ${row.original.party}`}
              >
                <MoreHorizontal className="size-4" aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-48">
              <DropdownMenuItem
                disabled={row.original.isLocked || row.original.isDeleted}
                onSelect={() => setDialog({ transaction: row.original })}
              >
                <Pencil aria-hidden="true" />
                Edit Transaction
              </DropdownMenuItem>
              <DropdownMenuItem
                className="text-destructive focus:bg-destructive/10 focus:text-destructive"
                disabled={row.original.isLocked || row.original.isDeleted}
                onSelect={() => setDeleting(row.original)}
              >
                <Trash2 aria-hidden="true" />
                Delete Transaction
              </DropdownMenuItem>
              {(row.original.isLocked || row.original.isDeleted) && (
                <p className="text-muted-foreground px-3 py-2 text-xs">
                  {row.original.isLocked
                    ? 'Locked transactions cannot be edited or deleted.'
                    : 'Deleted transactions cannot be edited or deleted.'}
                </p>
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        ),
      },
    ],
    [],
  );
  const [pagination, setPagination] = useState<PaginationState>({
    pageIndex: 0,
    pageSize: 10,
  });
  const [sorting, setSorting] = useState<SortingState>([
    { id: 'date', desc: true },
  ]);
  const [filters, setFilters] = useState<TransactionFilters>(EMPTY_FILTERS);
  const onFiltersChange = useCallback((next: TransactionFilters) => {
    setFilters(next);
    setPagination((current) => ({ ...current, pageIndex: 0 }));
  }, []);
  const hasFilters = Object.values(filters).some((value) => value !== '');
  const sort = sorting[0];
  const query = useTransactions({
    ...filters,
    page: pagination.pageIndex + 1,
    limit: pagination.pageSize,
    sortBy: SORT_FIELDS.find((field) => field === sort?.id) ?? 'date',
    sortOrder: sort?.desc === false ? 'asc' : 'desc',
  });
  const data = query.data;
  // A confirmed deletion can leave the current page beyond the new last page.
  if (
    data &&
    query.isSuccess &&
    !query.isPlaceholderData &&
    !query.isFetching &&
    pagination.pageIndex > Math.max(0, data.totalPages - 1)
  ) {
    setPagination({
      ...pagination,
      pageIndex: Math.max(0, data.totalPages - 1),
    });
  }

  const table = useTable({
    features: transactionFeatures,
    columns,
    data: data?.transactions ?? [],
    getRowId: (row) => row._id,
    state: { pagination, sorting },
    onPaginationChange: setPagination,
    onSortingChange: (updater) => {
      setSorting(updater);
      setPagination((current) => ({ ...current, pageIndex: 0 }));
    },
    manualPagination: true,
    manualSorting: true,
    enableMultiSort: false,
    enableSortingRemoval: false,
    sortDescFirst: false,
    autoResetPageIndex: false,
    rowCount: data?.totalCount ?? 0,
    pageCount: data?.totalPages ?? 0,
  });
  const busy = query.isFetching;
  // Use response metadata while previous rows remain visible during page transitions.
  const start = data?.transactions.length
    ? (data.currentPage - 1) * data.limit + 1
    : 0;
  const end = data
    ? Math.min(start + data.transactions.length - 1, data.totalCount)
    : 0;
  return (
    <TooltipProvider delayDuration={200}>
      {deleting && (
        <DeleteTransactionDialog
          transaction={deleting}
          onClose={() => setDeleting(null)}
        />
      )}
      <div className="min-w-0 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">
              Transactions
            </h1>
            <p className="text-muted-foreground mt-2 text-sm">
              Review your ledger entries and their current status.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="outline"
              disabled={busy}
              onClick={() => void query.refetch()}
            >
              <RefreshCw
                className={cn(
                  'size-4',
                  busy && 'animate-spin motion-reduce:animate-none',
                )}
                aria-hidden="true"
              />
              Refresh
            </Button>
            <TransactionPdfDialog request={{ ...filters, page: pagination.pageIndex + 1, limit: pagination.pageSize, sortBy: SORT_FIELDS.find((field) => field === sort?.id) ?? 'date', sortOrder: sort?.desc === false ? 'asc' : 'desc' }} />
            <Button onClick={() => setDialog({})}>
              <Plus aria-hidden="true" />
              Add Transaction
            </Button>
            {dialog && (
              <TransactionDialog {...dialog} onClose={() => setDialog(null)} />
            )}
          </div>
        </div>
        <section
          aria-label="Transaction summary"
          aria-busy={query.isPending || query.isFetching}
          className="grid min-w-0 gap-3 sm:grid-cols-3"
        >
          {(
            [
              { key: 'received', label: 'Total Received', icon: ArrowDownLeft },
              { key: 'paid', label: 'Total Paid', icon: ArrowUpRight },
              { key: 'net', label: 'Net Amount', icon: Wallet },
            ] as const
          ).map(({ key, label, icon: Icon }) => {
            const loading = query.isPending || query.isPlaceholderData;
            const raw = data?.totals?.[key];
            const formatted = !query.isError && raw !== undefined ? formatTransactionAmount(raw) : null;
            const zero = formatted !== null && !/[1-9]/.test(formatted);
            const negative = formatted?.startsWith('−') ?? false;
            const unsigned = formatted?.replace(/^[+−-]/, '');
            const amount =
              formatted === null
                ? null
                : key === 'net'
                  ? `${zero ? '' : negative ? '−' : '+'}${unsigned}`
                  : unsigned;
            const tone =
              key === 'received' || (key === 'net' && !zero && !negative)
                ? 'text-emerald-700 dark:text-emerald-300'
                : key === 'paid' || (key === 'net' && negative)
                  ? 'text-red-700 dark:text-red-300'
                  : 'text-muted-foreground';
            return (
              <div
                key={key}
                className="bg-card min-w-0 rounded-xl border p-4 sm:p-5"
              >
                <div className="flex items-center justify-between gap-3">
                  <h2 className="text-muted-foreground text-sm font-medium">
                    {label}
                  </h2>
                  <Icon
                    className="text-muted-foreground size-4 shrink-0"
                    aria-hidden="true"
                  />
                </div>
                {loading ? (
                  <div
                    role="status"
                    aria-label={`Loading ${label}`}
                    className="bg-muted mt-3 h-7 w-36 max-w-full rounded motion-safe:animate-pulse"
                  />
                ) : (
                  <p
                    className={cn(
                      'mt-3 text-xl font-semibold tracking-tight wrap-anywhere tabular-nums',
                      amount ? tone : 'text-muted-foreground',
                    )}
                  >
                    {amount ?? 'Unavailable'}
                  </p>
                )}
                <p className="text-muted-foreground mt-2 text-xs">
                  {query.isError
                    ? 'Unable to load totals. Retry below.'
                    : loading || query.isFetching
                      ? 'Updating totals…'
                      : formatted === null
                        ? 'Totals not available'
                        : 'Across matching transactions'}
                </p>
              </div>
            );
          })}
        </section>
        <TransactionFilterToolbar value={filters} onChange={onFiltersChange} />
        <section
          aria-label="Transaction listing"
          className="bg-card min-w-0 overflow-hidden rounded-xl border"
        >
          <div className="flex min-h-12 items-center justify-between gap-3 border-b px-4 py-3 text-sm">
            <h2 className="font-medium">All transactions</h2>
            <span role="status" className="text-muted-foreground text-xs">
              {busy
                ? query.isPlaceholderData
                  ? 'Updating results · showing previous results'
                  : 'Loading transactions…'
                : data
                  ? `${data.totalCount.toLocaleString('en-IN')} records`
                  : ''}
            </span>
          </div>
          {query.isError && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-3 border-b px-4 py-4 text-sm"
            >
              <div className="flex items-center gap-2">
                <TriangleAlert
                  className="text-destructive size-4 shrink-0"
                  aria-hidden="true"
                />
                <span>
                  {getErrorMessage(query.error)}
                  {data ? ' Previously loaded records are shown.' : ''}
                </span>
              </div>
              <Button
                variant="outline"
                disabled={busy}
                onClick={() => void query.refetch()}
              >
                Retry
              </Button>
            </div>
          )}
          <div
            className="focus-visible:outline-ring max-h-[min(65dvh,48rem)] overflow-auto focus-visible:outline-2"
            role="region"
            aria-label="Scrollable transaction table"
            tabIndex={0}
            aria-busy={busy}
          >
            <Table className="min-w-262.5">
              <caption className="sr-only">
                Transactions. Amounts in Indian rupees; credit and debit are
                provided by the backend. Statuses are read-only.
              </caption>
              <TableHeader>
                {table.getHeaderGroups().map((group) => (
                  <TableRow key={group.id}>
                    {group.headers.map((header) => {
                      const sorted = header.column.getIsSorted();
                      return (
                        <TableHead
                          key={header.id}
                          scope="col"
                          className={cn(
                            header.column.id === 'amount' && 'text-right',
                            header.column.id === 'isLocked' && 'text-center',
                          )}
                          aria-sort={
                            sorted === 'asc'
                              ? 'ascending'
                              : sorted === 'desc'
                                ? 'descending'
                                : undefined
                          }
                        >
                          {header.column.getCanSort() ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={header.column.getToggleSortingHandler()}
                              className={cn(
                                'focus-visible:ring-ring inline-flex min-h-10 items-center gap-2 rounded-sm outline-none focus-visible:ring-2 disabled:opacity-60',
                                header.column.id === 'amount' && 'justify-end',
                              )}
                              aria-label={`Sort by ${String(header.column.columnDef.header)}, ${sorted === 'asc' ? 'descending' : 'ascending'}`}
                            >
                              <table.FlexRender header={header} />
                              {sorted === 'asc' ? (
                                <ArrowUp
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              ) : sorted === 'desc' ? (
                                <ArrowDown
                                  className="size-3.5"
                                  aria-hidden="true"
                                />
                              ) : (
                                <ArrowUpDown
                                  className="size-3.5 opacity-50"
                                  aria-hidden="true"
                                />
                              )}
                            </button>
                          ) : (
                            <table.FlexRender header={header} />
                          )}
                        </TableHead>
                      );
                    })}
                  </TableRow>
                ))}
              </TableHeader>
              <TableBody>
                {query.isPending
                  ? Array.from({ length: pagination.pageSize }, (_, index) => (
                      <TableRow key={index} aria-hidden="true">
                        {transactionColumns.map((_, column) => (
                          <TableCell key={column}>
                            <div className="bg-muted h-5 rounded motion-safe:animate-pulse" />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))
                  : table.getRowModel().rows.map((row) => (
                      <TableRow
                        key={row.id}
                        className={cn(
                          row.original.isMatched === true &&
                            'bg-primary/15 hover:bg-primary/20',
                        )}
                      >
                        {row.getAllCells().map((cell) => (
                          <TableCell
                            key={cell.id}
                            className={cn(
                              row.original.isMatched === true &&
                                'first:relative first:before:pointer-events-none first:before:absolute first:before:inset-y-0 first:before:left-0 first:before:border-l-2 first:before:border-l-primary',
                            )}
                          >
                            <table.FlexRender cell={cell} />
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
              </TableBody>
            </Table>
          </div>
          {!query.isPending &&
            !query.isError &&
            data?.transactions.length === 0 && (
              <div className="flex flex-col items-center gap-2 px-5 py-12 text-center">
                <ReceiptText
                  className="text-muted-foreground mb-1 size-6"
                  aria-hidden="true"
                />
                <h3 className="text-sm font-medium">
                  {data.totalCount === 0
                    ? hasFilters
                      ? 'No matching transactions'
                      : 'No transactions yet'
                    : 'No records on this page'}
                </h3>
                <p className="text-muted-foreground text-sm">
                  {data.totalCount === 0
                    ? hasFilters
                      ? 'Try changing or clearing your filters.'
                      : 'Transactions will appear here when they are available.'
                    : 'The list has changed. Return to the first page to see available records.'}
                </p>
                {data.totalCount > 0 && (
                  <Button
                    variant="outline"
                    onClick={() => table.setPageIndex(0)}
                  >
                    First page
                  </Button>
                )}
              </div>
            )}
          <div className="flex flex-wrap items-center justify-between gap-4 border-t px-4 py-3 text-sm">
            <p
              className="text-muted-foreground tabular-nums"
              aria-live="polite"
            >
              {data
                ? `${start.toLocaleString('en-IN')}–${Math.max(0, end).toLocaleString('en-IN')} of ${data.totalCount.toLocaleString('en-IN')}`
                : 'No records loaded'}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-muted-foreground flex items-center gap-2 text-xs">
                Rows per page
                <select
                  className="bg-background text-foreground focus-visible:ring-ring h-9 rounded-md border px-2 text-sm outline-none focus-visible:ring-2"
                  value={pagination.pageSize}
                  disabled={busy}
                  onChange={(event) =>
                    setPagination({
                      pageIndex: 0,
                      pageSize: Number(event.target.value),
                    })
                  }
                >
                  {PAGE_SIZES.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
              </label>
              <span className="text-muted-foreground text-xs tabular-nums">
                Page {data?.totalPages ? data.currentPage : 0} of{' '}
                {data?.totalPages ?? 0}
              </span>
              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9"
                  aria-label="First page"
                  disabled={busy || !table.getCanPreviousPage()}
                  onClick={() => table.setPageIndex(0)}
                >
                  <ChevronFirst aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9"
                  aria-label="Previous page"
                  disabled={busy || !table.getCanPreviousPage()}
                  onClick={() => table.previousPage()}
                >
                  <ChevronLeft aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9"
                  aria-label="Next page"
                  disabled={busy || !table.getCanNextPage()}
                  onClick={() => table.nextPage()}
                >
                  <ChevronRight aria-hidden="true" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="size-9"
                  aria-label="Last page"
                  disabled={busy || !table.getCanNextPage()}
                  onClick={() =>
                    table.setPageIndex(Math.max(0, (data?.totalPages ?? 1) - 1))
                  }
                >
                  <ChevronLast aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        </section>
      </div>
    </TooltipProvider>
  );
}
