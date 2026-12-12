import React from 'react';
import { OkhhorLogo } from '@/components/OkhhorLogo';

export default function Loading() {
  return (
    <div className="min-h-[65vh] max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 flex flex-col items-center justify-center gap-6">
      <div className="flex flex-col items-center gap-3 animate-pulse">
        <OkhhorLogo size="lg" />
        <div className="flex items-center gap-2 text-xs font-semibold text-[#0A2647]">
          <span className="w-2 h-2 rounded-full bg-[#F2A922] animate-bounce" />
          <span>অক্ষরে অক্ষরে জ্ঞানের পথে · লোড হচ্ছে...</span>
        </div>
      </div>

      <div className="w-full grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mt-4 animate-pulse">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="space-y-2.5">
            <div className="aspect-[2/3] rounded-xl bg-[#E6E3DB]" />
            <div className="h-3.5 w-4/5 rounded bg-[#E6E3DB]" />
            <div className="h-3 w-1/2 rounded bg-[#ECEAE2]" />
          </div>
        ))}
      </div>
    </div>
  );
}
