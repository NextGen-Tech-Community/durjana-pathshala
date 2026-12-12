import React, { Suspense } from 'react';
import type { Metadata } from 'next';
import { unstable_cache } from 'next/cache';
import { Hind_Siliguri, Noto_Serif_Bengali, Fraunces } from 'next/font/google';
import './globals.css';
import { AppProvider } from '@/components/AppProvider';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { RouteProgressBar } from '@/components/RouteProgressBar';
import { getSiteSettings } from '@/lib/utils';

const getCachedSiteSettings = unstable_cache(
  async () => getSiteSettings(),
  ['okhhor-site-settings-v1'],
  { revalidate: 300 }
);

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
  title: 'অক্ষর | OKHHOR — অক্ষরে অক্ষরে জ্ঞানের পথে | Digital Library Platform',
  description:
    'অক্ষর (OKHHOR) — A World of Books & Knowledge. Read 20,000+ Bangla, English & Arabic PDF books on our Magnetic E-Ink Reader with Neural Audio & Bangla Meaning.',
  manifest: '/manifest.json',
  icons: {
    icon: '/favicon.svg',
  },
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const settings = await getCachedSiteSettings();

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
