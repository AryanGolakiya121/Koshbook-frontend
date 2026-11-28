import { listTransactions } from '@/services/transactions';
import { ApiError } from '@/lib/api-error';
import {
  formatTransactionAmount,
  formatTransactionDate,
} from '@/utils/transaction-format';
import type {
  TransactionList,
  TransactionListRequest,
  TransactionFilters,
  DecimalAmount,
} from '@/types/transaction';

export const PDF_EXPORT_LIMIT = 2000;
const pageSize = 100;

export async function fetchStatement(
  request: TransactionListRequest,
  signal: AbortSignal,
): Promise<TransactionList> {
  const first = await listTransactions(
    { ...request, page: 1, limit: pageSize },
    signal,
  );
  if (!Number.isInteger(first.totalCount) || first.totalCount < 0)
    throw new ApiError('The server returned an invalid record count.', null);
  if (!first.totalCount)
    throw new ApiError('No matching transactions to export.', null);
  if (first.totalCount > PDF_EXPORT_LIMIT)
    throw new ApiError(
      `Export is limited to ${PDF_EXPORT_LIMIT.toLocaleString('en-IN')} transactions. Narrow your filters and try again.`,
      null,
    );
  const pages = Math.ceil(first.totalCount / pageSize);
  const transactions: TransactionList['transactions'] = [];
  const ids = new Set<string>();
  function collect(result: TransactionList, page: number) {
    if (
      result.totalCount !== first.totalCount ||
      result.totalPages !== pages ||
      result.currentPage !== page ||
      result.limit !== pageSize ||
      result.totals.received !== first.totals.received ||
      result.totals.paid !== first.totals.paid ||
      result.totals.net !== first.totals.net ||
      result.transactions.length !==
        Math.min(pageSize, first.totalCount - (page - 1) * pageSize)
    ) {
      throw new ApiError(
        'Transactions changed or the server returned an incomplete page. Please retry the export.',
        null,
      );
    }
    for (const transaction of result.transactions) {
      if (!transaction._id || ids.has(transaction._id))
        throw new ApiError(
          'Duplicate transactions detected during export. Please retry.',
          null,
        );
      ids.add(transaction._id);
      transactions.push(transaction);
    }
  }
  collect(first, 1);
  for (let page = 2; page <= pages; page++) {
    signal.throwIfAborted();
    collect(
      await listTransactions({ ...request, page, limit: pageSize }, signal),
      page,
    );
  }
  // Recheck the initial page after fetching the rest to catch concurrent ledger changes.
  if (pages > 1) {
    const latest = await listTransactions(
      { ...request, page: 1, limit: pageSize },
      signal,
    );
    if (JSON.stringify(latest) !== JSON.stringify(first))
      throw new ApiError(
        'Transactions changed during export. Please retry.',
        null,
      );
  }
  return { ...first, transactions };
}

const filterLabels: Record<keyof TransactionFilters, string> = {
  search: 'Search',
  party: 'Party',
  bank: 'Bank',
  type: 'Type',
  fromDate: 'From date',
  toDate: 'To date',
  minAmount: 'Minimum amount',
  maxAmount: 'Maximum amount',
  isMatched: 'Matched',
  isLocked: 'Locked',
  isDeleted: 'Deleted',
};
function money(value: DecimalAmount, signed = false): string {
  const formatted = formatTransactionAmount(value);
  if (formatted === null)
    throw new ApiError(
      'A financial value could not be formatted. No PDF was downloaded.',
      null,
    );
  const zero = !/[1-9]/.test(formatted);
  return signed
    ? `${!zero && !formatted.startsWith('−') ? '+' : ''}${formatted}`
    : formatted.replace(/^[+−-]/, '');
}

export async function createStatementPdf(
  statement: TransactionList,
  request: TransactionListRequest,
  bankLabel: string,
  signal: AbortSignal,
) {
  const [{ jsPDF }, { autoTable }, fontResponse] = await Promise.all([
    import('jspdf'),
    import('jspdf-autotable'),
    fetch('/fonts/NotoSans-Regular.ttf', { signal }),
  ]);
  if (!fontResponse.ok)
    throw new ApiError('The PDF font could not be loaded. Please retry.', null);
  const bytes = new Uint8Array(await fontResponse.arrayBuffer());
  let font = '';
  for (let index = 0; index < bytes.length; index += 8192)
    font += String.fromCharCode(...bytes.subarray(index, index + 8192));
  const doc = new jsPDF({
    orientation: 'landscape',
    unit: 'mm',
    format: 'a4',
    compress: true,
    putOnlyUsedFonts: true,
  });
  doc.addFileToVFS('NotoSans-Regular.ttf', btoa(font));
  doc.addFont('NotoSans-Regular.ttf', 'NotoSans', 'normal');
  doc.setFont('NotoSans', 'normal');
  doc.setProperties({
    title: 'Koshbook - Transaction Statement',
    creator: 'Koshbook',
  });
  const generated = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Kolkata',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  })
    .format(new Date())
    .replaceAll('/', '-');
  const dates = statement.transactions
    .map((row) => row.date.slice(0, 10))
    .sort();
  const period = `${formatTransactionDate(request.fromDate || dates[0] || '')} to ${formatTransactionDate(request.toDate || dates.at(-1) || '')}`;
  const filters =
    (Object.keys(filterLabels) as (keyof TransactionFilters)[])
      .filter((key) => request[key] !== '' && request[key] !== undefined)
      .map((key) => {
        const value = request[key];
        const text =
          typeof value === 'boolean'
            ? value
              ? 'Yes'
              : 'No'
            : key === 'bank'
              ? bankLabel
              : key === 'fromDate' || key === 'toDate'
                ? formatTransactionDate(String(value))
                : key === 'minAmount' || key === 'maxAmount'
                  ? money(String(value))
                  : String(value);
        return `${filterLabels[key]}: ${text}`;
      })
      .join(' | ') || 'All transactions';
  const body = statement.transactions.map((row) => {
    const date = formatTransactionDate(row.date);
    if (date === '—' || (row.type !== 'Credit' && row.type !== 'Debit'))
      throw new ApiError(
        'A transaction has invalid data. No PDF was downloaded.',
        null,
      );
    return [
      date,
      `${row.party}${row.description?.trim() ? `\n${row.description.trim()}` : ''}`,
      row.bank?.name ?? '-',
      row.type === 'Credit' ? money(row.amount) : '-',
      row.type === 'Debit' ? money(row.amount) : '-',
      row.isMatched ? 'Matched' : 'Unmatched',
      row.isLocked ? 'Locked' : 'Unlocked',
    ];
  });
  const totals = [
    money(statement.totals.received),
    money(statement.totals.paid),
    money(statement.totals.net, true),
  ];
  // Refuse unsupported glyphs rather than silently dropping transaction text.
  const metadata: unknown = doc.getFont().metadata;
  if (
    typeof metadata !== 'object' ||
    metadata === null ||
    !('characterToGlyph' in metadata) ||
    typeof metadata.characterToGlyph !== 'function'
  )
    throw new ApiError('The PDF font could not be initialized.', null);
  const text = [filters, period, ...body.flat(), ...totals].join('\n');
  for (const character of new Set(text)) {
    if (
      !/\s/.test(character) &&
      !metadata.characterToGlyph(character.codePointAt(0))
    )
      throw new ApiError(
        'Some transaction text is not supported by the PDF font. No PDF was downloaded.',
        null,
      );
  }
  const margin = { top: 29, right: 12, bottom: 16, left: 12 };
  const styles = {
    font: 'NotoSans',
    fontStyle: 'normal' as const,
    fontSize: 8,
    cellPadding: 2.5,
    textColor: [40, 48, 47] as [number, number, number],
    overflow: 'linebreak' as const,
  };
  let endY = 29;
  autoTable(doc, {
    startY: endY,
    margin,
    theme: 'plain',
    styles,
    body: [
      [
        `Generated: ${generated} IST | Records: ${statement.totalCount.toLocaleString('en-IN')}`,
      ],
      [`Statement period: ${period}`],
      [`Applied filters: ${filters}`],
      [`Sort: ${request.sortBy} (${request.sortOrder})`],
    ],
    didDrawPage: ({ cursor }) => {
      endY = cursor?.y ?? endY;
    },
  });
  autoTable(doc, {
    startY: endY + 3,
    margin,
    theme: 'plain',
    styles: { ...styles, fillColor: [237, 247, 244], fontSize: 10 },
    headStyles: {
      fontStyle: 'normal',
      fillColor: [237, 247, 244],
      textColor: [63, 79, 75],
      fontSize: 8,
    },
    head: [['Total Credit', 'Total Debit', 'Net Movement']],
    body: [totals],
    didParseCell: (cell) => {
      if (cell.section === 'body')
        cell.cell.styles.textColor =
          cell.column.index === 1 ||
          (cell.column.index === 2 && statement.totals.net.startsWith('-'))
            ? [153, 43, 43]
            : [30, 104, 86];
    },
    didDrawPage: ({ cursor }) => {
      endY = cursor?.y ?? endY;
    },
  });
  autoTable(doc, {
    startY: endY + 5,
    margin,
    theme: 'plain',
    styles,
    headStyles: {
      fillColor: [36, 85, 75],
      textColor: [255, 255, 255],
      fontStyle: 'normal',
    },
    alternateRowStyles: { fillColor: [247, 249, 248] },
    head: [
      [
        'Date',
        'Party / Description',
        'Bank',
        'Credit',
        'Debit',
        'Matched',
        'Locked',
      ],
    ],
    body,
    rowPageBreak: 'avoid',
    showHead: 'everyPage',
    columnStyles: {
      0: { cellWidth: 25 },
      1: { cellWidth: 76 },
      2: { cellWidth: 36 },
      3: { cellWidth: 42, halign: 'right', textColor: [30, 104, 86] },
      4: { cellWidth: 42, halign: 'right', textColor: [153, 43, 43] },
      5: { cellWidth: 27 },
      6: { cellWidth: 25 },
    },
    didParseCell: (cell) => {
      if (
        cell.section === 'head' &&
        (cell.column.index === 3 || cell.column.index === 4)
      )
        cell.cell.styles.halign = 'right';
    },
  });
  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page++) {
    doc.setPage(page);
    doc.setFont('NotoSans', 'normal');
    doc.setFontSize(16);
    doc.setTextColor(36, 85, 75);
    doc.text('Koshbook', 12, 14);
    doc.setFontSize(9);
    doc.setTextColor(80, 90, 87);
    doc.text('TRANSACTION STATEMENT', 285, 14, { align: 'right' });
    doc.setDrawColor(132, 207, 186);
    doc.setLineWidth(0.5);
    doc.line(12, 21, 285, 21);
    doc.setFontSize(8);
    doc.setTextColor(100, 110, 106);
    doc.text('Koshbook | Confidential', 12, 202);
    doc.text(`Page ${page} of ${pages}`, 285, 202, { align: 'right' });
  }
  signal.throwIfAborted();
  return doc;
}
