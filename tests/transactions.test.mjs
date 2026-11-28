import assert from 'node:assert/strict';
import { test } from 'node:test';
import fs from 'node:fs';
import ts from 'typescript';

const source = ts.transpileModule(
  fs.readFileSync(
    new URL('../src/utils/transaction-format.ts', import.meta.url),
    'utf8',
  ),
  {
    compilerOptions: {
      module: ts.ModuleKind.ESNext,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;
const { formatTransactionAmount, formatTransactionDate } = await import(
  `data:text/javascript;base64,${Buffer.from(source).toString('base64')}`
);

test('Decimal128 formatting preserves the API amount without inferring a transaction type', () => {
  assert.equal(
    formatTransactionAmount({ $numberDecimal: '25000' }),
    '₹25,000.00',
  );
  assert.equal(
    formatTransactionAmount({ $numberDecimal: '1234567.89' }),
    '₹12,34,567.89',
  );
  assert.equal(
    formatTransactionAmount({ $numberDecimal: '-1234567.89' }),
    '−₹12,34,567.89',
  );
  assert.equal(formatTransactionAmount('0.1'), '₹0.10');
  assert.equal(formatTransactionAmount('1.2300'), '₹1.23');
});

test('values beyond Number precision remain exact through all 34 Decimal128 digits', () => {
  const amount = '12345678901234567890123456789012.34';
  const formatted = formatTransactionAmount({ $numberDecimal: amount });
  assert.equal(formatted.replaceAll(',', ''), `₹${amount}`);
  assert.equal(
    formatTransactionAmount('9007199254740993.01'),
    '₹9,00,71,99,25,47,40,993.01',
  );
});

test('scientific notation and sub-paise precision are expanded without rounding', () => {
  assert.equal(formatTransactionAmount('1.2345E+6'), '₹12,34,500.00');
  assert.equal(formatTransactionAmount('-1.234E-4'), '−₹0.0001234');
  assert.equal(
    formatTransactionAmount('1.230000000000000000000000000000001'),
    '₹1.230000000000000000000000000000001',
  );
  assert.equal(formatTransactionAmount('1E-6176').length, 6179);
});

test('zero is neutral, including negative zero; malformed and nonfinite values are unavailable', () => {
  for (const amount of ['0', '-0.00', '+0E+12'])
    assert.equal(formatTransactionAmount(amount), '₹0.00');
  for (const amount of [
    'NaN',
    'Infinity',
    '-Infinity',
    '',
    'abc',
    '1E+999999',
    '1,000',
  ])
    assert.equal(formatTransactionAmount(amount), null);
});

test('calendar dates preserve the serialized day in every client timezone', () => {
  for (const timezone of ['UTC', 'Asia/Kolkata', 'America/Los_Angeles']) {
    const previous = process.env.TZ;
    process.env.TZ = timezone;
    try {
      assert.equal(
        formatTransactionDate('2026-01-01T00:00:00.000Z'),
        '01-01-2026',
      );
      assert.equal(formatTransactionDate('2024-02-29'), '29-02-2024');
      assert.equal(
        formatTransactionDate('2026-12-31T23:30:00-08:00'),
        '31-12-2026',
      );
      assert.equal(formatTransactionDate('invalid'), '—');
    } finally {
      if (previous === undefined) delete process.env.TZ;
      else process.env.TZ = previous;
    }
  }
});
