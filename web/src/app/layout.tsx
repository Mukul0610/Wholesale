import type { Metadata } from 'next';
import './globals.css';

import { getAuthUser } from '@/lib/auth';
import { GlobalNavbar } from '@/components/GlobalNavbar';
import { ThemeProvider } from '@/components/ThemeProvider';

export const metadata: Metadata = {
  title: 'WholesaleHub - B2B Marketplace',
  description: 'Connect wholesalers with retailers. Buy and sell products in bulk at wholesale prices.',
};

export default async function RootLayout({ children }: { children: React.ReactNode }): Promise<React.JSX.Element> {
  const user = await getAuthUser();
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <ThemeProvider>
          <GlobalNavbar user={user} />
          {children}
        </ThemeProvider>
      </body>
    </html>
  );
}
