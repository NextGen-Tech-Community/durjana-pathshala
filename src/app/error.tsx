'use client';

import React from 'react';
import Link from 'next/link';
import { RefreshCw } from 'lucide-react';
import { OkhhorLogo } from '@/components/OkhhorLogo';

/**
 * OWASP A10:2025 — Safe Global Error Boundary (never leaks stack traces to users)
 */
export default function GlobalError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center space-y-5">
      <OkhhorLogo size="md" />
      <div className="space-y-2 max-w-md">
        <h1 className="font-editorial text-2xl font-bold text-[#0A2647]">
          কিছু একটা সাময়িক সমস্যা হয়েছে
        </h1>
        <p className="text-sm text-[#5A5852]">
          অনুগ্রহ করে আবার চেষ্টা করুন অথবা হোমপেজে ফিরে যান। আপনার তথ্য নিরাপদ আছে।
        </p>
      </div>
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => reset()}
          className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#0A2647] text-white text-xs font-bold hover:bg-[#174236] transition-colors cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          আবার চেষ্টা করুন
        </button>
        <Link
          href="/"
          className="px-5 py-2.5 rounded-full border border-[#D8D4C9] text-[#141413] text-xs font-bold hover:bg-[#ECEAE2]"
        >
          হোমপেজে ফিরুন
        </Link>
      </div>
    </div>
  );
}
