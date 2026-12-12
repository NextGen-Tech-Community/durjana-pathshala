'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Mail, Phone, ShieldAlert } from 'lucide-react';
import { useApp } from './AppProvider';
import { GoogleAdSlot } from './GoogleAdSlot';
import { OkhhorLogo } from './OkhhorLogo';

export function Footer() {
  const { lang, t, settings } = useApp();
  const pathname = usePathname();

  if (pathname?.startsWith('/reader/') || pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="mt-20 border-t border-[#E6E3DB] bg-[#0A192F] text-[#D4D1C8]">
      {/* Non-intrusive Footer-Only Google AdSense Unit (Auto-hidden for ৳20/mo Pro users) */}
      <GoogleAdSlot />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-4">
          <OkhhorLogo dark size="md" />
          <p className="text-sm text-[#C4CCD8] max-w-md leading-relaxed">
            {lang === 'bn'
              ? settings.tagline_bn ||
                'অক্ষর — আপনার জ্ঞানচর্চার ডিজিটাল ঠিকানা। প্রতিটি অক্ষরে জ্ঞানের নতুন দরজা, প্রতিটি বইয়ে নতুন পৃথিবী। ই-ইঙ্ক রিডার, নিউরাল অডিওবুক ও পডকাস্ট এখন সবার হাতের নাগালে।'
              : settings.tagline ||
                'OKHHOR — A World of Books & Knowledge. Discover Knowledge, One Letter at a Time with our Magnetic E-Ink Reader, Neural Audiobooks & Podcasts.'}
          </p>
          <div className="flex flex-wrap gap-4 text-xs text-[#A89E92]">
            <span className="flex items-center gap-1.5">
              <Mail className="w-3.5 h-3.5 text-[#E5C17B]" />
              {settings.support_email || 'support@durjanapathshala.com'}
            </span>
            <span className="flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-[#E5C17B]" />
              {settings.support_phone || '+880 1700-000000'}
            </span>
          </div>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm uppercase tracking-wider mb-4">
            {lang === 'bn' ? 'লাইব্রেরি' : 'Library'}
          </h4>
          <ul className="space-y-2.5 text-sm text-[#BFB5A8]">
            <li><Link href="/books" className="hover:text-white transition-colors">{t.nav.books}</Link></li>
            <li><Link href="/upload" className="hover:text-white transition-colors">{lang === 'bn' ? 'PDF আপলোড ও আয়' : 'Upload PDF & Earn'}</Link></li>
            <li><Link href="/audiobooks" className="hover:text-white transition-colors">{t.nav.audiobooks}</Link></li>
            <li><Link href="/podcasts" className="hover:text-white transition-colors">{t.nav.podcasts}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm uppercase tracking-wider mb-4">
            {lang === 'bn' ? 'সদস্যতা ও কপিরাইট' : 'Membership & Legal'}
          </h4>
          <ul className="space-y-2.5 text-sm text-[#BFB5A8]">
            <li><Link href="/pricing" className="hover:text-white transition-colors">{t.nav.pricing} (৳20/mo)</Link></li>
            <li><Link href="/dashboard" className="hover:text-white transition-colors">{lang === 'bn' ? 'আমার ওয়ালেট ও ড্যাশবোর্ড' : 'Wallet & Dashboard'}</Link></li>
            <li><Link href="/copyright-claim" className="text-[#E5C17B] hover:text-white transition-colors font-medium">{lang === 'bn' ? 'কপিরাইট দাবি / লেখক এনলিস্ট' : 'Copyright Claim / Enlist Author'}</Link></li>
            <li><Link href="/about" className="hover:text-white transition-colors">{t.footer.about} & {t.footer.faq}</Link></li>
          </ul>
        </div>
      </div>

      {/* Exact Bilingual Copyright & Fair Use Legal Notice */}
      <div className="border-t border-white/10 bg-[#0E0E0D] px-4 sm:px-6 lg:px-8 py-6">
        <div className="max-w-7xl mx-auto space-y-2.5 text-[11px] sm:text-xs text-[#A6A29A] leading-relaxed">
          <div className="flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 text-[#D8B46A] shrink-0 mt-0.5" />
            <div className="space-y-1.5">
              <p>
                <strong className="text-[#E5E2D9]">কপিরাইট সতর্কতা:</strong> এই লাইব্রেরির সকল উপাদান শুধুমাত্র ব্যক্তিগত অধ্যয়ন, শিক্ষা ও গবেষণামূলক উদ্দেশ্যে সংরক্ষিত। লাইব্রেরির কোনো উপাদান বাণিজ্যিক উদ্দেশ্যে বিক্রয় বা পুনর্বিতরণ সম্পূর্ণ নিষিদ্ধ। কোনো কপিরাইট স্বত্বাধিকারী যদি কোনো নির্দিষ্ট বই অপসারণ করতে চান অথবা লেখক হিসেবে যুক্ত হয়ে আয় করতে চান, অনুগ্রহ করে{' '}
                <Link href="/copyright-claim" className="text-[#E5C17B] underline underline-offset-2 hover:text-white">
                  আমাদের জানান
                </Link>
                ।
              </p>
              <p>
                <strong className="text-[#E5E2D9]">Legal &amp; Fair Use Notice:</strong> This collection is curated strictly for non-commercial educational, academic, and research purposes under Fair Use principles. If you are a verified copyright owner and wish to request removal of a specific document or enlist as an official earning author, please reach out via{' '}
                <Link href="/copyright-claim" className="text-[#E5C17B] underline underline-offset-2 hover:text-white">
                  our Copyright &amp; Author Claim Portal
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4 text-center text-xs text-[#8C8982]">
        © {new Date().getFullYear()} {t.brand}. {t.footer.rights}
      </div>
    </footer>
  );
}
