import type { Metadata } from 'next';
import type { ReactNode } from 'react';

import { AppProvider } from '@/providers/app-provider';

import './globals.css';

export const metadata: Metadata = {
  title: 'Koshbook',
  description: 'Koshbook administration frontend.',
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="bg-background text-foreground min-h-screen font-sans antialiased">
        <AppProvider>{children}</AppProvider>
      </body>
    </html>
  );
}
