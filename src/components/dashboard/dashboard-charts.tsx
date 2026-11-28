'use client';

import {
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  ResponsiveContainer,
  Tooltip,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import type { DashboardSummary } from '@/types/dashboard';
import { formatTransactionAmount } from '@/utils/transaction-format';

const credit = 'var(--primary)';
const debit = 'var(--destructive)';
const tooltipClass =
  'bg-popover text-popover-foreground rounded-lg border p-3 text-xs shadow-md';
const amount = (value: string) =>
  formatTransactionAmount(value) ?? 'Unavailable';
const netAmount = (value: string) => {
  const formatted = amount(value);
  return formatted.startsWith('₹') && /[1-9]/.test(formatted)
    ? `+${formatted}`
    : formatted;
};
const chartNumber = (value: string) => Number(value); // Approximate chart geometry only; labels retain exact strings.
const compact = new Intl.NumberFormat('en-IN', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function Donut({
  rows,
  label,
}: {
  rows: { name: string; value: number; display: string; fill: string }[];
  label: string;
}) {
  const valid = rows.every(
    (row) => Number.isFinite(row.value) && row.value >= 0,
  );
  const empty = rows.every((row) => row.value === 0);
  return (
    <div>
      {!valid || empty ? (
        <p className="text-muted-foreground flex h-48 items-center justify-center text-sm">
          {empty
            ? 'No activity for this period.'
            : 'Values exceed the chart display range.'}
        </p>
      ) : (
        <div className="h-48 min-w-0" role="img" aria-label={label}>
          <ResponsiveContainer width="100%" height="100%" minWidth={0}>
            <PieChart accessibilityLayer>
              <Pie
                data={rows}
                dataKey="value"
                nameKey="name"
                innerRadius="60%"
                outerRadius="85%"
                stroke="var(--card)"
                isAnimationActive={false}
              >
                {rows.map((row) => (
                  <Cell key={row.name} fill={row.fill} />
                ))}
              </Pie>
              <Tooltip
                content={({ active, payload }) => {
                  const row = rows.find(
                    (item) => item.name === payload?.[0]?.name,
                  );
                  return active && row ? (
                    <div className={tooltipClass}>
                      {row.name}: {row.display}
                    </div>
                  ) : null;
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      )}
      <dl className="mt-2 space-y-2 text-sm">
        {rows.map((row) => (
          <div key={row.name} className="flex flex-wrap justify-between gap-2">
            <dt className="text-muted-foreground flex items-center gap-2">
              <span
                className="size-2 rounded-full"
                style={{ background: row.fill }}
              />
              {row.name}
            </dt>
            <dd className="font-medium break-all tabular-nums">
              {row.display}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

export function DashboardCharts({
  data,
  hasDates,
}: {
  data: DashboardSummary;
  hasDates: boolean;
}) {
  const rows = data.cashFlow.map((row) => ({
    ...row,
    credit: chartNumber(row.totalCredit),
    debit: chartNumber(row.totalDebit),
  }));
  const valid = rows.every(
    (row) => Number.isFinite(row.credit) && Number.isFinite(row.debit),
  );
  const activity = rows.some((row) => row.credit !== 0 || row.debit !== 0);
  const { matchedTransactions: matched, unmatchedTransactions: unmatched } =
    data.reconciliation;
  const percentage =
    matched + unmatched
      ? Math.round((matched / (matched + unmatched)) * 100)
      : 0;
  return (
    <div className="grid min-w-0 gap-4 lg:grid-cols-2">
      <section className="bg-card min-w-0 rounded-xl border p-4 lg:col-span-2">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold">Monthly Cash Flow</h2>
            <p className="text-muted-foreground mt-1 text-xs">
              {hasDates
                ? 'Monthly activity within the applied date range.'
                : 'Last six months, including the current month. Overview totals above are all-time.'}
            </p>
          </div>
          <p className="text-xs">
            <span className="text-primary">● Credit</span>
            <span className="text-destructive ml-3">● Debit</span>
          </p>
        </div>
        {!valid || !activity ? (
          <p className="text-muted-foreground flex h-64 items-center justify-center text-sm">
            {!valid
              ? 'Values exceed the chart display range.'
              : 'No cash flow for this period.'}
          </p>
        ) : (
          <div
            className="mt-4 h-64 min-w-0"
            role="img"
            aria-label="Monthly credit and debit in INR"
          >
            <ResponsiveContainer width="100%" height="100%" minWidth={0}>
              <BarChart
                data={rows}
                accessibilityLayer
                margin={{ top: 8, right: 8, left: 0, bottom: 0 }}
              >
                <CartesianGrid stroke="var(--border)" vertical={false} />
                <XAxis
                  dataKey="month"
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={20}
                />
                <YAxis
                  tickFormatter={(value: number) => compact.format(value)}
                  tick={{ fill: 'var(--muted-foreground)', fontSize: 11 }}
                  tickLine={false}
                  axisLine={false}
                  width={60}
                />
                <Tooltip
                  cursor={{ fill: 'var(--muted)' }}
                  content={({ active, label }) => {
                    const row = data.cashFlow.find(
                      (item) => item.month === label,
                    );
                    return active && row ? (
                      <div className={tooltipClass}>
                        <p className="mb-2 font-medium">{row.month}</p>
                        <p>Credit: {amount(row.totalCredit)}</p>
                        <p>Debit: {amount(row.totalDebit)}</p>
                        <p>Net: {netAmount(row.netMovement)}</p>
                        <p>
                          Transactions:{' '}
                          {row.totalTransactions.toLocaleString('en-IN')}
                        </p>
                      </div>
                    ) : null;
                  }}
                />
                <Bar
                  dataKey="credit"
                  name="Credit"
                  fill={credit}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
                <Bar
                  dataKey="debit"
                  name="Debit"
                  fill={debit}
                  radius={[3, 3, 0, 0]}
                  maxBarSize={32}
                  isAnimationActive={false}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </section>
      <section className="bg-card min-w-0 rounded-xl border p-4">
        <h2 className="text-sm font-semibold">Credit vs Debit</h2>
        <Donut
          label="Credit versus debit for the overview period"
          rows={[
            {
              name: 'Credit',
              value: chartNumber(data.overview.totalCredit),
              display: amount(data.overview.totalCredit),
              fill: credit,
            },
            {
              name: 'Debit',
              value: chartNumber(data.overview.totalDebit),
              display: amount(data.overview.totalDebit),
              fill: debit,
            },
          ]}
        />
      </section>
      <section className="bg-card min-w-0 rounded-xl border p-4">
        <div className="flex justify-between gap-2">
          <h2 className="text-sm font-semibold">Reconciliation</h2>
          <span className="text-primary text-xs font-medium">
            {percentage}% matched
          </span>
        </div>
        <Donut
          label={`Reconciliation: ${percentage}% matched`}
          rows={[
            {
              name: 'Matched',
              value: matched,
              display: matched.toLocaleString('en-IN'),
              fill: credit,
            },
            {
              name: 'Unmatched',
              value: unmatched,
              display: unmatched.toLocaleString('en-IN'),
              fill: 'var(--muted-foreground)',
            },
          ]}
        />
      </section>
    </div>
  );
}
