'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Coins, ShieldAlert, Trash2 } from 'lucide-react';
import { useApp } from './AppProvider';

interface BookOption {
  id: string;
  title: string;
  titleBn: string;
  slug: string;
  sourceName: string | null;
  author: { name: string; nameBn: string };
}

export function CopyrightClaimClient({
  books,
  initialBookId,
}: {
  books: BookOption[];
  initialBookId: string;
}) {
  const { lang, user } = useApp();
  const [bookId, setBookId] = useState(initialBookId || books[0]?.id || '');
  const [claimType, setClaimType] = useState<'ENLIST_AUTHOR' | 'REMOVE_BOOK'>('ENLIST_AUTHOR');
  const [claimantName, setClaimantName] = useState(user?.name || '');
  const [claimantEmail, setClaimantEmail] = useState(user?.email || '');
  const [claimantPhone, setClaimantPhone] = useState('');
  const [proofDetails, setProofDetails] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/copyright-claims', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          bookId,
          claimType,
          claimantName,
          claimantEmail,
          claimantPhone,
          proofDetails,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to submit claim');
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 space-y-8">
      {/* Legal & Fair Use Notice Banner */}
      <div className="rounded-2xl bg-[#141413] text-[#E6E3DB] p-6 sm:p-7 space-y-3 border border-white/10">
        <div className="inline-flex items-center gap-2 text-[#D8B46A] text-xs font-bold uppercase tracking-wider">
          <ShieldAlert className="w-4 h-4" />
          {lang === 'bn' ? 'কপিরাইট সতর্কতা ও লেখক এনলিস্টমেন্ট' : 'Copyright & Fair Use Policy'}
        </div>
        <p className="text-xs sm:text-sm leading-relaxed text-[#D4D1C8]">
          <strong>কপিরাইট সতর্কতা:</strong> এই লাইব্রেরির সকল উপাদান শুধুমাত্র ব্যক্তিগত অধ্যয়ন, শিক্ষা ও গবেষণামূলক উদ্দেশ্যে সংরক্ষিত। লাইব্রেরির কোনো উপাদান বাণিজ্যিক উদ্দেশ্যে বিক্রয় বা পুনর্বিতরণ সম্পূর্ণ নিষিদ্ধ। কোনো কপিরাইট স্বত্বাধিকারী যদি কোনো নির্দিষ্ট বই অপসারণ করতে চান, অনুগ্রহ করে আমাদের জানান।
        </p>
        <p className="text-xs leading-relaxed text-[#A8A49B] border-t border-white/10 pt-2.5">
          <strong>Legal &amp; Fair Use Notice:</strong> This collection is curated strictly for non-commercial educational, academic, and research purposes under Fair Use principles. If you are a verified copyright owner and wish to request removal of a specific document, please reach out via email or submit this form.
        </p>
      </div>

      {submitted ? (
        <div className="paper-card p-8 text-center space-y-4">
          <CheckCircle2 className="w-12 h-12 text-[#174236] mx-auto" />
          <h2 className="font-editorial text-2xl font-bold text-[#141413]">
            {lang === 'bn' ? 'আপনার আবেদন সফলভাবে জমা হয়েছে' : 'Claim Submitted Successfully'}
          </h2>
          <p className="text-sm text-[#5A5852] max-w-md mx-auto">
            {claimType === 'ENLIST_AUTHOR'
              ? lang === 'bn'
                ? 'অ্যাডমিন যাচাই করার পর আপনাকে এই বইয়ের লেখক হিসেবে যুক্ত করা হবে এবং প্রতি ১,০০০ (৫০%+ পঠন) ভিউতে ৳৫০ হারে আপনার ওয়ালেটে আয় যুক্ত হতে থাকবে।'
                : 'Once verified by admin, you will be enlisted as the book owner and earn ৳50 per 1,000 qualified (50%+) reads.'
              : lang === 'bn'
                ? 'অ্যাডমিন যাচাই করে দ্রুত বইটি লাইব্রেরি থেকে অপসারণ করবেন।'
                : 'Our admin team will review and remove the document promptly.'}
          </p>
          <Link
            href="/books"
            className="inline-block px-6 py-2.5 rounded-full bg-[#141413] text-white text-sm font-semibold"
          >
            {lang === 'bn' ? 'লাইব্রেরিতে ফিরুন' : 'Back to Library'}
          </Link>
        </div>
      ) : (
        <form onSubmit={handleSubmit} className="paper-card p-6 sm:p-8 space-y-5">
          <div>
            <h1 className="font-editorial text-2xl font-bold text-[#141413]">
              {lang === 'bn' ? 'কপিরাইট দাবি / লেখক হিসেবে যুক্ত হোন' : 'Copyright Claim or Enlist as Earning Author'}
            </h1>
            <p className="text-xs text-[#5A5852] mt-1">
              {lang === 'bn'
                ? 'আপনি চাইলে বইটির লেখক হিসেবে যুক্ত হয়ে আয় শুরু করতে পারেন, অথবা বইটি অপসারণের অনুরোধ করতে পারেন।'
                : 'Choose to enlist as the verified author to earn ৳50 per 1,000 reads (50%+), or request removal.'}
            </p>
          </div>

          {/* 2 Options */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setClaimType('ENLIST_AUTHOR')}
              className={`p-4 rounded-xl border text-left space-y-1 transition-all cursor-pointer ${
                claimType === 'ENLIST_AUTHOR'
                  ? 'border-[#174236] bg-[#E7F0EC]'
                  : 'border-[#DDDAD0] bg-white hover:border-[#141413]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm text-[#174236]">
                <Coins className="w-4 h-4" />
                {lang === 'bn' ? 'লেখক হিসেবে যুক্ত হয়ে আয় করুন' : 'Enlist as Author & Earn'}
              </div>
              <p className="text-xs text-[#52504A]">
                {lang === 'bn'
                  ? 'প্রতি ১,০০০ (৫০%+) পাঠে ৳৫০ আয় ও ৳৫০ হলেই বিকাশ/নগদে উইথড্র।'
                  : 'Earn ৳50 per 1,000 qualified (50%+) reads; withdraw at ৳50.'}
              </p>
            </button>

            <button
              type="button"
              onClick={() => setClaimType('REMOVE_BOOK')}
              className={`p-4 rounded-xl border text-left space-y-1 transition-all cursor-pointer ${
                claimType === 'REMOVE_BOOK'
                  ? 'border-red-600 bg-red-50'
                  : 'border-[#DDDAD0] bg-white hover:border-[#141413]'
              }`}
            >
              <div className="flex items-center gap-2 font-bold text-sm text-red-700">
                <Trash2 className="w-4 h-4" />
                {lang === 'bn' ? 'বইটি অপসারণ করুন' : 'Request Book Removal'}
              </div>
              <p className="text-xs text-[#52504A]">
                {lang === 'bn'
                  ? 'যাচাই সাপেক্ষে লাইব্রেরি থেকে বইটি সরিয়ে ফেলা হবে।'
                  : 'Unpublish and remove the document from the library.'}
              </p>
            </button>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#3A3935]">
              {lang === 'bn' ? 'বই নির্বাচন করুন' : 'Select Book'}
            </label>
            <select
              value={bookId}
              onChange={(e) => setBookId(e.target.value)}
              required
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DDDAD0] text-sm"
            >
              {books.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.titleBn} ({b.title}) — {b.author.nameBn}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#3A3935]">
                {lang === 'bn' ? 'আপনার নাম / প্রকাশনীর নাম *' : 'Your Name / Publisher *'}
              </label>
              <input
                type="text"
                required
                value={claimantName}
                onChange={(e) => setClaimantName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DDDAD0] text-sm"
              />
            </div>
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-[#3A3935]">
                {lang === 'bn' ? 'ইমেইল (আয়ের অ্যাকাউন্টের সাথে মিল থাকতে হবে) *' : 'Email *'}
              </label>
              <input
                type="email"
                required
                value={claimantEmail}
                onChange={(e) => setClaimantEmail(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DDDAD0] text-sm"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#3A3935]">
              {lang === 'bn' ? 'মোবাইল নম্বর (ঐচ্ছিক)' : 'Phone Number (Optional)'}
            </label>
            <input
              type="text"
              value={claimantPhone}
              onChange={(e) => setClaimantPhone(e.target.value)}
              placeholder="01XXXXXXXXX"
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DDDAD0] text-sm"
            />
          </div>

          <div className="space-y-1.5">
            <label className="block text-xs font-semibold text-[#3A3935]">
              {lang === 'bn' ? 'মালিকানার প্রমাণ / বিস্তারিত তথ্য *' : 'Proof of Ownership / Details *'}
            </label>
            <textarea
              rows={4}
              required
              value={proofDetails}
              onChange={(e) => setProofDetails(e.target.value)}
              placeholder={
                lang === 'bn'
                  ? 'ISBN, প্রকাশনীর তথ্য, ওয়েবসাইট লিংক বা কপিরাইট প্রমাণ লিখুন...'
                  : 'Provide ISBN, publisher details, official link, or ownership proof...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-white border border-[#DDDAD0] text-sm"
            />
          </div>

          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-xl bg-[#141413] hover:bg-[#174236] text-white text-sm font-bold transition-colors cursor-pointer disabled:opacity-50"
          >
            {submitting
              ? lang === 'bn' ? 'জমা হচ্ছে...' : 'Submitting...'
              : lang === 'bn' ? 'আবেদন জমা দিন' : 'Submit Claim'}
          </button>
        </form>
      )}
    </div>
  );
}
