import {
  rowSelectionFeature,
  rowPaginationFeature,
  rowSortingFeature,
  tableFeatures,
  type ColumnDef,
} from '@tanstack/react-table';
import {
  TransactionMatchControl,
  TransactionLockControl,
} from '@/components/transactions/transaction-status-controls';
import { Tooltip } from '@/components/ui/tooltip';
import { cn } from '@/lib/utils';
import type { Transaction } from '@/types/transaction';
import {
  formatTransactionAmount,
  formatTransactionDate,
} from '@/utils/transaction-format';

export const transactionFeatures = tableFeatures({
  rowSelectionFeature,
  rowPaginationFeature,
  rowSortingFeature,
});
export const PAGE_SIZES = [10, 25, 50, 100] as const;
export const SORT_FIELDS = ['date', 'party', 'amount', 'createdAt'] as const;

type TransactionType = 'Credit' | 'Debit';
const tone: Record<TransactionType, string> = {
  Credit: 'text-emerald-700 dark:text-emerald-300',
  Debit: 'text-red-700 dark:text-red-300',
};

export const transactionColumns: ColumnDef<
  typeof transactionFeatures,
  Transaction
>[] = [
  {
    accessorKey: 'date',
    header: 'Date',
    enableSorting: true,
    cell: ({ row }) => (
      <span className="whitespace-nowrap tabular-nums">
        {formatTransactionDate(row.original.date)}
      </span>
    ),
  },
  {
    accessorKey: 'party',
    header: 'Party',
    enableSorting: true,
    cell: ({ row }) => {
      const note = row.original.description?.trim();
      return (
        <div className="w-52 xl:w-64">
          <p className="truncate font-medium" title={row.original.party}>
            {row.original.party}
          </p>
          {note && (
            <Tooltip content={note}>
              <span
                tabIndex={0}
                className="text-muted-foreground focus-visible:ring-ring mt-1 block truncate rounded-sm text-xs outline-none focus-visible:ring-2"
              >
                {note}
              </span>
            </Tooltip>
          )}
        </div>
      );
    },
  },
  // {
  //   accessorKey: 'firm',
  //   header: 'Firm',
  //   enableSorting: true,
  //   cell: ({ row }) => (
  //     <span
  //       className="block max-w-40 truncate"
  //       title={row.original.firm ?? undefined}
  //     >
  //       {row.original.firm?.trim() || '—'}
  //     </span>
  //   ),
  // },
  {
    id: 'bank',
    header: 'Bank',
    enableSorting: false,
    cell: ({ row }) =>
      row.original.bank?.name ? (
        <span
          className="bg-muted text-muted-foreground inline-block max-w-36 truncate rounded-md border px-2 py-1 text-xs"
          title={row.original.bank.name}
        >
          {row.original.bank.name}
        </span>
      ) : (
        '—'
      ),
  },
  {
    id: 'type',
    header: 'Type',
    enableSorting: false,
    cell: ({ row }) => {
      const type = row.original.type;

      return (
        <span
          className={cn(
            'rounded-md px-2 py-1 text-[11px] font-semibold tracking-wide',
            tone[type],
            type === 'Credit' ? 'bg-emerald-500/10' : 'bg-red-500/10',
          )}
        >
          {type}
        </span>
      );
    },
  },
  {
    accessorKey: 'amount',
    header: 'Amount',
    enableSorting: true,
    cell: ({ row }) => {
      const type = row.original.type;
      const amount = formatTransactionAmount(row.original.amount, type);
      return (
        <span
          className={cn(
            'block text-right font-medium whitespace-nowrap tabular-nums',
            amount ? tone[row.original.type] : 'text-muted-foreground',
          )}
        >
          {amount ?? 'Unavailable'}
        </span>
      );
    },
  },
  {
    accessorKey: 'isMatched',
    header: 'Matched',
    enableSorting: false,
    cell: ({ row }) => <TransactionMatchControl transaction={row.original} />,
  },
  {
    accessorKey: 'isLocked',
    header: 'Locked',
    enableSorting: false,
    cell: ({ row }) => <TransactionLockControl transaction={row.original} />,
  },
];
