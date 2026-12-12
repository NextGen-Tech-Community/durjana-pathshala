import React from 'react';

export default function Loading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10 animate-pulse">
      <div className="rounded-3xl bg-[#ECEAE2] h-56 w-full" />
      <div className="space-y-4">
        <div className="h-7 w-48 rounded-lg bg-[#E6E3DB]" />
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="space-y-2.5">
              <div className="aspect-[2/3] rounded-xl bg-[#E6E3DB]" />
              <div className="h-3.5 w-4/5 rounded bg-[#E6E3DB]" />
              <div className="h-3 w-1/2 rounded bg-[#ECEAE2]" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
