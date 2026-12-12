'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  BookOpen,
  Bookmark,
  Heart,
  Crown,
  Clock,
  CreditCard,
  Bell,
  Settings,
  BookPlus,
  Trash2,
  StickyNote,
  Wallet,
} from 'lucide-react';
import { useApp } from './AppProvider';
import { pickLang } from '@/lib/i18n';
import { formatBDT, toBnNumber } from '@/lib/utils';
import { WalletPanel } from './WalletPanel';

interface DashboardData {
  user: {
    id: string;
    name: string;
    email: string;
    phone: string | null;
    preferredLanguage: string;
  };
  activeSubscription: {
    id: string;
    startDate: string;
    endDate: string;
    plan: { name: string; nameBn: string; price: number };
  } | null;
  readingHistory: {
    id: string;
    currentPage: number;
    totalPages: number;
    progressPercent: number;
    readingSeconds: number;
    lastReadAt: string;
    book: { id: string; title: string; titleBn: string; slug: string; coverImage: string };
  }[];
  favorites: {
    id: string;
    book: { id: string; title: string; titleBn: string; slug: string; coverImage: string; bookType: string };
  }[];
  bookmarks: {
    id: string;
    pageNumber: number;
    title: string | null;
    book: { id: string; title: string; titleBn: string; slug: string };
  }[];
  notes: {
    id: string;
    pageNumber: number;
    note: string;
    book: { id: string; title: string; titleBn: string; slug: string };
  }[];
  payments: {
    id: string;
    orderNumber: string;
    amount: number;
    method: string;
    transactionId: string | null;
    status: string;
    createdAt: string;
  }[];
  bookRequests: {
    id: string;
    bookTitle: string;
    authorName: string | null;
    status: string;
    adminReply: string | null;
    createdAt: string;
  }[];
  notifications: {
    id: string;
    title: string;
    titleBn: string | null;
    message: string;
    messageBn: string | null;
    createdAt: string;
  }[];
}

export function UserDashboardClient({ data }: { data: DashboardData }) {
  const { lang, setLang, refreshUser } = useApp();
  const [tab, setTab] = useState<'wallet' | 'reading' | 'favorites' | 'bookmarks' | 'payments' | 'requests' | 'profile'>('wallet');
  const [bookmarks, setBookmarks] = useState(data.bookmarks);
  const [favorites, setFavorites] = useState(data.favorites);
  const [profileForm, setProfileForm] = useState({
    name: data.user.name,
    phone: data.user.phone || '',
    preferredLanguage: data.user.preferredLanguage as 'bn' | 'en',
    currentPassword: '',
    newPassword: '',
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileMsg, setProfileMsg] = useState('');

  const totalReadingMins = Math.round(
    data.readingHistory.reduce((sum, h) => sum + h.readingSeconds, 0) / 60
  );

  const removeFavorite = async (bookId: string) => {
    await fetch('/api/v1/favorites', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookId }),
    });
    setFavorites((prev) => prev.filter((f) => f.book.id !== bookId));
  };

  const removeBookmark = async (id: string) => {
    await fetch('/api/v1/bookmarks', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id }),
    });
    setBookmarks((prev) => prev.filter((b) => b.id !== id));
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setProfileMsg('');
    try {
      const res = await fetch('/api/v1/auth/me', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: profileForm.name,
          phone: profileForm.phone,
          preferredLanguage: profileForm.preferredLanguage,
          ...(profileForm.newPassword
            ? { currentPassword: profileForm.currentPassword, newPassword: profileForm.newPassword }
            : {}),
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to update');
      setLang(profileForm.preferredLanguage);
      await refreshUser();
      setProfileForm((p) => ({ ...p, currentPassword: '', newPassword: '' }));
      setProfileMsg(lang === 'bn' ? 'প্রোফাইল আপডেট হয়েছে!' : 'Profile updated successfully!');
    } catch (err) {
      setProfileMsg(err instanceof Error ? err.message : 'Update failed');
    } finally {
      setSavingProfile(false);
    }
  };

  const tabs = [
    { id: 'wallet', label: lang === 'bn' ? 'আয় ও ওয়ালেট (৳)' : 'Earnings & Wallet', icon: Wallet },
    { id: 'reading', label: lang === 'bn' ? 'পড়ার ইতিহাস' : 'Continue Reading', icon: BookOpen },
    { id: 'favorites', label: lang === 'bn' ? 'পছন্দের বই' : 'Favorites', icon: Heart },
    { id: 'bookmarks', label: lang === 'bn' ? 'বুকমার্ক ও নোটস' : 'Bookmarks & Notes', icon: Bookmark },
    { id: 'payments', label: lang === 'bn' ? 'সাবস্ক্রিপশন ও পেমেন্ট' : 'Billing & Pass', icon: CreditCard },
    { id: 'requests', label: lang === 'bn' ? 'বইয়ের অনুরোধ' : 'Book Requests', icon: BookPlus },
    { id: 'profile', label: lang === 'bn' ? 'প্রোফাইল ও সেটিংস' : 'Profile & Settings', icon: Settings },
  ] as const;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Top User Welcome & Subscription Banner */}
      <div className="paper-card rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div>
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E1915]">
            {lang === 'bn' ? `স্বাগতম, ${data.user.name}` : `Welcome back, ${data.user.name}`}
          </h1>
          <p className="text-sm text-[#5C534A] mt-1">{data.user.email}</p>
        </div>

        {data.activeSubscription ? (
          <div className="rounded-xl bg-[#1B4D3E] text-white px-5 py-3.5 flex items-center gap-4">
            <Crown className="w-7 h-7 text-[#F5D487] shrink-0" />
            <div>
              <p className="text-xs text-[#D5E6DF] uppercase tracking-wider font-semibold">
                {lang === 'bn' ? 'সক্রিয় মেম্বারশিপ' : 'Active Membership'}
              </p>
              <p className="font-bold text-sm">
                {pickLang(lang, data.activeSubscription.plan.name, data.activeSubscription.plan.nameBn)} ·{' '}
                {lang === 'bn' ? 'মেয়াদ:' : 'Until'}{' '}
                {new Date(data.activeSubscription.endDate).toLocaleDateString()}
              </p>
            </div>
          </div>
        ) : (
          <Link
            href="/pricing"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#174236] text-white font-bold text-sm hover:bg-[#103128] shrink-0"
          >
            <Crown className="w-4 h-4 text-[#F5D487]" />
            {lang === 'bn' ? '৳২০/মাস প্রিমিয়াম পাস চালু করুন' : 'Activate ৳20/mo Reader Pass'}
          </Link>
        )}
      </div>

      {/* Summary Stats Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="paper-card rounded-xl p-5">
          <div className="flex items-center justify-between text-[#174236]">
            <span className="text-xs font-semibold text-[#5C534A]">{lang === 'bn' ? 'পঠিত বই' : 'Books Opened'}</span>
            <BookOpen className="w-4 h-4" />
          </div>
          <p className="font-editorial text-3xl font-bold mt-2">{toBnNumber(data.readingHistory.length, lang)}</p>
        </div>
        <div className="paper-card rounded-xl p-5">
          <div className="flex items-center justify-between text-[#1B4D3E]">
            <span className="text-xs font-semibold text-[#5C534A]">{lang === 'bn' ? 'পড়ার সময় (মিনিট)' : 'Reading Minutes'}</span>
            <Clock className="w-4 h-4" />
          </div>
          <p className="font-editorial text-3xl font-bold mt-2">{toBnNumber(totalReadingMins, lang)}</p>
        </div>
        <div className="paper-card rounded-xl p-5">
          <div className="flex items-center justify-between text-[#A67C2E]">
            <span className="text-xs font-semibold text-[#5C534A]">{lang === 'bn' ? 'পছন্দের বই' : 'Favorites'}</span>
            <Heart className="w-4 h-4" />
          </div>
          <p className="font-editorial text-3xl font-bold mt-2">{toBnNumber(favorites.length, lang)}</p>
        </div>
        <div className="paper-card rounded-xl p-5">
          <div className="flex items-center justify-between text-[#174236]">
            <span className="text-xs font-semibold text-[#5C534A]">{lang === 'bn' ? 'বুকমার্ক ও নোট' : 'Bookmarks & Notes'}</span>
            <Bookmark className="w-4 h-4" />
          </div>
          <p className="font-editorial text-3xl font-bold mt-2">
            {toBnNumber(bookmarks.length + data.notes.length, lang)}
          </p>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 border-b border-[#E5DDD0]">
        {tabs.map((item) => {
          const Icon = item.icon;
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-t-xl text-sm font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? 'bg-[#1E1915] text-white'
                  : 'text-[#5C534A] hover:bg-[#EFE7DA]'
              }`}
            >
              <Icon className="w-4 h-4" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="min-h-[320px]">
        {tab === 'wallet' && <WalletPanel />}

        {tab === 'reading' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.readingHistory.length === 0 ? (
              <div className="md:col-span-2 paper-card rounded-2xl p-10 text-center space-y-3">
                <p className="text-sm text-[#5C534A]">
                  {lang === 'bn' ? 'আপনি এখনো কোনো বই পড়া শুরু করেননি।' : 'You have not started reading any books yet.'}
                </p>
                <Link href="/books" className="inline-block px-5 py-2.5 rounded-xl bg-[#174236] text-white text-sm font-semibold">
                  {lang === 'bn' ? 'লাইব্রেরি ঘুরে দেখুন' : 'Explore Books'}
                </Link>
              </div>
            ) : (
              data.readingHistory.map((item) => (
                <div key={item.id} className="paper-card rounded-xl p-4 flex items-center gap-4">
                  <img
                    src={item.book.coverImage}
                    alt={item.book.titleBn}
                    className="w-16 h-22 rounded-lg object-cover shrink-0 border border-[#E5DDD0]"
                  />
                  <div className="flex-1 min-w-0 space-y-2">
                    <Link href={`/book/${item.book.slug}`} className="font-editorial font-bold text-base truncate block hover:text-[#174236]">
                      {pickLang(lang, item.book.title, item.book.titleBn)}
                    </Link>
                    <div className="w-full h-2 rounded-full bg-[#EFE7DA] overflow-hidden">
                      <div
                        className="h-full bg-[#1B4D3E] rounded-full"
                        style={{ width: `${Math.min(100, item.progressPercent)}%` }}
                      />
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#6B6860]">
                      <span>
                        {lang === 'bn' ? 'পৃষ্ঠা' : 'Page'} {item.currentPage}/{item.totalPages} ({Math.round(item.progressPercent)}%)
                      </span>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/reader/${item.book.id}?mode=read`}
                          className="px-2.5 py-1 rounded-full bg-[#141413] text-white font-semibold hover:bg-[#174236]"
                        >
                          {lang === 'bn' ? `পড়ুন (পৃ. ${item.currentPage})` : `Read P.${item.currentPage}`}
                        </Link>
                        <Link
                          href={`/reader/${item.book.id}?mode=listen`}
                          className="px-2.5 py-1 rounded-full bg-[#E7F0EC] text-[#174236] font-semibold hover:bg-[#174236] hover:text-white transition-colors"
                        >
                          {lang === 'bn' ? `শুনুন (পৃ. ${item.currentPage})` : `Listen P.${item.currentPage}`}
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'favorites' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {favorites.length === 0 ? (
              <div className="col-span-full paper-card rounded-2xl p-10 text-center text-sm text-[#5C534A]">
                {lang === 'bn' ? 'পছন্দের তালিকায় কোনো বই নেই।' : 'No favorite books saved yet.'}
              </div>
            ) : (
              favorites.map((fav) => (
                <div key={fav.id} className="paper-card rounded-xl p-4 flex items-center gap-4">
                  <img src={fav.book.coverImage} alt={fav.book.titleBn} className="w-14 h-20 rounded-lg object-cover shrink-0" />
                  <div className="flex-1 min-w-0">
                    <Link href={`/book/${fav.book.slug}`} className="font-editorial font-bold text-sm line-clamp-2 hover:text-[#174236]">
                      {pickLang(lang, fav.book.title, fav.book.titleBn)}
                    </Link>
                    <div className="flex items-center gap-3 mt-2">
                      <Link href={`/reader/${fav.book.id}`} className="text-xs font-bold text-[#1B4D3E] hover:underline">
                        {lang === 'bn' ? 'পড়ুন' : 'Read'}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFavorite(fav.book.id)}
                        className="text-xs text-[#174236] hover:underline cursor-pointer"
                      >
                        {lang === 'bn' ? 'সরান' : 'Remove'}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'bookmarks' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="paper-card rounded-2xl p-5 space-y-3">
              <h3 className="font-editorial font-bold text-lg flex items-center gap-2">
                <Bookmark className="w-4 h-4 text-[#A67C2E]" />
                {lang === 'bn' ? 'আমার বুকমার্ক' : 'My Bookmarks'}
              </h3>
              {bookmarks.length === 0 ? (
                <p className="text-xs text-[#7D7267]">{lang === 'bn' ? 'কোনো বুকমার্ক নেই।' : 'No bookmarks yet.'}</p>
              ) : (
                bookmarks.map((bm) => (
                  <div key={bm.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E5DDD0] flex items-center justify-between gap-2">
                    <div>
                      <Link href={`/reader/${bm.book.id}`} className="font-semibold text-sm hover:text-[#174236]">
                        {pickLang(lang, bm.book.title, bm.book.titleBn)}
                      </Link>
                      <p className="text-xs text-[#7D7267]">
                        {bm.title} · {lang === 'bn' ? 'পৃষ্ঠা' : 'Page'} {bm.pageNumber}
                      </p>
                    </div>
                    <button type="button" onClick={() => removeBookmark(bm.id)} className="text-[#84796D] hover:text-red-600 cursor-pointer">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))
              )}
            </div>

            <div className="paper-card rounded-2xl p-5 space-y-3">
              <h3 className="font-editorial font-bold text-lg flex items-center gap-2">
                <StickyNote className="w-4 h-4 text-[#1B4D3E]" />
                {lang === 'bn' ? 'ব্যক্তিগত নোটস' : 'Reading Notes'}
              </h3>
              {data.notes.length === 0 ? (
                <p className="text-xs text-[#7D7267]">{lang === 'bn' ? 'কোনো নোট নেই।' : 'No notes yet.'}</p>
              ) : (
                data.notes.map((n) => (
                  <div key={n.id} className="p-3 rounded-lg bg-[#FAF7F2] border border-[#E5DDD0] space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <Link href={`/reader/${n.book.id}`} className="font-bold text-[#174236] hover:underline">
                        {pickLang(lang, n.book.title, n.book.titleBn)}
                      </Link>
                      <span className="text-[#7D7267]">{lang === 'bn' ? 'পৃষ্ঠা' : 'Page'} {n.pageNumber}</span>
                    </div>
                    <p className="text-sm text-[#3D352E]">{n.note}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {tab === 'payments' && (
          <div className="paper-card rounded-2xl overflow-hidden">
            <div className="p-5 border-b border-[#EFE8DC] flex items-center justify-between">
              <h3 className="font-editorial text-lg font-bold">
                {lang === 'bn' ? 'পেমেন্ট ও অর্ডার ইতিহাস' : 'Payment & Subscription History'}
              </h3>
              <Link href="/pricing" className="text-xs font-bold text-[#174236] hover:underline">
                {lang === 'bn' ? '+ নতুন প্ল্যান / রিনিউ' : '+ Renew / Upgrade'}
              </Link>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-[#FAF7F2] text-xs uppercase text-[#7D7267]">
                  <tr>
                    <th className="px-5 py-3">Order</th>
                    <th className="px-5 py-3">{lang === 'bn' ? 'মাধ্যম' : 'Method'}</th>
                    <th className="px-5 py-3">TrxID</th>
                    <th className="px-5 py-3">{lang === 'bn' ? 'পরিমাণ' : 'Amount'}</th>
                    <th className="px-5 py-3">{lang === 'bn' ? 'অবস্থা' : 'Status'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EFE8DC]">
                  {data.payments.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-5 py-8 text-center text-[#7D7267]">
                        {lang === 'bn' ? 'কোনো পেমেন্ট রেকর্ড নেই।' : 'No payment records found.'}
                      </td>
                    </tr>
                  ) : (
                    data.payments.map((p) => (
                      <tr key={p.id}>
                        <td className="px-5 py-3.5 font-mono text-xs">{p.orderNumber}</td>
                        <td className="px-5 py-3.5 text-xs">{p.method}</td>
                        <td className="px-5 py-3.5 font-mono text-xs">{p.transactionId || '—'}</td>
                        <td className="px-5 py-3.5 font-bold">{formatBDT(p.amount, lang)}</td>
                        <td className="px-5 py-3.5">
                          <span
                            className={`px-2.5 py-0.5 rounded text-xs font-bold ${
                              p.status === 'APPROVED' || p.status === 'COMPLETED'
                                ? 'bg-[#E9F3EF] text-[#1B4D3E]'
                                : p.status === 'PENDING'
                                  ? 'bg-[#FBF4E4] text-[#A67C2E]'
                                  : 'bg-red-50 text-red-700'
                            }`}
                          >
                            {p.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {tab === 'requests' && (
          <div className="space-y-3">
            <div className="flex justify-end">
              <Link href="/book-request" className="px-4 py-2 rounded-xl bg-[#174236] text-white text-xs font-bold">
                + {lang === 'bn' ? 'নতুন বই অনুরোধ করুন' : 'New Book Request'}
              </Link>
            </div>
            {data.bookRequests.length === 0 ? (
              <div className="paper-card rounded-2xl p-8 text-center text-sm text-[#7D7267]">
                {lang === 'bn' ? 'আপনি কোনো বই অনুরোধ করেননি।' : 'No book requests submitted yet.'}
              </div>
            ) : (
              data.bookRequests.map((req) => (
                <div key={req.id} className="paper-card rounded-xl p-4 flex items-center justify-between gap-4">
                  <div>
                    <p className="font-bold text-sm">{req.bookTitle}</p>
                    {req.authorName && <p className="text-xs text-[#7D7267]">{req.authorName}</p>}
                    {req.adminReply && <p className="text-xs text-[#1B4D3E] mt-1">Admin: {req.adminReply}</p>}
                  </div>
                  <span className="px-2.5 py-1 rounded bg-[#F2ECE1] text-xs font-bold">{req.status}</span>
                </div>
              ))
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            <form onSubmit={saveProfile} className="lg:col-span-7 paper-card rounded-2xl p-6 space-y-4">
              <h3 className="font-editorial text-xl font-bold">
                {lang === 'bn' ? 'প্রোফাইল ও পাসওয়ার্ড আপডেট' : 'Profile & Password Settings'}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1">{lang === 'bn' ? 'নাম' : 'Full Name'}</label>
                  <input
                    type="text"
                    value={profileForm.name}
                    onChange={(e) => setProfileForm({ ...profileForm, name: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{lang === 'bn' ? 'মোবাইল' : 'Phone'}</label>
                  <input
                    type="tel"
                    value={profileForm.phone}
                    onChange={(e) => setProfileForm({ ...profileForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">{lang === 'bn' ? 'পছন্দের ভাষা' : 'Preferred Language'}</label>
                <select
                  value={profileForm.preferredLanguage}
                  onChange={(e) => setProfileForm({ ...profileForm, preferredLanguage: e.target.value as 'bn' | 'en' })}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                >
                  <option value="bn">বাংলা (Bengali)</option>
                  <option value="en">English</option>
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EFE8DC]">
                <div>
                  <label className="block text-xs font-semibold mb-1">{lang === 'bn' ? 'বর্তমান পাসওয়ার্ড' : 'Current Password'}</label>
                  <input
                    type="password"
                    value={profileForm.currentPassword}
                    onChange={(e) => setProfileForm({ ...profileForm, currentPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">{lang === 'bn' ? 'নতুন পাসওয়ার্ড' : 'New Password'}</label>
                  <input
                    type="password"
                    value={profileForm.newPassword}
                    onChange={(e) => setProfileForm({ ...profileForm, newPassword: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                  />
                </div>
              </div>

              {profileMsg && <p className="text-xs font-semibold text-[#1B4D3E]">{profileMsg}</p>}
              <button
                type="submit"
                disabled={savingProfile}
                className="px-6 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-sm font-bold cursor-pointer"
              >
                {savingProfile ? '...' : lang === 'bn' ? 'সংরক্ষণ করুন' : 'Save Changes'}
              </button>
            </form>

            <div className="lg:col-span-5 paper-card rounded-2xl p-6 space-y-3">
              <h3 className="font-editorial text-xl font-bold flex items-center gap-2">
                <Bell className="w-4 h-4 text-[#174236]" />
                {lang === 'bn' ? 'নোটিফিকেশন' : 'Notifications'}
              </h3>
              {data.notifications.length === 0 ? (
                <p className="text-xs text-[#7D7267]">{lang === 'bn' ? 'কোনো নোটিফিকেশন নেই।' : 'No notifications.'}</p>
              ) : (
                data.notifications.map((n) => (
                  <div key={n.id} className="p-3.5 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] space-y-1">
                    <p className="font-bold text-xs text-[#1E1915]">{pickLang(lang, n.title, n.titleBn)}</p>
                    <p className="text-xs text-[#5C534A] leading-relaxed">{pickLang(lang, n.message, n.messageBn)}</p>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
