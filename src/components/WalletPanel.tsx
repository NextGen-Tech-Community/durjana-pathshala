'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowDownToLine,
  BookCheck,
  CheckCircle2,
  Coins,
  Eye,
  Loader2,
  Upload,
  Wallet,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { toBnNumber } from '@/lib/utils';

interface WalletData {
  wallet: {
    balance: number;
    totalEarned: number;
    totalWithdrawn: number;
    completedBooksCount: number;
    totalQualifiedViews: number;
    minWithdrawal: number;
    authorRatePer1000: number;
    readerRewardPer10Books: number;
  };
  books: {
    id: string;
    title: string;
    titleBn: string;
    slug: string;
    viewsCount: number;
    qualifiedViewsCount: number;
    estimatedEarnings: number;
  }[];
  transactions: {
    id: string;
    type: string;
    amount: number;
    description: string;
    createdAt: string;
  }[];
  withdrawals: {
    id: string;
    amount: number;
    method: string;
    accountNumber: string;
    status: string;
    transactionRef: string | null;
    createdAt: string;
  }[];
}

export function WalletPanel() {
  const { lang } = useApp();
  const [data, setData] = useState<WalletData | null>(null);
  const [loading, setLoading] = useState(true);
  const [method, setMethod] = useState<'BKASH' | 'NAGAD'>('BKASH');
  const [accountNumber, setAccountNumber] = useState('');
  const [amount, setAmount] = useState('50');
  const [submitting, setSubmitting] = useState(false);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const loadWallet = async () => {
    try {
      const res = await fetch('/api/v1/wallet');
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.wallet?.balance >= 50) {
          setAmount(String(Math.floor(json.wallet.balance)));
        }
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadWallet();
  }, []);

  const handleWithdraw = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/v1/wallet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          method,
          accountNumber,
          amount: Number(amount),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Withdrawal failed');
      setMsg(
        lang === 'bn'
          ? 'উইথড্র রিকোয়েস্ট সফলভাবে পাঠানো হয়েছে! অ্যাডমিন যাচাই করে টাকা পাঠিয়ে দেবেন।'
          : 'Withdrawal request submitted! Admin will process it shortly.'
      );
      setAccountNumber('');
      await loadWallet();
    } catch (e) {
      setErr(e instanceof Error ? e.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="paper-card rounded-2xl p-8 flex items-center justify-center gap-2 text-xs text-[#6B6860]">
        <Loader2 className="w-4 h-4 animate-spin text-[#174236]" />
        {lang === 'bn' ? 'ওয়ালেট তথ্য লোড হচ্ছে...' : 'Loading wallet...'}
      </div>
    );
  }

  if (!data) return null;

  const { wallet, books, transactions, withdrawals } = data;
  const canWithdraw = wallet.balance >= wallet.minWithdrawal;
  const withdrawPct = Math.min(100, Math.round((wallet.balance / wallet.minWithdrawal) * 100));
  const booksInCycle = wallet.completedBooksCount % 10;

  return (
    <div className="space-y-6">
      {/* Top Wallet Hero Banner */}
      <div className="rounded-3xl bg-[#141413] text-[#F8F7F4] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
        <div className="lg:col-span-7 space-y-4">
          <div className="inline-flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#D8B46A]">
            <Wallet className="w-4 h-4" />
            {lang === 'bn' ? 'আমার আয় ও ওয়ালেট (পাঠক + লেখক)' : 'My Earnings & Wallet'}
          </div>
          <div className="flex flex-wrap items-baseline gap-4">
            <span className="font-editorial text-4xl sm:text-5xl font-bold text-white">
              ৳{wallet.balance.toFixed(2)}
            </span>
            <span className="text-xs text-[#B5B2A8]">
              {lang === 'bn'
                ? `মোট আয়: ৳${wallet.totalEarned.toFixed(2)} · উত্তোলিত: ৳${wallet.totalWithdrawn.toFixed(2)}`
                : `Total Earned: ৳${wallet.totalEarned.toFixed(2)} · Withdrawn: ৳${wallet.totalWithdrawn.toFixed(2)}`}
            </span>
          </div>

          {/* Minimum ৳50 Withdrawal Progress Bar */}
          <div className="space-y-1.5 max-w-md">
            <div className="flex items-center justify-between text-[11px] text-[#D4D1C8]">
              <span>
                {canWithdraw
                  ? lang === 'bn'
                    ? '✓ আপনি এখনই টাকা তুলতে পারবেন!'
                    : '✓ Ready to withdraw via bKash / Nagad!'
                  : lang === 'bn'
                    ? `৳৫০ উইথড্রর জন্য আর ৳${Math.max(0, 50 - wallet.balance).toFixed(2)} প্রয়োজন`
                    : `৳${Math.max(0, 50 - wallet.balance).toFixed(2)} more to unlock ৳50 payout`}
              </span>
              <span className="font-mono font-bold text-[#D8B46A]">{withdrawPct}%</span>
            </div>
            <div className="h-2 rounded-full bg-white/15 overflow-hidden">
              <div
                className="h-full bg-[#D8B46A] transition-all duration-500"
                style={{ width: `${withdrawPct}%` }}
              />
            </div>
          </div>

          {/* 2 Earning Rule Mini-Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#86CBB4]">
                <BookCheck className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'পাঠক পুরস্কার (১০ বই = ৳৫০)' : 'Reader Reward (10 Books = ৳50)'}
              </div>
              <p className="text-xs text-[#D4D1C8]">
                {lang === 'bn'
                  ? `মোট সম্পন্ন বই: ${toBnNumber(wallet.completedBooksCount, 'bn')}টি (বর্তমান সাইকেল: ${toBnNumber(booksInCycle, 'bn')}/১০)`
                  : `Completed: ${wallet.completedBooksCount} books (Cycle: ${booksInCycle}/10)`}
              </p>
            </div>

            <div className="rounded-xl bg-white/[0.06] border border-white/10 p-3.5 space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-bold text-[#D8B46A]">
                <Eye className="w-3.5 h-3.5" />
                {lang === 'bn' ? 'লেখক আয় (১,০০০ ভিউ = ৳৫০)' : 'Author Earnings (1,000 Views = ৳50)'}
              </div>
              <p className="text-xs text-[#D4D1C8]">
                {lang === 'bn'
                  ? `৫০%+ পঠিত ভিউ: ${toBnNumber(wallet.totalQualifiedViews, 'bn')}টি`
                  : `50%+ Qualified Reads: ${wallet.totalQualifiedViews}`}
              </p>
            </div>
          </div>
        </div>

        {/* Withdrawal Form */}
        <form
          onSubmit={handleWithdraw}
          className="lg:col-span-5 rounded-2xl bg-white/[0.06] border border-white/15 p-5 space-y-3"
        >
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-sm text-white flex items-center gap-1.5">
              <ArrowDownToLine className="w-4 h-4 text-[#D8B46A]" />
              {lang === 'bn' ? 'টাকা তুলুন (মিনিমাম ৳৫০)' : 'Withdraw (Min ৳50)'}
            </h3>
            <div className="inline-flex rounded-full bg-white/10 p-0.5 text-[11px] font-bold">
              {(['BKASH', 'NAGAD'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMethod(m)}
                  className={`px-2.5 py-1 rounded-full cursor-pointer ${
                    method === m ? 'bg-[#D8B46A] text-[#141413]' : 'text-white/75'
                  }`}
                >
                  {m === 'BKASH' ? 'bKash' : 'Nagad'}
                </button>
              ))}
            </div>
          </div>

          <input
            type="text"
            required
            value={accountNumber}
            onChange={(e) => setAccountNumber(e.target.value)}
            placeholder={lang === 'bn' ? 'আপনার পার্সোনাল নম্বর (01XXXXXXXXX)' : 'Personal Number (01XXXXXXXXX)'}
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#D8B46A]"
          />

          <input
            type="number"
            min={50}
            step={1}
            required
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="50"
            className="w-full px-3.5 py-2.5 rounded-xl bg-white/10 border border-white/15 text-xs text-white placeholder:text-white/50 focus:outline-none focus:border-[#D8B46A]"
          />

          {err && <p className="text-[11px] text-red-300 font-medium">{err}</p>}
          {msg && (
            <p className="text-[11px] text-[#86CBB4] font-medium flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {msg}
            </p>
          )}

          <button
            type="submit"
            disabled={!canWithdraw || submitting}
            className="w-full py-2.5 rounded-xl bg-[#D8B46A] hover:bg-[#E7C680] disabled:opacity-40 text-[#141413] text-xs font-bold transition-colors cursor-pointer"
          >
            {submitting
              ? lang === 'bn' ? 'পাঠানো হচ্ছে...' : 'Submitting...'
              : canWithdraw
                ? lang === 'bn' ? `৳${amount} উইথড্র রিকোয়েস্ট পাঠান` : `Request ৳${amount} Payout`
                : lang === 'bn' ? 'সর্বনিম্ন ৳৫০ হলে আনলক হবে' : 'Unlocks at ৳50 Balance'}
          </button>
        </form>
      </div>

      {/* Uploaded/Owned Books Earnings & Recent Transactions */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Books Earnings */}
        <div className="paper-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-lg font-bold text-[#141413] flex items-center gap-2">
              <Coins className="w-4 h-4 text-[#B08943]" />
              {lang === 'bn' ? 'আমার বইগুলোর ভিউ ও আয়' : 'My Books Performance'}
            </h3>
            <Link
              href="/upload"
              className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#174236] text-white text-[11px] font-semibold"
            >
              <Upload className="w-3 h-3" />
              {lang === 'bn' ? 'নতুন PDF' : 'Upload PDF'}
            </Link>
          </div>
          {books.length === 0 ? (
            <p className="text-xs text-[#6B6860] py-4">
              {lang === 'bn'
                ? 'এখনো কোনো বই আপলোড করেননি। PDF আপলোড করলে পাঠক ৫০%+ পড়লেই প্রতি ১,০০০ ভিউতে ৳৫০ আয় হবে।'
                : 'No uploaded books yet. Upload a PDF to earn ৳50 per 1,000 qualified (50%+) reads.'}
            </p>
          ) : (
            <div className="space-y-2.5">
              {books.map((b) => (
                <div
                  key={b.id}
                  className="p-3 rounded-xl bg-[#FAF9F5] border border-[#E6E3DB] flex items-center justify-between gap-2 text-xs"
                >
                  <div className="min-w-0">
                    <Link href={`/book/${b.slug}`} className="font-semibold text-[#141413] hover:text-[#174236] truncate block">
                      {lang === 'bn' ? b.titleBn : b.title}
                    </Link>
                    <p className="text-[11px] text-[#7A7770]">
                      {lang === 'bn'
                        ? `৫০%+ পাঠ: ${toBnNumber(b.qualifiedViewsCount, 'bn')} · মোট ভিউ: ${toBnNumber(b.viewsCount, 'bn')}`
                        : `50%+ Reads: ${b.qualifiedViewsCount} · Views: ${b.viewsCount}`}
                    </p>
                  </div>
                  <span className="font-mono font-bold text-[#174236] shrink-0">
                    ৳{b.estimatedEarnings.toFixed(2)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Recent Earnings & Withdrawals */}
        <div className="paper-card rounded-2xl p-5 space-y-4">
          <h3 className="font-editorial text-lg font-bold text-[#141413]">
            {lang === 'bn' ? 'সাম্প্রতিক আয় ও উইথড্র ইতিহাস' : 'Recent Earnings & Payouts'}
          </h3>
          {withdrawals.length > 0 && (
            <div className="space-y-2">
              {withdrawals.slice(0, 4).map((w) => (
                <div
                  key={w.id}
                  className="p-2.5 rounded-xl bg-[#F4F2EC] border border-[#E2DFD6] flex items-center justify-between text-xs"
                >
                  <div>
                    <span className="font-bold text-[#141413]">
                      {w.method} · {w.accountNumber}
                    </span>
                    {w.transactionRef && (
                      <span className="block text-[10px] text-[#174236]">TrxID: {w.transactionRef}</span>
                    )}
                  </div>
                  <div className="text-right">
                    <span className="font-mono font-bold text-[#141413]">৳{w.amount.toFixed(2)}</span>
                    <span
                      className={`block text-[10px] font-bold ${
                        w.status === 'PAID'
                          ? 'text-[#174236]'
                          : w.status === 'REJECTED'
                            ? 'text-red-600'
                            : 'text-[#B08943]'
                      }`}
                    >
                      {w.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}

          {transactions.length === 0 ? (
            <p className="text-xs text-[#6B6860] py-4">
              {lang === 'bn'
                ? 'কোনো লেনদেন এখনো হয়নি। বই পড়ে শেষ করুন অথবা বই আপলোড করে আয় শুরু করুন!'
                : 'No wallet activity yet. Finish reading books or upload PDFs to start earning!'}
            </p>
          ) : (
            <div className="space-y-2 max-h-60 overflow-auto pr-1">
              {transactions.slice(0, 10).map((tx) => (
                <div
                  key={tx.id}
                  className="py-2 border-b border-[#ECE9E0] last:border-0 flex items-center justify-between gap-2 text-xs"
                >
                  <span className="text-[#3A3935] line-clamp-1">{tx.description}</span>
                  <span
                    className={`font-mono font-bold shrink-0 ${
                      tx.amount >= 0 ? 'text-[#174236]' : 'text-red-600'
                    }`}
                  >
                    {tx.amount >= 0 ? `+৳${tx.amount.toFixed(2)}` : `-৳${Math.abs(tx.amount).toFixed(2)}`}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
