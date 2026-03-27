import type { Metadata, Viewport } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import NextAuthSessionProvider from '@/components/providers/session-provider';
import { ThemeProvider } from '@/components/providers/theme-provider';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'FYP Planner - Final Year Project Management System',
  description: 'A comprehensive platform for managing Final Year Projects, facilitating collaboration between students and lecturers.',
  keywords: ['FYP', 'Final Year Project', 'Project Management', 'Education', 'University'],
  authors: [{ name: 'FYP Planner Team' }],
  robots: 'index, follow',
  openGraph: {
    title: 'FYP Planner - Final Year Project Management System',
    description: 'A comprehensive platform for managing Final Year Projects, facilitating collaboration between students and lecturers.',
    type: 'website',
    locale: 'en_US',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'FYP Planner - Final Year Project Management System',
    description: 'A comprehensive platform for managing Final Year Projects, facilitating collaboration between students and lecturers.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>
        <ThemeProvider
          attribute="class"
          defaultTheme="system"
          enableSystem
          disableTransitionOnChange
        >
          <NextAuthSessionProvider>
            {children}
          </NextAuthSessionProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}