'use client';

import React, { useState } from 'react';
import { BookPlus, CheckCircle2 } from 'lucide-react';
import { useApp } from '@/components/AppProvider';

export default function BookRequestPage() {
  const { lang, user } = useApp();
  const [form, setForm] = useState({
    requesterName: user?.name || '',
    requesterEmail: user?.email || '',
    bookTitle: '',
    authorName: '',
    category: '',
    notes: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');
    try {
      const res = await fetch('/api/v1/book-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...form,
          requesterName: form.requesterName || user?.name || '',
          requesterEmail: form.requesterEmail || user?.email || '',
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Submission failed');
      setDone(true);
      setForm({ requesterName: user?.name || '', requesterEmail: user?.email || '', bookTitle: '', authorName: '', category: '', notes: '' });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12">
      <div className="paper-card rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#F2ECE1] text-[#9E3A24] flex items-center justify-center">
            <BookPlus className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E1915]">
              {lang === 'bn' ? 'নতুন বইয়ের অনুরোধ করুন' : 'Request a Book'}
            </h1>
            <p className="text-sm text-[#5C534A]">
              {lang === 'bn'
                ? 'আপনার পছন্দের কোনো বই লাইব্রেরিতে না থাকলে আমাদের জানান — আমরা PDF আপলোড করব।'
                : 'Can’t find a book? Submit a request and our editorial team will add it.'}
            </p>
          </div>
        </div>

        {done ? (
          <div className="rounded-xl bg-[#E9F3EF] border border-[#C5DFD4] p-6 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-[#1B4D3E] mx-auto" />
            <h2 className="font-editorial text-xl font-bold text-[#1B4D3E]">
              {lang === 'bn' ? 'আপনার অনুরোধ সফলভাবে জমা হয়েছে!' : 'Request Submitted Successfully!'}
            </h2>
            <p className="text-sm text-[#2D5F4E]">
              {lang === 'bn'
                ? 'অ্যাডমিন প্যানেলে আপনার অনুরোধটি যুক্ত হয়েছে। বইটি আপলোড হলে আপনি দেখতে পাবেন।'
                : 'Our admin team has received your request and will review it shortly.'}
            </p>
            <button
              type="button"
              onClick={() => setDone(false)}
              className="mt-3 px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-semibold cursor-pointer"
            >
              {lang === 'bn' ? 'আরেকটি বই অনুরোধ করুন' : 'Request Another Book'}
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3D352E] mb-1">
                  {lang === 'bn' ? 'আপনার নাম *' : 'Your Name *'}
                </label>
                <input
                  type="text"
                  required
                  value={form.requesterName || user?.name || ''}
                  onChange={(e) => setForm({ ...form, requesterName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3D352E] mb-1">
                  {lang === 'bn' ? 'ইমেইল *' : 'Email *'}
                </label>
                <input
                  type="email"
                  required
                  value={form.requesterEmail || user?.email || ''}
                  onChange={(e) => setForm({ ...form, requesterEmail: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D352E] mb-1">
                {lang === 'bn' ? 'বইয়ের নাম *' : 'Book Title *'}
              </label>
              <input
                type="text"
                required
                value={form.bookTitle}
                onChange={(e) => setForm({ ...form, bookTitle: e.target.value })}
                placeholder={lang === 'bn' ? 'যেমন: শেষের কবিতা / BCS Digest' : 'e.g., Shesher Kobita / BCS Digest'}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#3D352E] mb-1">
                  {lang === 'bn' ? 'লেখকের নাম' : 'Author Name'}
                </label>
                <input
                  type="text"
                  value={form.authorName}
                  onChange={(e) => setForm({ ...form, authorName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#3D352E] mb-1">
                  {lang === 'bn' ? 'ক্যাটাগরি' : 'Category'}
                </label>
                <input
                  type="text"
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  placeholder={lang === 'bn' ? 'উপন্যাস / ইসলামিক / বিসিএস' : 'Novel / Islamic / Job Prep'}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#3D352E] mb-1">
                {lang === 'bn' ? 'অতিরিক্ত তথ্য (ঐচ্ছিক)' : 'Additional Notes (Optional)'}
              </label>
              <textarea
                rows={3}
                value={form.notes}
                onChange={(e) => setForm({ ...form, notes: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
              />
            </div>

            {error && <p className="text-sm text-red-700 font-medium">{error}</p>}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3 rounded-xl bg-[#9E3A24] text-white font-bold text-sm hover:bg-[#7F2D1B] disabled:opacity-50 cursor-pointer"
            >
              {submitting ? '...' : lang === 'bn' ? 'অনুরোধ জমা দিন' : 'Submit Book Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
