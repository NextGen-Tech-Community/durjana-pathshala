import React from 'react';
import Link from 'next/link';
import { OkhhorLogo } from '@/components/OkhhorLogo';

export default function NotFound() {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center px-4 text-center space-y-5">
      <OkhhorLogo size="md" />
      <div className="space-y-1.5">
        <h1 className="font-editorial text-3xl font-bold text-[#0A2647]">৪০৪ · পেজটি পাওয়া যায়নি</h1>
        <p className="text-sm text-[#5A5852]">আপনি যে বই বা পেজটি খুঁজছেন তা সরিয়ে ফেলা হয়েছে বা লিংকটি সঠিক নয়।</p>
      </div>
      <div className="flex items-center gap-3">
        <Link href="/books" className="px-5 py-2.5 rounded-full bg-[#0A2647] text-white text-xs font-bold hover:bg-[#174236]">
          বইসমূহ দেখুন
        </Link>
        <Link href="/" className="px-5 py-2.5 rounded-full border border-[#D8D4C9] text-[#141413] text-xs font-bold hover:bg-[#ECEAE2]">
          হোমপেজে ফিরুন
        </Link>
      </div>
    </div>
  );
}
