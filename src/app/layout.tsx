import type { Metadata } from 'next';
import { Raleway } from 'next/font/google';
import './globals.css';
import { OfflinePill } from '@/shared/ui/OfflinePill';
import { LogoutButton } from '@/shared/ui/LogoutButton';
import GlobalShortcuts from '@/shared/ui/GlobalShortcuts';

const raleway = Raleway({
  subsets: ['latin'],
  weight: ['400', '700'],
  variable: '--font-raleway',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Kairos - Daily Thought Assistant',
  description: 'Kairos helps Type A people stress less, get more done, and feel more alive.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <head>
        {/* Google Fonts */}
        <link href="https://fonts.googleapis.com/css2?family=Raleway:wght@400;700&family=Source+Sans+Pro:wght@400;700&display=swap" rel="stylesheet" />
      </head>
      <body className={`antialiased ${raleway.variable}`}>
        <GlobalShortcuts />
        {children}
        <OfflinePill />
        <LogoutButton />
      </body>
    </html>
  );
}
