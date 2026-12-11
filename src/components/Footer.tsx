'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { BookOpen, Mail, Phone } from 'lucide-react';
import { useApp } from './AppProvider';

export function Footer() {
  const { lang, t, settings } = useApp();
  const pathname = usePathname();

  if (pathname?.startsWith('/reader/') || pathname?.startsWith('/admin')) {
    return null;
  }

  return (
    <footer className="mt-20 border-t border-[#E6E3DB] bg-[#141413] text-[#D4D1C8]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-[#174236] text-white flex items-center justify-center">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-editorial text-xl font-bold text-white">
                {lang === 'bn' ? settings.site_name_bn || t.brand : settings.site_name || t.brand}
              </h3>
              <p className="text-xs text-[#A89E92]">{t.brandSub}</p>
            </div>
          </div>
          <p className="text-sm text-[#BFB5A8] max-w-md leading-relaxed">
            {lang === 'bn'
              ? settings.tagline_bn ||
                'বাংলা ও ইংরেজি ফ্রি ও প্রিমিয়াম PDF বই, অডিওবুক এবং পডকাস্টের বিশ্বস্ত ডিজিটাল পাঠাগার। মাসিক মাত্র ৳২০-এ জ্ঞানচর্চা সবার হাতের নাগালে।'
              : settings.tagline ||
                'Trusted Bangla & English digital library for PDF e-books, audiobooks, and podcasts. Unlimited monthly reading starting at ৳20/month.'}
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
            <li><Link href="/books?type=FREE" className="hover:text-white transition-colors">{t.sections.freeBooks}</Link></li>
            <li><Link href="/books?type=PREMIUM" className="hover:text-white transition-colors">{lang === 'bn' ? 'প্রিমিয়াম বই' : 'Premium Books'}</Link></li>
            <li><Link href="/audiobooks" className="hover:text-white transition-colors">{t.nav.audiobooks}</Link></li>
            <li><Link href="/podcasts" className="hover:text-white transition-colors">{t.nav.podcasts}</Link></li>
          </ul>
        </div>

        <div>
          <h4 className="font-semibold text-white text-sm uppercase tracking-wider mb-4">
            {lang === 'bn' ? 'সদস্যতা ও সহায়তা' : 'Membership & Info'}
          </h4>
          <ul className="space-y-2.5 text-sm text-[#BFB5A8]">
            <li><Link href="/pricing" className="hover:text-white transition-colors">{t.nav.pricing} (৳20/mo)</Link></li>
            <li><Link href="/book-request" className="hover:text-white transition-colors">{t.nav.requestBook}</Link></li>
            <li><Link href="/dashboard" className="hover:text-white transition-colors">{t.nav.dashboard}</Link></li>
            <li><Link href="/about" className="hover:text-white transition-colors">{t.footer.about} & {t.footer.faq}</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-[#312A24] py-5 px-4 text-center text-xs text-[#92867A]">
        © {new Date().getFullYear()} {t.brand}. {t.footer.rights}
      </div>
    </footer>
  );
}
