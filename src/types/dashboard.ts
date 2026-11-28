import type { Transaction } from '@/types/transaction';
export interface DashboardFilters {
  fromDate: string;
  toDate: string;
  bankId: string;
}
interface FinancialTotals {
  totalCredit: string;
  totalDebit: string;
  netMovement: string;
  totalTransactions: number;
}
export interface DashboardSummary {
  overview: FinancialTotals & { totalBanks: number; activeBanks: number };
  reconciliation: {
    matchedTransactions: number;
    unmatchedTransactions: number;
    lockedTransactions: number;
    unlockedTransactions: number;
  };
  bankSummary: (FinancialTotals & {
    bankId: string;
    name: string;
    isActive: boolean;
    matchedTransactions: number;
    unmatchedTransactions: number;
  })[];
  cashFlow: (FinancialTotals & { month: string })[];
  recentTransactions: Transaction[];
}
