import type { DecimalAmount } from '@/types/transaction';

const indianInteger = new Intl.NumberFormat('en-IN', {
  maximumFractionDigits: 0,
});

type TransactionType = 'Credit' | 'Debit';

/** Expand Decimal128 exactly, including exponent notation. Never convert money to Number. */
export function formatTransactionAmount(
  amount: DecimalAmount,
  type?: TransactionType,
): string | null {
  const raw = typeof amount === 'string' ? amount : amount?.$numberDecimal;

  if (typeof raw !== 'string') return null;

  const match = /^([+-]?)(\d+)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(raw);

  if (!match) return null;
  const whole = match[2] ?? '';
  const fraction = match[3] ?? '';
  // Only the bounded base-10 exponent is parsed numerically, never the coefficient.
  const exponent = Number(match[4] ?? 0);

  if (
    !Number.isInteger(exponent) ||
    Math.abs(exponent) > 6176 ||
    whole.length + fraction.length > 6200
  )
    return null;
  const digits = whole + fraction;
  const point = whole.length + exponent;
  const integer =
    point <= 0
      ? '0'
      : point >= digits.length
        ? digits + '0'.repeat(point - digits.length)
        : digits.slice(0, point);
  const decimals =
    point <= 0
      ? '0'.repeat(-point) + digits
      : point >= digits.length
        ? ''
        : digits.slice(point);
  const exactFraction = decimals.replace(/0+$/, '').padEnd(2, '0');
  const zero = !/[1-9]/.test(digits);

  // Explicit transaction types retain the table's existing sign convention.
  // Totals have no type: preserve the sign supplied in the decimal string.
  const sign = type
    ? !zero && type === 'Credit'
      ? '+'
      : '-'
    : !zero && match[1] === '-'
      ? '−'
      : '';

  return `${sign}₹${indianInteger.format(BigInt(integer))}.${exactFraction}`;
}

/** Preserve the backend's serialized calendar day instead of applying browser timezone offsets. */
export function formatTransactionDate(value: string): string {
  const match = /^(\d{4})-(\d{2})-(\d{2})(?:T|$)/.exec(value);
  return match ? `${match[3]}-${match[2]}-${match[1]}` : '—';
}
