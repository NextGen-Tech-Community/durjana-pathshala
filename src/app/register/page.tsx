'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen } from 'lucide-react';
import { useApp } from '@/components/AppProvider';

export default function RegisterPage() {
  const { lang, refreshUser } = useApp();
  const router = useRouter();
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '', confirm: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.password !== form.confirm) {
      setError(lang === 'bn' ? 'পাসওয়ার্ড দুটি মেলেনি' : 'Passwords do not match');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/v1/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          email: form.email,
          phone: form.phone,
          password: form.password,
          preferredLanguage: lang,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Registration failed');
      await refreshUser();
      router.push('/dashboard');
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Registration failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-12">
      <div className="paper-card rounded-2xl p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#1B4D3E] text-white flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h1 className="font-editorial text-2xl font-bold text-[#1E1915]">
            {lang === 'bn' ? 'নতুন পাঠক অ্যাকাউন্ট তৈরি করুন' : 'Create Reader Account'}
          </h1>
          <p className="text-xs text-[#5C534A]">
            {lang === 'bn'
              ? 'ফ্রি বই পড়ুন, বুকমার্ক করুন এবং মাত্র ৳২০/মাসে প্রিমিয়াম পাস নিন'
              : 'Read free books, save bookmarks, and unlock Pro for ৳20/month'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#3D352E] mb-1">
              {lang === 'bn' ? 'পূর্ণ নাম *' : 'Full Name *'}
            </label>
            <input
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D352E] mb-1">
              {lang === 'bn' ? 'ইমেইল *' : 'Email Address *'}
            </label>
            <input
              type="email"
              required
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D352E] mb-1">
              {lang === 'bn' ? 'মোবাইল নম্বর (ঐচ্ছিক)' : 'Mobile Number (Optional)'}
            </label>
            <input
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="017XXXXXXXX"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-[#3D352E] mb-1">
                {lang === 'bn' ? 'পাসওয়ার্ড *' : 'Password *'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D352E] mb-1">
                {lang === 'bn' ? 'নিশ্চিত করুন *' : 'Confirm *'}
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={form.confirm}
                onChange={(e) => setForm({ ...form, confirm: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#1B4D3E] text-white font-bold text-sm hover:bg-[#143B2F] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? '...' : lang === 'bn' ? 'নিবন্ধন সম্পন্ন করুন' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-[#5C534A]">
          {lang === 'bn' ? 'ইতিমধ্যে অ্যাকাউন্ট আছে?' : 'Already have an account?'}{' '}
          <Link href="/login" className="text-[#9E3A24] font-bold hover:underline">
            {lang === 'bn' ? 'লগইন করুন' : 'Sign In'}
          </Link>
        </p>
      </div>
    </div>
  );
}
