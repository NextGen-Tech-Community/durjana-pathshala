'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Crown } from 'lucide-react';
import { useApp } from './AppProvider';

interface GoogleAdSlotProps {
  compact?: boolean;
}

declare global {
  interface Window {
    adsbygoogle?: unknown[];
  }
}

/**
 * Non-intrusive Footer-only Google AdSense unit.
 * Automatically hidden for active ৳20/month Pro subscribers (100% Ad-Free).
 */
export function GoogleAdSlot({ compact = false }: GoogleAdSlotProps) {
  const { user, lang, settings } = useApp();
  const isEnabled = settings.adsense_enabled !== 'false';
  const isReaderAllowed = settings.adsense_reader_footer !== 'false';
  const clientId = settings.adsense_client_id?.trim() || '';
  const slotId = settings.adsense_footer_slot?.trim() || '';

  useEffect(() => {
    if (!isEnabled || (compact && !isReaderAllowed)) return;
    if (!clientId || !slotId || user?.hasActiveSubscription) return;
    if (typeof window === 'undefined') return;
    try {
      if (!document.querySelector('script[data-dp-adsense="1"]')) {
        const script = document.createElement('script');
        script.async = true;
        script.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(clientId)}`;
        script.crossOrigin = 'anonymous';
        script.setAttribute('data-dp-adsense', '1');
        document.head.appendChild(script);
      }
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // ignore adblock / script errors
    }
  }, [clientId, slotId, isEnabled, isReaderAllowed, compact, user?.hasActiveSubscription]);

  // Respect Admin ON/OFF toggles & hide completely for paid ৳20/month Pro subscribers
  if (!isEnabled || (compact && !isReaderAllowed) || user?.hasActiveSubscription) {
    return null;
  }

  return (
    <div
      className={`w-full ${
        compact
          ? 'py-2 px-3 bg-[#ECEAE2]/90 border-t border-[#DCD8CC] text-[#52504A]'
          : 'py-4 px-4 bg-[#1C1C1A] border-t border-white/10 text-[#C8C4BA]'
      }`}
    >
      <div className="max-w-5xl mx-auto">
        {clientId && slotId ? (
          <div className="text-center">
            <p className="text-[10px] uppercase tracking-widest opacity-55 mb-1">Advertisement</p>
            <ins
              className="adsbygoogle block"
              style={{ display: 'block', minHeight: compact ? '52px' : '90px' }}
              data-ad-client={clientId}
              data-ad-slot={slotId}
              data-ad-format="horizontal"
              data-full-width-responsive="true"
            />
          </div>
        ) : (
          <div
            className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 ${
              compact
                ? 'py-2 border-[#D8D4C9] bg-white/75 text-xs'
                : 'py-3 border-white/10 bg-white/[0.04] text-xs'
            }`}
          >
            <div className="flex items-center gap-2.5">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-[#B08943]/20 text-[#B08943]">
                {lang === 'bn' ? 'ফুটার অ্যাড স্পট' : 'Google AdSense Footer'}
              </span>
              <span className="opacity-85">
                {lang === 'bn'
                  ? 'ফ্রি পাঠকদের জন্য শুধু ফুটারে বিজ্ঞাপন — বই পড়ার মাঝে কোনো বিরক্তি নেই।'
                  : 'Non-intrusive footer-only Google Ads for free readers — zero reading interruptions.'}
              </span>
            </div>
            <Link
              href="/pricing"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#174236] text-white text-[11px] font-semibold hover:bg-[#1E5949] transition-colors shrink-0"
            >
              <Crown className="w-3 h-3 text-[#D8B46A]" />
              {lang === 'bn' ? '৳২০/মাসে বিজ্ঞাপনমুক্ত পড়ুন' : 'Go Ad-Free (৳20/mo)'}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
