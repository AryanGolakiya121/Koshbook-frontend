export interface BankTotals {
  totalCredit: string;
  totalDebit: string;
  netMovement: string;
  totalTransactions: number;
  matchedTransactions: number;
  unmatchedTransactions: number;
}
export interface Bank extends BankTotals {
  _id: string;
  name: string;
  isActive: boolean;
  description?: string | null;
  creditTransactions: number;
  debitTransactions: number;
  lastTransactionDate: string | null;
}
export interface BankSummary {
  totalCount: number;
  totalPages: number;
  currentPage: number;
  limit: number;
  overview: BankTotals & { totalBanks: number; activeBanks: number };
  banks: Bank[];
}
export interface BankSummaryRequest {
  bank: string;
  page: number;
  limit: number;
}
export interface BankFormValues {
  name: string;
  description: string;
}
export interface AddBankRequest {
  name: string;
  description?: string;
}
export interface UpdateBankRequest extends Partial<AddBankRequest> {
  bankId: string;
}
export interface BankStatusRequest {
  bankId: string;
  isActive: boolean;
}
