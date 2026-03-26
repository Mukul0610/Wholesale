import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'WholesaleHub - B2B Marketplace',
  description: 'Connect wholesalers with retailers. Buy and sell products in bulk at wholesale prices.',
};

export default function RootLayout({ children }: { children: React.ReactNode }): React.JSX.Element {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
