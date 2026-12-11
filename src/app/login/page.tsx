'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { BookOpen, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { useApp } from '@/components/AppProvider';

export default function LoginPage() {
  const { lang, refreshUser } = useApp();
  const router = useRouter();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ identifier, password }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Login failed');
      await refreshUser();
      const params = new URLSearchParams(window.location.search);
      const next = params.get('next');
      if (next) {
        router.push(next);
      } else if (data.user.role === 'ADMIN' || data.user.role === 'SUPER_ADMIN') {
        router.push('/admin');
      } else {
        router.push('/dashboard');
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="paper-card rounded-2xl p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-xl bg-[#9E3A24] text-white flex items-center justify-center mx-auto">
            <BookOpen className="w-6 h-6" />
          </div>
          <h1 className="font-editorial text-2xl font-bold text-[#1E1915]">
            {lang === 'bn' ? 'অ্যাকাউন্টে লগইন করুন' : 'Sign In to Your Library'}
          </h1>
          <p className="text-xs text-[#5C534A]">
            {lang === 'bn'
              ? 'ইমেইল অথবা মোবাইল নম্বর দিয়ে প্রবেশ করুন'
              : 'Enter your email or mobile number to continue'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#3D352E] mb-1">
              {lang === 'bn' ? 'ইমেইল বা মোবাইল নম্বর' : 'Email or Mobile Number'}
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#84796D] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                required
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder="you@example.com / 017..."
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D352E] mb-1">
              {lang === 'bn' ? 'পাসওয়ার্ড' : 'Password'}
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#84796D] absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-10 pr-3 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm focus:outline-none focus:border-[#9E3A24]"
              />
            </div>
          </div>

          {error && <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-2.5">{error}</p>}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 rounded-xl bg-[#9E3A24] text-white font-bold text-sm hover:bg-[#7F2D1B] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? '...' : lang === 'bn' ? 'লগইন করুন' : 'Sign In'}
          </button>
        </form>

        {/* Quick Demo Credential Fillers */}
        <div className="pt-4 border-t border-[#EFE8DC] space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#84796D] text-center">
            {lang === 'bn' ? 'দ্রুত টেস্ট অ্যাকাউন্ট' : 'Quick Demo Accounts'}
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setIdentifier('admin@durjanapathshala.com');
                setPassword('Admin@123');
              }}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#1E1915] text-white text-xs font-medium hover:bg-[#332B24] cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5 text-[#E5C17B]" />
              Admin
            </button>
            <button
              type="button"
              onClick={() => {
                setIdentifier('reader@durjanapathshala.com');
                setPassword('Reader@123');
              }}
              className="flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-[#E9F3EF] text-[#1B4D3E] text-xs font-semibold hover:bg-[#D9ECE4] cursor-pointer"
            >
              <User className="w-3.5 h-3.5" />
              Pro Reader
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-[#5C534A]">
          {lang === 'bn' ? 'অ্যাকাউন্ট নেই?' : 'New to Durjana Pathshala?'}{' '}
          <Link href="/register" className="text-[#9E3A24] font-bold hover:underline">
            {lang === 'bn' ? 'নিবন্ধন করুন' : 'Create Account'}
          </Link>
        </p>
      </div>
    </div>
  );
}
