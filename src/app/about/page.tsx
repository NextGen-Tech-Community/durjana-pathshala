'use client';

import React from 'react';
import Link from 'next/link';
import { BookOpen, ShieldCheck, HelpCircle, Headphones, Crown } from 'lucide-react';
import { useApp } from '@/components/AppProvider';

export default function AboutPage() {
  const { lang, settings } = useApp();

  const faqs = [
    {
      qBn: 'মাসিক ৳২০ সাবস্ক্রিপশনে কী কী সুবিধা পাবো?',
      qEn: 'What is included in the ৳20/month Reader Pass?',
      aBn: 'একটি সক্রিয় মাসিক পাসে আপনি লাইব্রেরির সকল প্রিমিয়াম PDF বই অনলাইনে পড়তে ও অনুমোদিত বই ডাউনলোড করতে পারবেন, পাশাপাশি সকল অডিওবুক ও পডকাস্ট আনলিমিটেড শুনতে পারবেন।',
      aEn: 'One active monthly pass unlocks every Premium PDF book (online reading + permitted downloads), all Audiobook chapters, and exclusive Podcast series for 30 days.',
    },
    {
      qBn: 'বিকাশ বা নগদে কীভাবে পেমেন্ট করব?',
      qEn: 'How do I pay using bKash or Nagad?',
      aBn: 'সাবস্ক্রিপশন পেজে গিয়ে নির্ধারিত বিকাশ/নগদ নম্বরে ৳২০ Send Money করে আপনার মোবাইল নম্বর ও Transaction ID (TrxID) জমা দিন। অ্যাডমিন যাচাই করার সাথে সাথে আপনার পাস চালু হবে।',
      aEn: 'Go to the Subscription page, send ৳20 to our official bKash or Nagad number, and submit your sender phone + Transaction ID (TrxID). Admin approval activates your pass immediately.',
    },
    {
      qBn: 'পড়ার অগ্রগতি ও বুকমার্ক কি সংরক্ষিত থাকবে?',
      qEn: 'Are my reading progress and bookmarks saved?',
      aBn: 'হ্যাঁ! আপনি লগইন করে যেকোনো বই পড়লে সর্বশেষ পৃষ্ঠা, বুকমার্ক এবং ব্যক্তিগত নোট আপনার অ্যাকাউন্টে স্বয়ংক্রিয়ভাবে সংরক্ষিত হয়।',
      aEn: 'Yes! While signed in, your last read page, bookmarks, and personal page notes sync automatically to your My Library dashboard.',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-12 space-y-12">
      <section className="paper-card rounded-2xl p-8 sm:p-10 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#9E3A24] text-white flex items-center justify-center">
            <BookOpen className="w-6 h-6" />
          </div>
          <div>
            <h1 className="font-editorial text-3xl font-bold text-[#1E1915]">
              {lang === 'bn' ? 'দূর্জনা পাঠশালা সম্পর্কে' : 'About Durjana Pathshala'}
            </h1>
            <p className="text-sm text-[#5C534A]">
              {lang === 'bn' ? 'বাংলা ও ইংরেজি আধুনিক ডিজিটাল লাইব্রেরি' : 'Modern Bangla & English Digital Library'}
            </p>
          </div>
        </div>
        <p className="text-base text-[#3D352E] leading-relaxed">
          {lang === 'bn'
            ? 'দূর্জনা পাঠশালা একটি স্বতন্ত্র ওয়েব-ভিত্তিক ডিজিটাল লাইব্রেরি, যেখানে শিক্ষার্থী ও বইপ্রেমীরা অত্যন্ত সাশ্রয়ী মূল্যে (মাসিক মাত্র ৳২০) বাংলা ও ইংরেজি PDF বই অনলাইনে পড়তে, ডাউনলোড করতে এবং অডিওবুক ও পডকাস্ট শুনতে পারেন।'
            : 'Durjana Pathshala is an independent web-based digital library designed to make Bangla and English PDF books, study digests, audiobooks, and podcasts accessible to every reader starting at just ৳20/month.'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3">
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
            <Crown className="w-5 h-5 text-[#A67C2E] mb-2" />
            <h3 className="font-bold text-sm">{lang === 'bn' ? '৳২০ মাসিক পাস' : '৳20 Monthly Pass'}</h3>
            <p className="text-xs text-[#5C534A] mt-1">
              {lang === 'bn' ? 'সবার সামর্থ্যের মধ্যে প্রিমিয়াম জ্ঞানচর্চা।' : 'Affordable unlimited reading for students.'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
            <Headphones className="w-5 h-5 text-[#1B4D3E] mb-2" />
            <h3 className="font-bold text-sm">{lang === 'bn' ? 'অডিওবুক ও পডকাস্ট' : 'Audio & Podcasts'}</h3>
            <p className="text-xs text-[#5C534A] mt-1">
              {lang === 'bn' ? 'স্পিড কন্ট্রোল, স্লিপ টাইমার ও অটো-নেক্সট।' : 'Speed control, sleep timer, and auto-next.'}
            </p>
          </div>
          <div className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0]">
            <ShieldCheck className="w-5 h-5 text-[#9E3A24] mb-2" />
            <h3 className="font-bold text-sm">{lang === 'bn' ? 'নিরাপদ ও দ্রুত রিডার' : 'Secure Web Reader'}</h3>
            <p className="text-xs text-[#5C534A] mt-1">
              {lang === 'bn' ? 'নাইট মোড, শব্দ খোঁজা, বুকমার্ক ও নোটস।' : 'Night mode, in-PDF search, bookmarks & notes.'}
            </p>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <HelpCircle className="w-5 h-5 text-[#9E3A24]" />
          <h2 className="font-editorial text-2xl font-bold text-[#1E1915]">
            {lang === 'bn' ? 'সাধারণ জিজ্ঞাসা (FAQ)' : 'Frequently Asked Questions'}
          </h2>
        </div>
        <div className="space-y-3">
          {faqs.map((item, idx) => (
            <div key={idx} className="paper-card rounded-xl p-5 space-y-1.5">
              <h3 className="font-bold text-base text-[#1E1915]">
                {lang === 'bn' ? item.qBn : item.qEn}
              </h3>
              <p className="text-sm text-[#5C534A] leading-relaxed">
                {lang === 'bn' ? item.aBn : item.aEn}
              </p>
            </div>
          ))}
        </div>
      </section>

      <section className="paper-card rounded-2xl p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h3 className="font-editorial text-xl font-bold">
            {lang === 'bn' ? 'যোগাযোগ ও সহায়তা' : 'Contact & Support'}
          </h3>
          <p className="text-sm text-[#5C534A] mt-1">
            {settings.support_email || 'support@durjanapathshala.com'} · {settings.support_phone || '+880 1700-000000'}
          </p>
        </div>
        <Link
          href="/pricing"
          className="px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-semibold hover:bg-[#143B2F]"
        >
          {lang === 'bn' ? 'সাবস্ক্রিপশন দেখুন' : 'View Plans'}
        </Link>
      </section>
    </div>
  );
}
