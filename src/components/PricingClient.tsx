'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Crown,
  Smartphone,
  CreditCard,
  Zap,
  Copy,
  Check,
  ShieldCheck,
  AlertCircle,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { pickLang } from '@/lib/i18n';
import { formatBDT, toBnNumber } from '@/lib/utils';

interface PlanItem {
  id: string;
  name: string;
  nameBn: string;
  slug: string;
  description: string;
  descriptionBn: string;
  price: number;
  durationDays: number;
  isPopular: boolean;
  features: { bn: string; en: string }[];
}

export function PricingClient({
  plans,
  settings,
}: {
  plans: PlanItem[];
  settings: Record<string, string>;
}) {
  const { lang, t, user, refreshUser } = useApp();
  const [selectedPlanId, setSelectedPlanId] = useState<string>(
    plans.find((p) => p.isPopular)?.id || plans[0]?.id || ''
  );
  const [method, setMethod] = useState<'BKASH_MANUAL' | 'NAGAD_MANUAL' | 'SSLCOMMERZ' | 'DEMO_INSTANT'>('BKASH_MANUAL');
  const [senderNumber, setSenderNumber] = useState(user?.phone || '');
  const [transactionId, setTransactionId] = useState('');
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState('');
  const [result, setResult] = useState<{ type: 'success' | 'info' | 'error'; text: string; orderNumber?: string } | null>(null);

  const selectedPlan = plans.find((p) => p.id === selectedPlanId) || plans[0];
  const demoEnabled = settings.enable_demo_instant_pay !== 'false';

  const copyNum = (num: string, label: string) => {
    navigator.clipboard?.writeText(num);
    setCopied(label);
    setTimeout(() => setCopied(''), 1800);
  };

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) {
      window.location.href = '/login?next=/pricing';
      return;
    }
    if (!selectedPlan) return;

    setLoading(true);
    setResult(null);
    try {
      const res = await fetch('/api/v1/payments/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          planId: selectedPlan.id,
          method,
          senderNumber,
          transactionId,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Checkout failed');

      if (data.mode === 'redirect' && data.gatewayUrl) {
        window.location.href = data.gatewayUrl;
        return;
      }

      if (data.mode === 'activated') {
        await refreshUser();
        setResult({
          type: 'success',
          text: lang === 'bn' ? data.messageBn : data.message,
          orderNumber: data.orderNumber,
        });
      } else if (data.mode === 'manual_pending') {
        setTransactionId('');
        setResult({
          type: 'success',
          text: lang === 'bn' ? data.messageBn : data.message,
          orderNumber: data.orderNumber,
        });
      } else {
        setResult({
          type: 'info',
          text: lang === 'bn' ? data.messageBn : data.message,
          orderNumber: data.orderNumber,
        });
      }
    } catch (err) {
      setResult({
        type: 'error',
        text: err instanceof Error ? err.message : 'Checkout failed',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      {/* Header */}
      <div className="text-center max-w-2xl mx-auto space-y-3">
        <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#1E1915]">
          {t.subscription.title}
        </h1>
        <p className="text-base text-[#5C534A]">{t.subscription.subtitle}</p>

        {user?.hasActiveSubscription && user.activeSubscription && (
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#E9F3EF] border border-[#C1DDD2] text-[#1B4D3E] text-xs font-bold mt-2">
            <CheckCircle2 className="w-4 h-4" />
            {t.subscription.activeBadge} —{' '}
            {pickLang(lang, user.activeSubscription.plan.name, user.activeSubscription.plan.nameBn)} (
            {lang === 'bn' ? 'মেয়াদ:' : 'Valid until'}{' '}
            {new Date(user.activeSubscription.endDate).toLocaleDateString()})
          </div>
        )}
      </div>

      {/* Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isSelected = plan.id === selectedPlan?.id;
          return (
            <div
              key={plan.id}
              onClick={() => setSelectedPlanId(plan.id)}
              className={`rounded-2xl p-6 sm:p-7 flex flex-col justify-between cursor-pointer transition-all ${
                isSelected
                  ? 'bg-[#1B4D3E] text-white shadow-xl ring-2 ring-[#174236] ring-offset-2 ring-offset-[#FAF7F2]'
                  : 'paper-card hover:border-[#B9AA95]'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="font-editorial text-xl font-bold">
                    {pickLang(lang, plan.name, plan.nameBn)}
                  </h2>
                  {plan.isPopular && (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded text-[11px] font-bold ${
                        isSelected ? 'bg-[#F5D487] text-[#1E1915]' : 'bg-[#FBF4E4] text-[#A67C2E]'
                      }`}
                    >
                      <Crown className="w-3 h-3" />
                      {lang === 'bn' ? 'জনপ্রিয়' : 'Popular'}
                    </span>
                  )}
                </div>

                <div>
                  <span className="font-editorial text-4xl font-bold">
                    {formatBDT(plan.price, lang)}
                  </span>
                  <span className={`text-sm ml-1.5 ${isSelected ? 'text-white/80' : 'text-[#7D7267]'}`}>
                    / {toBnNumber(plan.durationDays, lang)} {lang === 'bn' ? 'দিন' : 'days'}
                  </span>
                </div>

                <p className={`text-sm leading-relaxed ${isSelected ? 'text-[#DCECE6]' : 'text-[#5C534A]'}`}>
                  {pickLang(lang, plan.description, plan.descriptionBn)}
                </p>

                <ul className="space-y-2.5 pt-2">
                  {plan.features.map((f, idx) => (
                    <li key={idx} className="flex items-start gap-2 text-xs sm:text-sm">
                      <CheckCircle2
                        className={`w-4 h-4 shrink-0 mt-0.5 ${isSelected ? 'text-[#F5D487]' : 'text-[#1B4D3E]'}`}
                      />
                      <span>{lang === 'bn' ? f.bn : f.en}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <button
                type="button"
                className={`mt-7 w-full py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#FAF7F2] text-[#1B4D3E]'
                    : 'bg-[#1E1915] text-white hover:bg-[#174236]'
                }`}
              >
                {isSelected
                  ? lang === 'bn'
                    ? '✓ নির্বাচিত প্ল্যান'
                    : '✓ Selected Plan'
                  : t.subscription.choosePlan}
              </button>
            </div>
          );
        })}
      </div>

      {/* Checkout Panel */}
      {selectedPlan && (
        <div className="paper-card rounded-2xl p-6 sm:p-10 max-w-3xl mx-auto space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#EFE8DC] pb-5">
            <div>
              <h2 className="font-editorial text-2xl font-bold text-[#1E1915]">
                {t.subscription.paymentMethod}
              </h2>
              <p className="text-sm text-[#5C534A] mt-0.5">
                {pickLang(lang, selectedPlan.name, selectedPlan.nameBn)} ·{' '}
                <strong className="text-[#174236]">{formatBDT(selectedPlan.price, lang)}</strong> (
                {toBnNumber(selectedPlan.durationDays, lang)} {t.subscription.days})
              </p>
            </div>
            <div className="flex items-center gap-1.5 text-xs text-[#1B4D3E] font-semibold">
              <ShieldCheck className="w-4 h-4" />
              {lang === 'bn' ? 'নিরাপদ যাচাইকৃত পেমেন্ট' : 'Verified Payment'}
            </div>
          </div>

          {/* Method Selector Tabs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => setMethod('BKASH_MANUAL')}
              className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                method === 'BKASH_MANUAL'
                  ? 'border-[#174236] bg-[#FCF3F0]'
                  : 'border-[#E5DDD0] bg-white hover:bg-[#FAF7F2]'
              }`}
            >
              <Smartphone className="w-5 h-5 text-[#D12053] shrink-0" />
              <div>
                <p className="font-bold text-sm text-[#1E1915]">{t.subscription.manualBkash}</p>
                <p className="text-[11px] text-[#7D7267]">Send Money → TrxID</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMethod('NAGAD_MANUAL')}
              className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                method === 'NAGAD_MANUAL'
                  ? 'border-[#174236] bg-[#FCF3F0]'
                  : 'border-[#E5DDD0] bg-white hover:bg-[#FAF7F2]'
              }`}
            >
              <Smartphone className="w-5 h-5 text-[#EA580C] shrink-0" />
              <div>
                <p className="font-bold text-sm text-[#1E1915]">{t.subscription.manualNagad}</p>
                <p className="text-[11px] text-[#7D7267]">Send Money → TrxID</p>
              </div>
            </button>

            <button
              type="button"
              onClick={() => setMethod('SSLCOMMERZ')}
              className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                method === 'SSLCOMMERZ'
                  ? 'border-[#174236] bg-[#FCF3F0]'
                  : 'border-[#E5DDD0] bg-white hover:bg-[#FAF7F2]'
              }`}
            >
              <CreditCard className="w-5 h-5 text-[#1B4D3E] shrink-0" />
              <div>
                <p className="font-bold text-sm text-[#1E1915]">{t.subscription.sslcommerz}</p>
                <p className="text-[11px] text-[#7D7267]">Visa / Master / MFS Gateway API</p>
              </div>
            </button>

            {demoEnabled && (
              <button
                type="button"
                onClick={() => setMethod('DEMO_INSTANT')}
                className={`p-3.5 rounded-xl border text-left flex items-center gap-3 cursor-pointer ${
                  method === 'DEMO_INSTANT'
                    ? 'border-[#1B4D3E] bg-[#E9F3EF]'
                    : 'border-[#E5DDD0] bg-white hover:bg-[#FAF7F2]'
                }`}
              >
                <Zap className="w-5 h-5 text-[#1B4D3E] shrink-0" />
                <div>
                  <p className="font-bold text-sm text-[#1E1915]">{t.subscription.demoInstant}</p>
                  <p className="text-[11px] text-[#7D7267]">Instant Pro unlock for testing</p>
                </div>
              </button>
            )}
          </div>

          <form onSubmit={handleCheckout} className="space-y-4">
            {(method === 'BKASH_MANUAL' || method === 'NAGAD_MANUAL') && (
              <>
                <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] p-4 space-y-2 text-sm">
                  <p className="font-semibold text-[#1E1915]">
                    {lang === 'bn'
                      ? `ধাপ ১: নিচের ${method === 'BKASH_MANUAL' ? 'বিকাশ' : 'নগদ'} নম্বরে ${formatBDT(selectedPlan.price, 'bn')} Send Money করুন:`
                      : `Step 1: Send ${formatBDT(selectedPlan.price, 'en')} via ${method === 'BKASH_MANUAL' ? 'bKash' : 'Nagad'} to:`}
                  </p>
                  <div className="flex items-center justify-between bg-white px-4 py-2.5 rounded-lg border border-[#DDD3C4]">
                    <div>
                      <span className="font-mono text-base font-bold text-[#174236]">
                        {method === 'BKASH_MANUAL'
                          ? settings.bkash_number || '01700-000000'
                          : settings.nagad_number || '01800-000000'}
                      </span>
                      <span className="text-xs text-[#7D7267] ml-2">
                        ({method === 'BKASH_MANUAL' ? settings.bkash_type || 'Personal' : settings.nagad_type || 'Personal'})
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        copyNum(
                          method === 'BKASH_MANUAL'
                            ? settings.bkash_number || '01700-000000'
                            : settings.nagad_number || '01800-000000',
                          method
                        )
                      }
                      className="inline-flex items-center gap-1 text-xs font-semibold text-[#1B4D3E] cursor-pointer"
                    >
                      {copied === method ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      {copied === method ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-[#3D352E] mb-1">
                      {t.subscription.senderPhone} *
                    </label>
                    <input
                      type="tel"
                      required
                      value={senderNumber}
                      onChange={(e) => setSenderNumber(e.target.value)}
                      placeholder="017XXXXXXXX"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#174236]"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-[#3D352E] mb-1">
                      {t.subscription.trxId} *
                    </label>
                    <input
                      type="text"
                      required
                      value={transactionId}
                      onChange={(e) => setTransactionId(e.target.value)}
                      placeholder="e.g. BKH84K92LM"
                      className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm uppercase font-mono focus:outline-none focus:border-[#174236]"
                    />
                  </div>
                </div>
              </>
            )}

            {method === 'SSLCOMMERZ' && (
              <div className="rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] p-4 text-xs sm:text-sm text-[#4E463E]">
                {lang === 'bn'
                  ? 'SSLCommerz / bKash Merchant Gateway API-র সাথে সংযুক্ত। লাইভ স্টোর কী কনফিগার করা থাকলে আপনাকে নিরাপদ পেমেন্ট গেটওয়েতে রিডাইরেক্ট করা হবে।'
                  : 'Connected to SSLCommerz / bKash Merchant Gateway architecture with server-to-server webhook verification.'}
              </div>
            )}

            {method === 'DEMO_INSTANT' && (
              <div className="rounded-xl bg-[#E9F3EF] border border-[#C6DFD5] p-4 text-xs sm:text-sm text-[#1B4D3E]">
                {lang === 'bn'
                  ? 'টেস্ট মোডে ক্লিক করার সাথে সাথেই কোনো টাকা কাটা ছাড়াই আপনার অ্যাকাউন্টে প্রিমিয়াম সাবস্ক্রিপশন সক্রিয় হবে।'
                  : 'Activates your subscription immediately in Test Mode so you can try all Premium PDFs, Audiobooks & Podcasts.'}
              </div>
            )}

            {result && (
              <div
                className={`rounded-xl p-4 text-sm flex items-start gap-2.5 ${
                  result.type === 'success'
                    ? 'bg-[#E9F3EF] border border-[#C1DDD2] text-[#1B4D3E]'
                    : result.type === 'error'
                      ? 'bg-red-50 border border-red-200 text-red-700'
                      : 'bg-[#FBF4E4] border border-[#EAD9B0] text-[#6E5118]'
                }`}
              >
                {result.type === 'success' ? (
                  <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-medium">{result.text}</p>
                  {result.orderNumber && (
                    <p className="text-xs font-mono mt-1">Order: {result.orderNumber}</p>
                  )}
                  {result.type === 'success' && (
                    <Link href="/dashboard" className="inline-block mt-2 text-xs font-bold underline">
                      {lang === 'bn' ? 'আমার লাইব্রেরিতে যান →' : 'Go to My Library →'}
                    </Link>
                  )}
                </div>
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full py-3.5 rounded-xl bg-[#174236] text-white font-bold text-sm hover:bg-[#103128] transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
            >
              {loading
                ? '...'
                : user
                  ? `${t.subscription.submitPayment} (${formatBDT(selectedPlan.price, lang)})`
                  : lang === 'bn'
                    ? 'সাবস্ক্রাইব করতে লগইন করুন'
                    : 'Sign In to Subscribe'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
