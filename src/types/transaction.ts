export type DecimalAmount = string | { $numberDecimal: string };

export interface Transaction {
  _id: string;
  date: string;
  party: string;
  firm?: string | null;
  bank?: { name: string } | null;
  bankId: string;
  isDeleted?: boolean;
  amount: DecimalAmount;
  description?: string | null;
  isMatched: boolean;
  isLocked: boolean;
  type: 'Credit' | 'Debit';
}

export type TransactionSortField =
  'date' | 'party' | 'firm' | 'amount' | 'createdAt';

export interface TransactionFilters {
  search: string;
  party: string;
  bank: string;
  type: '' | Transaction['type'];
  fromDate: string;
  toDate: string;
  minAmount: string;
  maxAmount: string;
  isMatched: '' | boolean;
  isLocked: '' | boolean;
  isDeleted: '' | boolean;
}

export interface TransactionBankOption {
  _id: string;
  name: string;
  isActive: boolean;
}

export interface TransactionListRequest extends Partial<TransactionFilters> {
  page: number;
  limit: number;
  sortBy: TransactionSortField;
  sortOrder: 'asc' | 'desc';
}

export interface TransactionList {
  totals: {
    received: string;
    paid: string;
    net: string;
  };
  transactions: Transaction[];
  totalCount: number;
  totalPages: number;
  currentPage: number;
  limit: number;
}

export interface TransactionTypes {
  CREDIT: string;
  DEBIT: string;
}

export interface AddTransactionRequest {
  date: string;
  amount: string;
  type: Transaction['type'];
  party: string;
  bankId: string;
  description?: string;
}

export interface UpdateTransactionRequest extends Partial<AddTransactionRequest> {
  transactionId: string;
}

export interface TransactionIdsRequest {
  transactionIds: string[];
}
export interface UnlockTransactionRequest extends TransactionIdsRequest {
  password: string;
}
export interface MatchTransactionRequest {
  transactionIds: string[];
  isMatched: boolean;
}

export interface MatchTransactionResult {
  requestedCount?: number;
  matchedCount?: number;
  modifiedCount?: number;
  skippedCount?: number;
}
