import React from 'react';

export default function BooksLoading() {
  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 animate-pulse">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="hidden lg:block lg:col-span-3 space-y-4">
          <div className="h-96 rounded-2xl bg-[#ECEAE2]" />
        </div>
        <div className="lg:col-span-9 space-y-5">
          <div className="h-14 rounded-2xl bg-[#ECEAE2]" />
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
            {Array.from({ length: 12 }).map((_, i) => (
              <div key={i} className="space-y-2.5">
                <div className="aspect-[2/3] rounded-xl bg-[#E6E3DB]" />
                <div className="h-3.5 w-4/5 rounded bg-[#E6E3DB]" />
                <div className="h-3 w-1/2 rounded bg-[#ECEAE2]" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
