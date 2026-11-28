import type { Metadata } from 'next';
import { TransactionList } from '@/components/transactions/transaction-list';

export const metadata: Metadata = { title: 'Transactions · Koshbook' };

export default function TransactionsPage() {
  return <TransactionList />;
}
