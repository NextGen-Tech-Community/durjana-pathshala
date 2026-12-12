import React from 'react';
import { OkhhorLoader } from '@/components/OkhhorLoader';

export default function ReaderLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#F4F2EC] px-4">
      <OkhhorLoader
        message="অক্ষর ই-ইঙ্ক রিডার ও অডিও প্রস্তুত হচ্ছে..."
        subMessage="অনুগ্রহ করে কয়েক সেকেন্ড অপেক্ষা করুন"
      />
    </div>
  );
}
