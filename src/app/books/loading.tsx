import React from 'react';
import { OkhhorLoader } from '@/components/OkhhorLoader';

export default function BooksLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <OkhhorLoader message="অক্ষর বইয়ের তালিকা লোড হচ্ছে..." />
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 animate-pulse">
        {Array.from({ length: 8 }).map((_, i) => (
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
