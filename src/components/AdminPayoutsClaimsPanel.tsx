'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2, Coins, Loader2, ShieldAlert, Trash2, XCircle } from 'lucide-react';

interface WithdrawalRow {
  id: string;
  amount: number;
  method: string;
  accountNumber: string;
  status: string;
  transactionRef: string | null;
  createdAt: string;
  user: { id: string; name: string; email: string; phone: string | null };
}

interface ClaimRow {
  id: string;
  claimantName: string;
  claimantEmail: string;
  claimantPhone: string | null;
  claimType: string;
  proofDetails: string;
  status: string;
  createdAt: string;
  book: { id: string; title: string; titleBn: string; slug: string; status: string };
}

export function AdminPayoutsClaimsPanel({ onNotify }: { onNotify: (msg: string) => void }) {
  const [withdrawals, setWithdrawals] = useState<WithdrawalRow[]>([]);
  const [claims, setClaims] = useState<ClaimRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [trxRefs, setTrxRefs] = useState<Record<string, string>>({});

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/v1/admin/payouts-claims');
      if (res.ok) {
        const json = await res.json();
        setWithdrawals(json.withdrawals || []);
        setClaims(json.claims || []);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleWithdrawal = async (id: string, status: 'PAID' | 'REJECTED') => {
    const res = await fetch('/api/v1/admin/payouts-claims', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        kind: 'WITHDRAWAL',
        id,
        status,
        transactionRef: trxRefs[id] || '',
      }),
    });
    if (res.ok) {
      onNotify(status === 'PAID' ? 'Withdrawal marked as PAID!' : 'Withdrawal rejected & refunded.');
      load();
    }
  };

  const handleClaim = async (id: string, action: 'ENLIST' | 'REMOVE' | 'REJECT') => {
    const res = await fetch('/api/v1/admin/payouts-claims', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ kind: 'COPYRIGHT_CLAIM', id, action }),
    });
    if (res.ok) {
      onNotify(
        action === 'ENLIST'
          ? 'Copyright owner enlisted as earning author (৳50/1,000 50%-reads)!'
          : action === 'REMOVE'
            ? 'Book unpublished/removed.'
            : 'Claim rejected.'
      );
      load();
    }
  };

  if (loading) {
    return (
      <div className="paper-card rounded-2xl p-10 flex items-center justify-center gap-2 text-xs">
        <Loader2 className="w-4 h-4 animate-spin text-[#174236]" /> Loading payouts &amp; copyright claims...
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* 1. Withdrawal Requests */}
      <div className="paper-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-xl font-bold text-[#141413] flex items-center gap-2">
            <Coins className="w-5 h-5 text-[#B08943]" />
            bKash / Nagad Withdrawal Requests ({withdrawals.length})
          </h2>
          <span className="text-xs text-[#6B6860]">Min ৳50 · ৳50/1k 50%-reads &amp; 10 books = ৳50</span>
        </div>

        {withdrawals.length === 0 ? (
          <p className="text-xs text-[#6B6860] py-4">No withdrawal requests yet.</p>
        ) : (
          <div className="space-y-3">
            {withdrawals.map((w) => (
              <div
                key={w.id}
                className="p-4 rounded-xl bg-[#FAF9F5] border border-[#E6E3DB] flex flex-wrap items-center justify-between gap-4 text-xs"
              >
                <div className="space-y-0.5">
                  <p className="font-bold text-sm text-[#141413]">
                    ৳{w.amount.toFixed(2)} — {w.method} ({w.accountNumber})
                  </p>
                  <p className="text-[#6B6860]">
                    {w.user.name} ({w.user.email}) · Status:{' '}
                    <strong className={w.status === 'PAID' ? 'text-[#174236]' : w.status === 'REJECTED' ? 'text-red-600' : 'text-[#B08943]'}>
                      {w.status}
                    </strong>
                    {w.transactionRef && ` · TrxID: ${w.transactionRef}`}
                  </p>
                </div>

                {w.status === 'PENDING' && (
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={trxRefs[w.id] || ''}
                      onChange={(e) => setTrxRefs((p) => ({ ...p, [w.id]: e.target.value }))}
                      placeholder="bKash/Nagad TrxID"
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-[#D8D4C9] text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleWithdrawal(w.id, 'PAID')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#174236] text-white font-semibold cursor-pointer"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mark Paid
                    </button>
                    <button
                      type="button"
                      onClick={() => handleWithdrawal(w.id, 'REJECTED')}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold cursor-pointer"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Reject
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 2. Copyright Claims & Author Enlistment */}
      <div className="paper-card rounded-2xl p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-editorial text-xl font-bold text-[#141413] flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-[#174236]" />
            Copyright Claims &amp; Author Enlistment ({claims.length})
          </h2>
        </div>

        {claims.length === 0 ? (
          <p className="text-xs text-[#6B6860] py-4">No copyright claims submitted yet.</p>
        ) : (
          <div className="space-y-3">
            {claims.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl bg-[#FAF9F5] border border-[#E6E3DB] space-y-2 text-xs"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <Link href={`/book/${c.book.slug}`} className="font-bold text-sm text-[#141413] hover:text-[#174236]">
                      {c.book.titleBn} ({c.book.title})
                    </Link>
                    <p className="text-[#6B6860]">
                      Claimant: <strong>{c.claimantName}</strong> ({c.claimantEmail}
                      {c.claimantPhone ? `, ${c.claimantPhone}` : ''}) · Request:{' '}
                      <span className="font-bold text-[#174236]">{c.claimType}</span> · Status:{' '}
                      <strong>{c.status}</strong>
                    </p>
                  </div>
                  {c.status === 'PENDING' && (
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleClaim(c.id, 'ENLIST')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#174236] text-white font-semibold cursor-pointer"
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" /> Enlist as Earning Author
                      </button>
                      <button
                        type="button"
                        onClick={() => handleClaim(c.id, 'REMOVE')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-amber-700 text-white font-semibold cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" /> Remove Book
                      </button>
                      <button
                        type="button"
                        onClick={() => handleClaim(c.id, 'REJECT')}
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold cursor-pointer"
                      >
                        Reject
                      </button>
                    </div>
                  )}
                </div>
                <p className="p-2.5 rounded-lg bg-white border border-[#ECE9E0] text-[#3A3935] whitespace-pre-wrap">
                  {c.proofDetails}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
