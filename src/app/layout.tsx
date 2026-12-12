import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { Hind_Siliguri, Noto_Serif_Bengali, Fraunces } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/components/AppProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { RouteProgressBar } from '@/components/RouteProgressBar';
import { getSiteSettings } from '@/lib/utils';

const hindSiliguri = Hind_Siliguri({
  subsets: ['bengali', 'latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-hind',
});

const notoSerifBengali = Noto_Serif_Bengali({
  subsets: ['bengali', 'latin'],
  weight: ['500', '600', '700'],
  variable: '--font-serif-bn',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-fraunces',
});

export const metadata: Metadata = {
  title: 'Durjana Pathshala – দূর্জনা পাঠশালা | Bangla & English Digital Library',
  description:
    'Read Free & Premium Bangla and English PDF books online, download for offline study, and enjoy Audiobooks & Podcasts with our ৳20/month Reader Pass.',
  manifest: '/manifest.json',
};

export const dynamic = 'force-dynamic';

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getSiteSettings();

  return (
    <html
      lang="bn"
      className={`${hindSiliguri.variable} ${notoSerifBengali.variable} ${fraunces.variable}`}
    >
      <body className="min-h-screen flex flex-col bg-[#F8F7F4] text-[#141413]">
        <Suspense fallback={null}>
          <RouteProgressBar />
        </Suspense>
        <AppProvider initialSettings={settings}>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </AppProvider>
      </body>
    </html>
  );
}
