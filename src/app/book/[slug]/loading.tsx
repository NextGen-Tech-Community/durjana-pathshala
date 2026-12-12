import React from 'react';
import { OkhhorLoader } from '@/components/OkhhorLoader';

export default function BookDetailLoading() {
  return (
    <div className="min-h-[65vh] flex items-center justify-center px-4">
      <OkhhorLoader message="বইয়ের বিস্তারিত তথ্য লোড হচ্ছে..." />
    </div>
  );
}
