'use client';

import { useEffect, useState } from 'react';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dropdown } from '@/components/common/dropdown';
import { DatePicker } from '@/components/common/date-picker';
import { useTransactionBanks } from '@/hooks/use-transactions';
import type { TransactionFilters } from '@/types/transaction';

export const EMPTY_FILTERS: TransactionFilters = {
  search: '',
  party: '',
  bank: '',
  type: '',
  fromDate: '',
  toDate: '',
  minAmount: '',
  maxAmount: '',
  isMatched: '',
  isLocked: '',
  isDeleted: '',
};

const labels: Record<keyof TransactionFilters, string> = {
  search: 'Search',
  party: 'Party',
  bank: 'Bank',
  type: 'Type',
  fromDate: 'From',
  toDate: 'To',
  minAmount: 'Minimum amount',
  maxAmount: 'Maximum amount',
  isMatched: 'Matched',
  isLocked: 'Locked',
  isDeleted: 'Deleted',
};
const statusFields = ['isMatched', 'isLocked'] as const;

function validateRange(filters: TransactionFilters): string | null {
  for (const field of ['minAmount', 'maxAmount'] as const) {
    if (filters[field] && !/^\d{1,12}(?:\.\d{1,2})?$/.test(filters[field])) {
      return `${labels[field]} must be a non-negative amount with up to 12 digits and 2 decimal places.`;
    }
  }
  if (filters.minAmount && filters.maxAmount) {
    const paise = (value: string) => {
      const [whole = '0', fraction = ''] = value.split('.');
      return BigInt(whole + fraction.padEnd(2, '0'));
    };
    if (paise(filters.minAmount) > paise(filters.maxAmount))
      return 'Minimum amount cannot exceed maximum amount.';
  }
  if (filters.fromDate && filters.toDate && filters.fromDate > filters.toDate)
    return 'From date cannot be after to date.';
  return null;
}

export function TransactionFilterToolbar({
  value,
  onChange,
}: {
  value: TransactionFilters;
  onChange: (filters: TransactionFilters) => void;
}) {
  const [draft, setDraft] = useState(value);
  const [advanced, setAdvanced] = useState(false);
  const banks = useTransactionBanks();
  const error = validateRange(draft);
  const pending = JSON.stringify(draft) !== JSON.stringify(value);
  const active = (Object.keys(value) as (keyof TransactionFilters)[]).filter(
    (key) => value[key] !== '',
  );

  useEffect(() => {
    if (!pending || error) return;
    const timer = setTimeout(() => onChange(draft), 400);
    return () => clearTimeout(timer);
  }, [draft, error, pending, onChange]);

  function update<K extends keyof TransactionFilters>(
    key: K,
    nextValue: TransactionFilters[K],
    immediate = false,
  ) {
    const next = { ...draft, [key]: nextValue };
    setDraft(next);
    // Selects/chip removal apply immediately without flushing pending text input.
    const applied =
      key === 'fromDate' || key === 'toDate'
        ? { ...value, fromDate: next.fromDate, toDate: next.toDate }
        : { ...value, [key]: nextValue };
    if (immediate && !validateRange(applied)) onChange(applied);
  }

  function clearAll() {
    setDraft(EMPTY_FILTERS);
    onChange(EMPTY_FILTERS);
  }

  function displayValue(key: keyof TransactionFilters): string {
    if (key === 'bank')
      return (
        banks.data?.find((bank) => bank._id === value.bank)?.name ??
        'Selected bank'
      );
    if (typeof value[key] === 'boolean') return value[key] ? 'Yes' : 'No';
    if (key === 'fromDate' || key === 'toDate')
      return String(value[key]).split('-').reverse().join('-');
    return String(value[key]);
  }

  return (
    <section aria-label="Transaction filters" className="bg-card space-y-4 rounded-xl border p-4" >
      <div className="grid min-w-0 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-12">
        <label className="min-w-0 space-y-1.5 text-sm font-medium 2xl:col-span-3">
          Search
          <span className="relative block">
            <Search
              className="text-muted-foreground pointer-events-none absolute top-3 left-3 size-4"
              aria-hidden="true"
            />
            <Input
              type="search"
              className="h-10 pl-9 text-sm"
              placeholder="Party or bank"
              value={draft.search}
              maxLength={100}
              onChange={(event) => update('search', event.target.value)}
            />
          </span>
        </label>
        <label className="min-w-0 space-y-1.5 text-sm font-medium 2xl:col-span-2">
          Party
          <Input
            className="h-10 text-sm"
            placeholder="Party name"
            value={draft.party}
            maxLength={150}
            onChange={(event) => update('party', event.target.value)}
          />
        </label>
        <Dropdown
          label="Bank"
          className="2xl:col-span-2"
          value={draft.bank}
          loading={banks.isPending}
          disabled={banks.isError}
          placeholder="All banks"
          options={[
            {
              label: banks.isError ? 'Banks unavailable' : 'All banks',
              value: '',
            },
            ...(banks.data ?? []).map((bank) => ({
              label: bank.name,
              value: bank._id,
            })),
          ]}
          onChange={(bank) => update('bank', bank, true)}
        />
        <Dropdown
          label="Type"
          className="2xl:col-span-2"
          value={draft.type}
          placeholder="All types"
          options={[
            { label: 'All types', value: '' },
            { label: 'Credit', value: 'Credit' },
            { label: 'Debit', value: 'Debit' },
          ]}
          onChange={(type) => {
            if (type === '' || type === 'Credit' || type === 'Debit')
              update('type', type, true);
          }}
        />
        <fieldset className="grid min-w-0 grid-cols-2 gap-2 sm:col-span-2 2xl:col-span-3">
          <legend className="sr-only">Date range</legend>
          <DatePicker
            label="From date"
            value={draft.fromDate}
            maxDate={draft.toDate}
            error={
              draft.fromDate && draft.toDate && draft.fromDate > draft.toDate
                ? 'From date cannot be after to date.'
                : ''
            }
            onChange={(date) => update('fromDate', date, true)}
          />
          <DatePicker
            label="To date"
            value={draft.toDate}
            minDate={draft.fromDate}
            onChange={(date) => update('toDate', date, true)}
          />
        </fieldset>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <Button
          variant="ghost"
          className="h-8 px-2 text-xs"
          aria-expanded={advanced}
          aria-controls="advanced-transaction-filters"
          onClick={() => setAdvanced(!advanced)}
        >
          <SlidersHorizontal aria-hidden="true" />
          Advanced filters
        </Button>
        {(active.length > 0 || pending) && (
          <Button
            variant="ghost"
            className="text-muted-foreground h-8 px-2 text-xs"
            onClick={clearAll}
          >
            Clear all
          </Button>
        )}
        {pending && !error && (
          <span role="status" className="text-muted-foreground text-xs">
            Applying filters…
          </span>
        )}
      </div>
      {advanced && (
        <div
          id="advanced-transaction-filters"
          className="grid gap-3 border-t pt-4 sm:grid-cols-2 lg:grid-cols-5"
        >
          {(['minAmount', 'maxAmount'] as const).map((field) => (
            <label
              key={field}
              className="min-w-0 space-y-1.5 text-sm font-medium"
            >
              {labels[field]} (₹)
              <Input
                className="h-10 text-sm"
                inputMode="decimal"
                placeholder="Any amount"
                maxLength={15}
                value={draft[field]}
                aria-describedby={
                  error ? 'transaction-filter-error' : undefined
                }
                onChange={(event) => update(field, event.target.value)}
              />
            </label>
          ))}
          {statusFields.map((field) => (
            <Dropdown
              key={field}
              label={labels[field]}
              value={String(draft[field])}
              placeholder="Any status"
              options={[
                { label: 'Any status', value: '' },
                {
                  label: field === 'isMatched' ? 'Matched' : 'Locked',
                  value: 'true',
                },
                {
                  label: field === 'isMatched' ? 'Unmatched' : 'Unlocked',
                  value: 'false',
                },
              ]}
              onChange={(status) =>
                update(field, status === '' ? '' : status === 'true', true)
              }
            />
          ))}
        </div>
      )}
      {error && (
        <p
          id="transaction-filter-error"
          role="alert"
          className="text-destructive text-xs"
        >
          {error} Previously applied filters remain in use.
        </p>
      )}
      {banks.isError && (
        <div
          role="alert"
          className="text-muted-foreground flex items-center gap-2 text-xs"
        >
          Unable to load bank options.
          <Button
            variant="ghost"
            className="h-8 px-2 text-xs"
            disabled={banks.isFetching}
            onClick={() => void banks.refetch()}
          >
            Retry banks
          </Button>
        </div>
      )}
      {active.length > 0 && (
        <ul
          aria-label="Active filters"
          className="flex flex-wrap gap-2 border-t pt-3"
        >
          {active.map((key) => (
            <li
              key={key}
              className="bg-primary/5 text-primary border-primary/15 inline-flex max-w-full items-center gap-1 rounded-md border pl-2.5 text-xs"
            >
              <span
                className="truncate"
                title={`${labels[key]}: ${displayValue(key)}`}
              >
                {labels[key]}: {displayValue(key)}
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 shrink-0"
                aria-label={`Remove ${labels[key]} filter`}
                onClick={() => update(key, '', true)}
              >
                <X className="size-3.5" aria-hidden="true" />
              </Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
