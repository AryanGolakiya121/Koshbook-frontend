import type { Metadata } from 'next';
import { BankList } from '@/components/banks/bank-list';

export const metadata: Metadata = { title: 'Banks · Koshbook' };
export default function BanksPage() {
  return <BankList />;
}
