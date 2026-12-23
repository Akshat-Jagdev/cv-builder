import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'UAE CV Builder',
  description: 'Professional ATS-friendly resume builder for the UAE market',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
