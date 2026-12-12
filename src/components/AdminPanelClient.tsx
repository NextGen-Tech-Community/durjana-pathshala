'use client';

import React, { useEffect, useState, useCallback } from 'react';
import Link from 'next/link';
import {
  LayoutDashboard,
  BookOpen,
  CreditCard,
  Crown,
  Headphones,
  Mic,
  Tags,
  Users,
  Settings,
  BookPlus,
  CheckCircle2,
  XCircle,
  Trash2,
  ExternalLink,
  Upload,
  LogOut,
  ArrowLeft,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { AdminBookForm } from './AdminBookForm';
import { uploadFileInChunks } from '@/lib/uploadClient';
import { useApp } from './AppProvider';

import { AdminPayoutsClaimsPanel } from './AdminPayoutsClaimsPanel';

type AdminTab =
  | 'overview'
  | 'books'
  | 'payments'
  | 'payouts'
  | 'plans'
  | 'audiobooks'
  | 'podcasts'
  | 'taxonomy'
  | 'users'
  | 'requests'
  | 'settings';

export function AdminPanelClient() {
  const { logout } = useApp();
  const [tab, setTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [analytics, setAnalytics] = useState<any>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [books, setBooks] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [categories, setCategories] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [authors, setAuthors] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [payments, setPayments] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [plans, setPlans] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [audiobooks, setAudiobooks] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [podcasts, setPodcasts] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [users, setUsers] = useState<any[]>([]);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const [requests, setRequests] = useState<any[]>([]);
  const [settings, setSettings] = useState<Record<string, string>>({});
  const [toast, setToast] = useState('');

  // Quick sub-forms
  const [newCat, setNewCat] = useState({ name: '', nameBn: '' });
  const [newAuthor, setNewAuthor] = useState({ name: '', nameBn: '' });
  const [newAb, setNewAb] = useState({
    title: '',
    titleBn: '',
    narrator: '',
    accessType: 'PREMIUM',
    categoryId: '',
    authorId: '',
    chapterTitle: 'Chapter 1',
    audioUrl: '/audio/audiobook-ch1.wav',
    audioFileId: '',
  });
  const [newPod, setNewPod] = useState({
    title: '',
    titleBn: '',
    speakerName: '',
    accessType: 'FREE',
    categoryId: '',
    episodeTitle: 'Episode 1',
    audioUrl: '/audio/podcast-ep1.wav',
    audioFileId: '',
  });
  const [uploadingAudio, setUploadingAudio] = useState(false);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [anR, bkR, catR, autR, payR, plR, abR, podR, usrR, reqR, setR] = await Promise.all([
        fetch('/api/v1/admin/analytics').then((r) => r.json()),
        fetch('/api/v1/books?all=1&limit=50').then((r) => r.json()),
        fetch('/api/v1/categories').then((r) => r.json()),
        fetch('/api/v1/authors').then((r) => r.json()),
        fetch('/api/v1/admin/payments').then((r) => r.json()),
        fetch('/api/v1/subscriptions/plans').then((r) => r.json()),
        fetch('/api/v1/audiobooks').then((r) => r.json()),
        fetch('/api/v1/podcasts').then((r) => r.json()),
        fetch('/api/v1/admin/users').then((r) => r.json()),
        fetch('/api/v1/book-requests').then((r) => r.json()),
        fetch('/api/v1/admin/settings').then((r) => r.json()),
      ]);

      setAnalytics(anR);
      setBooks(bkR.books || []);
      setCategories(catR.categories || []);
      setAuthors(autR.authors || []);
      setPayments(payR.payments || []);
      setPlans(plR.plans || []);
      setAudiobooks(abR.audiobooks || []);
      setPodcasts(podR.podcasts || []);
      setUsers(usrR.users || []);
      setRequests(reqR.requests || []);
      setSettings(setR.settings || {});

      if (catR.categories?.[0]?.id) {
        setNewAb((p) => ({ ...p, categoryId: p.categoryId || catR.categories[0].id }));
        setNewPod((p) => ({ ...p, categoryId: p.categoryId || catR.categories[0].id }));
      }
      if (autR.authors?.[0]?.id) {
        setNewAb((p) => ({ ...p, authorId: p.authorId || autR.authors[0].id }));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handlePaymentAction = async (paymentId: string, action: 'APPROVE' | 'REJECT') => {
    const res = await fetch('/api/v1/admin/payments', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentId, action }),
    });
    if (res.ok) {
      notify(action === 'APPROVE' ? 'Payment approved & subscription activated!' : 'Payment rejected.');
      loadAll();
    }
  };

  const toggleBookAccess = async (bookId: string, currentType: string) => {
    const nextType = currentType === 'FREE' ? 'PREMIUM' : 'FREE';
    const res = await fetch(`/api/v1/books/${bookId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bookType: nextType }),
    });
    if (res.ok) {
      notify(`Book switched to ${nextType}`);
      loadAll();
    }
  };

  const deleteBook = async (bookId: string) => {
    if (!confirm('Delete this book permanently?')) return;
    const res = await fetch(`/api/v1/books/${bookId}`, { method: 'DELETE' });
    if (res.ok) {
      notify('Book deleted.');
      loadAll();
    }
  };

  const savePlanPrice = async (plan: {
    id: string;
    name: string;
    nameBn: string;
    description: string;
    descriptionBn: string;
    price: number;
    durationDays: number;
    isPopular: boolean;
  }) => {
    const res = await fetch('/api/v1/subscriptions/plans', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(plan),
    });
    if (res.ok) {
      notify(`Plan "${plan.name}" updated to ৳${plan.price}`);
      loadAll();
    }
  };

  const handleAudioFileUpload = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'ab' | 'pod'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAudio(true);
    try {
      const res = await uploadFileInChunks(file, 'AUDIO');
      if (target === 'ab') {
        setNewAb((p) => ({ ...p, audioFileId: res.fileId, audioUrl: res.url }));
      } else {
        setNewPod((p) => ({ ...p, audioFileId: res.fileId, audioUrl: res.url }));
      }
      notify('Audio file uploaded!');
    } finally {
      setUploadingAudio(false);
    }
  };

  const createAudiobook = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/audiobooks', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newAb.title,
        titleBn: newAb.titleBn || newAb.title,
        narrator: newAb.narrator || 'Durjana Studio',
        accessType: newAb.accessType,
        categoryId: newAb.categoryId,
        authorId: newAb.authorId,
        chapters: [
          {
            title: newAb.chapterTitle || 'Chapter 1',
            titleBn: newAb.chapterTitle || 'অধ্যায় ১',
            audioFileId: newAb.audioFileId || undefined,
            audioUrl: newAb.audioUrl,
            durationSeconds: 30,
          },
        ],
      }),
    });
    if (res.ok) {
      notify('Audiobook created!');
      setNewAb((p) => ({ ...p, title: '', titleBn: '', narrator: '', audioFileId: '' }));
      loadAll();
    }
  };

  const createPodcast = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/podcasts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: newPod.title,
        titleBn: newPod.titleBn || newPod.title,
        speakerName: newPod.speakerName || 'Guest Speaker',
        accessType: newPod.accessType,
        categoryId: newPod.categoryId,
        episodes: [
          {
            title: newPod.episodeTitle || 'Episode 1',
            titleBn: newPod.episodeTitle || 'পর্ব ১',
            audioFileId: newPod.audioFileId || undefined,
            audioUrl: newPod.audioUrl,
            durationSeconds: 30,
          },
        ],
      }),
    });
    if (res.ok) {
      notify('Podcast series created!');
      setNewPod((p) => ({ ...p, title: '', titleBn: '', speakerName: '', audioFileId: '' }));
      loadAll();
    }
  };

  const createCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/categories', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newCat),
    });
    if (res.ok) {
      setNewCat({ name: '', nameBn: '' });
      notify('Category created!');
      loadAll();
    }
  };

  const createAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/authors', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(newAuthor),
    });
    if (res.ok) {
      setNewAuthor({ name: '', nameBn: '' });
      notify('Author created!');
      loadAll();
    }
  };

  const grantUserPass = async (userId: string) => {
    const res = await fetch('/api/v1/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, grantDays: 30 }),
    });
    if (res.ok) {
      notify('Granted 30-day Pro Subscription!');
      loadAll();
    }
  };

  const toggleUserStatus = async (userId: string, current: string) => {
    const res = await fetch('/api/v1/admin/users', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId, status: current === 'ACTIVE' ? 'BLOCKED' : 'ACTIVE' }),
    });
    if (res.ok) {
      notify('User status updated.');
      loadAll();
    }
  };

  const updateRequestStatus = async (id: string, status: string) => {
    const res = await fetch('/api/v1/book-requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id, status }),
    });
    if (res.ok) {
      notify(`Request marked ${status}`);
      loadAll();
    }
  };

  const saveSiteSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/v1/admin/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ settings }),
    });
    if (res.ok) notify('Settings saved successfully!');
  };

  const pendingPaymentsCount = payments.filter((p) => p.status === 'PENDING').length;

  const navItems: { id: AdminTab; label: string; icon: React.ComponentType<{ className?: string }>; badge?: number }[] = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'books', label: 'Books & PDF Upload', icon: BookOpen },
    { id: 'payments', label: 'Payments & TrxID', icon: CreditCard, badge: pendingPaymentsCount },
    { id: 'payouts', label: 'Payouts & Copyright', icon: ShieldCheck },
    { id: 'plans', label: 'Subscription Plans', icon: Crown },
    { id: 'audiobooks', label: 'Audiobooks', icon: Headphones },
    { id: 'podcasts', label: 'Podcasts', icon: Mic },
    { id: 'taxonomy', label: 'Categories & Authors', icon: Tags },
    { id: 'users', label: 'Users & Access', icon: Users },
    { id: 'requests', label: 'Book Requests', icon: BookPlus },
    { id: 'settings', label: 'Site & Payment Settings', icon: Settings },
  ];

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-[#F5F0E7]">
      {/* Admin Sidebar */}
      <aside className="lg:w-64 bg-[#1E1915] text-[#DFD7CC] flex flex-col shrink-0">
        <div className="p-5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[#174236] text-white flex items-center justify-center">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <p className="font-editorial font-bold text-white text-sm leading-tight">Durjana Admin</p>
              <p className="text-[11px] text-[#A89E92]">Library Control</p>
            </div>
          </div>
          <Link href="/" className="text-xs text-[#E5C17B] hover:underline flex items-center gap-1">
            <ArrowLeft className="w-3 h-3" /> Site
          </Link>
        </div>

        <nav className="p-3 flex lg:flex-col gap-1 overflow-x-auto flex-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setTab(item.id)}
                className={`flex items-center justify-between gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                  active
                    ? 'bg-[#174236] text-white'
                    : 'text-[#CFC6BA] hover:bg-white/8 hover:text-white'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  {item.label}
                </span>
                {item.badge ? (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#F5D487] text-[#1E1915] text-[10px] font-bold">
                    {item.badge}
                  </span>
                ) : null}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/10 hidden lg:block">
          <button
            type="button"
            onClick={logout}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-lg bg-white/8 hover:bg-white/15 text-xs font-semibold text-[#F5D487] cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </aside>

      {/* Main Content Workspace */}
      <div className="flex-1 p-5 sm:p-8 overflow-y-auto space-y-6">
        {toast && (
          <div className="fixed bottom-5 right-5 z-50 px-5 py-3 rounded-xl bg-[#1B4D3E] text-white text-sm font-semibold shadow-xl flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-[#F5D487]" />
            {toast}
          </div>
        )}

        {loading && !analytics ? (
          <div className="py-24 flex justify-center">
            <Loader2 className="w-8 h-8 animate-spin text-[#174236]" />
          </div>
        ) : (
          <>
            {/* 1. OVERVIEW */}
            {tab === 'overview' && analytics && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#1E1915]">
                      Admin Dashboard
                    </h1>
                    <p className="text-xs text-[#5C534A]">
                      Live overview of Durjana Pathshala PDF Library, Subscriptions & Revenue.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => setTab('books')}
                    className="px-4 py-2.5 rounded-xl bg-[#174236] text-white text-xs font-bold hover:bg-[#103128] cursor-pointer"
                  >
                    + Upload New PDF Book
                  </button>
                </div>

                {/* KPI Strip */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="paper-card rounded-xl p-5">
                    <p className="text-xs font-semibold text-[#5C534A]">Total PDF Books</p>
                    <p className="font-editorial text-3xl font-bold mt-1">{analytics.stats.totalBooks}</p>
                    <p className="text-[11px] text-[#7D7267] mt-1">
                      {analytics.stats.freeBooks} Free · {analytics.stats.premiumBooks} Premium
                    </p>
                  </div>
                  <div className="paper-card rounded-xl p-5">
                    <p className="text-xs font-semibold text-[#5C534A]">Registered Users</p>
                    <p className="font-editorial text-3xl font-bold mt-1">{analytics.stats.totalUsers}</p>
                    <p className="text-[11px] text-[#1B4D3E] font-semibold mt-1">
                      {analytics.stats.activeSubscriptions} Active Pro Passes
                    </p>
                  </div>
                  <div className="paper-card rounded-xl p-5">
                    <p className="text-xs font-semibold text-[#5C534A]">Pending TrxID Approvals</p>
                    <p className="font-editorial text-3xl font-bold mt-1 text-[#174236]">
                      {analytics.stats.pendingPayments}
                    </p>
                    <button
                      type="button"
                      onClick={() => setTab('payments')}
                      className="text-[11px] text-[#174236] font-bold underline mt-1 cursor-pointer"
                    >
                      Verify Payments →
                    </button>
                  </div>
                  <div className="paper-card rounded-xl p-5">
                    <p className="text-xs font-semibold text-[#5C534A]">Verified Revenue</p>
                    <p className="font-editorial text-3xl font-bold mt-1 text-[#1B4D3E]">
                      ৳{analytics.stats.totalRevenue}
                    </p>
                    <p className="text-[11px] text-[#7D7267] mt-1">
                      {analytics.stats.totalAudiobooks} Audiobooks · {analytics.stats.totalPodcasts} Podcasts
                    </p>
                  </div>
                </div>

                {/* Chart + Top Books */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                  <div className="lg:col-span-7 paper-card rounded-2xl p-6 space-y-4">
                    <h2 className="font-editorial text-lg font-bold">Monthly Reads & Revenue Trend</h2>
                    <div className="h-64 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={analytics.monthlyChart}>
                          <CartesianGrid strokeDasharray="3 3" stroke="#E5DDD0" />
                          <XAxis dataKey="month" stroke="#7D7267" fontSize={12} />
                          <YAxis stroke="#7D7267" fontSize={12} />
                          <Tooltip />
                          <Bar dataKey="reads" name="Book Views" fill="#1B4D3E" radius={[6, 6, 0, 0]} />
                          <Bar dataKey="revenue" name="Revenue (৳)" fill="#174236" radius={[6, 6, 0, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>

                  <div className="lg:col-span-5 paper-card rounded-2xl p-6 space-y-4">
                    <h2 className="font-editorial text-lg font-bold">Most Popular Books</h2>
                    <div className="space-y-3">
                      {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                      {analytics.topBooks.map((b: any) => (
                        <div key={b.id} className="flex items-center justify-between text-xs border-b border-[#EFE8DC] pb-2.5">
                          <div className="min-w-0 pr-3">
                            <p className="font-bold text-[#1E1915] truncate">{b.titleBn}</p>
                            <p className="text-[#7D7267]">{b.bookType}</p>
                          </div>
                          <span className="font-mono font-bold text-[#1B4D3E] shrink-0">
                            {b.viewsCount} views
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* 2. BOOKS & PDF UPLOAD */}
            {tab === 'books' && (
              <div className="space-y-8">
                <AdminBookForm categories={categories} authors={authors} onCreated={loadAll} />

                <div className="paper-card rounded-2xl overflow-hidden">
                  <div className="p-5 border-b border-[#EFE8DC] flex items-center justify-between">
                    <h2 className="font-editorial text-xl font-bold">All Uploaded Books ({books.length})</h2>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-[#FAF7F2] text-xs uppercase text-[#7D7267]">
                        <tr>
                          <th className="px-4 py-3">Book</th>
                          <th className="px-4 py-3">Category</th>
                          <th className="px-4 py-3">Access</th>
                          <th className="px-4 py-3">Pages</th>
                          <th className="px-4 py-3">Stats</th>
                          <th className="px-4 py-3 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#EFE8DC]">
                        {books.map((b) => (
                          <tr key={b.id} className="hover:bg-[#FAF7F2]">
                            <td className="px-4 py-3">
                              <div className="flex items-center gap-3">
                                <img src={b.coverImage} alt={b.title} className="w-10 h-14 rounded object-cover border border-[#E5DDD0]" />
                                <div>
                                  <p className="font-bold text-[#1E1915] text-sm">{b.titleBn}</p>
                                  <p className="text-xs text-[#7D7267]">{b.title} · {b.author?.nameBn}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-4 py-3 text-xs">{b.category?.nameBn}</td>
                            <td className="px-4 py-3">
                              <button
                                type="button"
                                onClick={() => toggleBookAccess(b.id, b.bookType)}
                                className={`px-2.5 py-1 rounded text-xs font-bold cursor-pointer ${
                                  b.bookType === 'FREE'
                                    ? 'bg-[#E9F3EF] text-[#1B4D3E]'
                                    : 'bg-[#FBF4E4] text-[#A67C2E]'
                                }`}
                                title="Click to toggle FREE / PREMIUM"
                              >
                                {b.bookType}
                              </button>
                            </td>
                            <td className="px-4 py-3 text-xs font-mono">{b.pageCount}</td>
                            <td className="px-4 py-3 text-xs text-[#5C534A]">
                              {b.viewsCount} views · {b.downloadsCount} dl
                            </td>
                            <td className="px-4 py-3 text-right space-x-2">
                              <Link
                                href={`/reader/${b.id}`}
                                target="_blank"
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#DDD3C4] text-xs font-semibold hover:bg-white"
                              >
                                <ExternalLink className="w-3 h-3" /> Read
                              </Link>
                              <button
                                type="button"
                                onClick={() => deleteBook(b.id)}
                                className="inline-flex items-center p-1.5 rounded text-red-700 hover:bg-red-50 cursor-pointer"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* 3. PAYMENTS & TRXID APPROVAL */}
            {tab === 'payments' && (
              <div className="paper-card rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-[#EFE8DC]">
                  <h1 className="font-editorial text-2xl font-bold">Payments & Manual bKash/Nagad Verification</h1>
                  <p className="text-xs text-[#5C534A] mt-1">
                    Approving a payment automatically activates the reader&apos;s subscription and sends a confirmation notification.
                  </p>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FAF7F2] text-xs uppercase text-[#7D7267]">
                      <tr>
                        <th className="px-4 py-3">Order & User</th>
                        <th className="px-4 py-3">Method & Sender</th>
                        <th className="px-4 py-3">TrxID</th>
                        <th className="px-4 py-3">Amount</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Verify</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE8DC]">
                      {payments.map((p) => (
                        <tr key={p.id}>
                          <td className="px-4 py-3">
                            <p className="font-mono text-xs font-bold">{p.orderNumber}</p>
                            <p className="text-xs text-[#5C534A]">{p.user?.name} ({p.user?.email})</p>
                          </td>
                          <td className="px-4 py-3 text-xs">
                            <p className="font-semibold">{p.method}</p>
                            <p className="text-[#7D7267]">{p.senderNumber || '—'}</p>
                          </td>
                          <td className="px-4 py-3 font-mono text-xs font-bold text-[#174236]">
                            {p.transactionId || '—'}
                          </td>
                          <td className="px-4 py-3 font-bold">৳{p.amount}</td>
                          <td className="px-4 py-3">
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
                          <td className="px-4 py-3 text-right space-x-2">
                            {p.status === 'PENDING' && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handlePaymentAction(p.id, 'APPROVE')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#1B4D3E] text-white text-xs font-bold hover:bg-[#143B2F] cursor-pointer"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Approve
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handlePaymentAction(p.id, 'REJECT')}
                                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-bold hover:bg-red-700 cursor-pointer"
                                >
                                  <XCircle className="w-3.5 h-3.5" /> Reject
                                </button>
                              </>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 4. SUBSCRIPTION PLANS (EDIT ৳20 MONTHLY PRICE ANYTIME) */}
            {tab === 'plans' && (
              <div className="space-y-6">
                <h1 className="font-editorial text-2xl font-bold">Subscription Plans Pricing</h1>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                  {plans.map((plan, idx) => (
                    <div key={plan.id} className="paper-card rounded-2xl p-5 space-y-3">
                      <h3 className="font-editorial text-lg font-bold">{plan.nameBn}</h3>
                      <p className="text-xs text-[#7D7267]">{plan.name}</p>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Price (BDT ৳)</label>
                          <input
                            type="number"
                            value={plan.price}
                            onChange={(e) => {
                              const copy = [...plans];
                              copy[idx] = { ...plan, price: Number(e.target.value) };
                              setPlans(copy);
                            }}
                            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm font-bold"
                          />
                        </div>
                        <div>
                          <label className="block text-[11px] font-semibold mb-1">Duration (Days)</label>
                          <input
                            type="number"
                            value={plan.durationDays}
                            onChange={(e) => {
                              const copy = [...plans];
                              copy[idx] = { ...plan, durationDays: Number(e.target.value) };
                              setPlans(copy);
                            }}
                            className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                          />
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => savePlanPrice(plan)}
                        className="w-full py-2 rounded-xl bg-[#1B4D3E] text-white text-xs font-bold hover:bg-[#143B2F] cursor-pointer"
                      >
                        Save Plan Changes
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 5. AUDIOBOOKS */}
            {tab === 'audiobooks' && (
              <div className="space-y-6">
                <form onSubmit={createAudiobook} className="paper-card rounded-2xl p-6 space-y-4">
                  <h2 className="font-editorial text-xl font-bold">Add New Audiobook</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="English Title *"
                      value={newAb.title}
                      onChange={(e) => setNewAb({ ...newAb, title: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    />
                    <input
                      type="text"
                      placeholder="বাংলা শিরোনাম"
                      value={newAb.titleBn}
                      onChange={(e) => setNewAb({ ...newAb, titleBn: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Narrator Name"
                      value={newAb.narrator}
                      onChange={(e) => setNewAb({ ...newAb, narrator: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                    <select
                      value={newAb.categoryId}
                      onChange={(e) => setNewAb({ ...newAb, categoryId: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    >
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.nameBn}</option>)}
                    </select>
                    <select
                      value={newAb.authorId}
                      onChange={(e) => setNewAb({ ...newAb, authorId: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    >
                      {authors.map((a) => <option key={a.id} value={a.id}>{a.nameBn}</option>)}
                    </select>
                    <select
                      value={newAb.accessType}
                      onChange={(e) => setNewAb({ ...newAb, accessType: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    >
                      <option value="PREMIUM">Premium (৳20/mo Pass)</option>
                      <option value="FREE">Free</option>
                    </select>
                    <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#DDD3C4] text-xs font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingAudio ? 'Uploading...' : newAb.audioFileId ? 'Audio Ready ✓' : 'Upload MP3/WAV'}
                      <input type="file" accept="audio/*" onChange={(e) => handleAudioFileUpload(e, 'ab')} className="hidden" />
                    </label>
                  </div>
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#1B4D3E] text-white text-xs font-bold cursor-pointer">
                    Publish Audiobook
                  </button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {audiobooks.map((ab) => (
                    <div key={ab.id} className="paper-card rounded-xl p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm">{ab.titleBn}</p>
                        <p className="text-xs text-[#7D7267]">{ab.accessType} · {ab.chapters?.length || 0} chapters</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch('/api/v1/audiobooks', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: ab.id }) });
                          loadAll();
                        }}
                        className="p-2 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 6. PODCASTS */}
            {tab === 'podcasts' && (
              <div className="space-y-6">
                <form onSubmit={createPodcast} className="paper-card rounded-2xl p-6 space-y-4">
                  <h2 className="font-editorial text-xl font-bold">Add New Podcast Series</h2>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <input
                      type="text"
                      required
                      placeholder="English Title *"
                      value={newPod.title}
                      onChange={(e) => setNewPod({ ...newPod, title: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    />
                    <input
                      type="text"
                      placeholder="বাংলা শিরোনাম"
                      value={newPod.titleBn}
                      onChange={(e) => setNewPod({ ...newPod, titleBn: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    />
                    <input
                      type="text"
                      placeholder="Speaker Name *"
                      required
                      value={newPod.speakerName}
                      onChange={(e) => setNewPod({ ...newPod, speakerName: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <select
                      value={newPod.categoryId}
                      onChange={(e) => setNewPod({ ...newPod, categoryId: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    >
                      {categories.map((c) => <option key={c.id} value={c.id}>{c.nameBn}</option>)}
                    </select>
                    <select
                      value={newPod.accessType}
                      onChange={(e) => setNewPod({ ...newPod, accessType: e.target.value })}
                      className="px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                    >
                      <option value="FREE">Free</option>
                      <option value="PREMIUM">Premium (৳20/mo Pass)</option>
                    </select>
                    <label className="inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-[#DDD3C4] text-xs font-semibold cursor-pointer">
                      <Upload className="w-3.5 h-3.5" />
                      {uploadingAudio ? 'Uploading...' : newPod.audioFileId ? 'Episode Audio Ready ✓' : 'Upload Episode MP3/WAV'}
                      <input type="file" accept="audio/*" onChange={(e) => handleAudioFileUpload(e, 'pod')} className="hidden" />
                    </label>
                  </div>
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-[#174236] text-white text-xs font-bold cursor-pointer">
                    Publish Podcast
                  </button>
                </form>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {podcasts.map((pod) => (
                    <div key={pod.id} className="paper-card rounded-xl p-4 flex items-center justify-between gap-3">
                      <div>
                        <p className="font-bold text-sm">{pod.titleBn}</p>
                        <p className="text-xs text-[#7D7267]">{pod.speaker?.nameBn} · {pod.episodes?.length || 0} episodes</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          await fetch('/api/v1/podcasts', { method: 'DELETE', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: pod.id }) });
                          loadAll();
                        }}
                        className="p-2 text-red-700 hover:bg-red-50 rounded cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 7. CATEGORIES & AUTHORS */}
            {tab === 'taxonomy' && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="paper-card rounded-2xl p-6 space-y-4">
                  <h2 className="font-editorial text-xl font-bold">Categories ({categories.length})</h2>
                  <form onSubmit={createCategory} className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder="English Name"
                      value={newCat.name}
                      onChange={(e) => setNewCat({ ...newCat, name: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="বাংলা নাম"
                      value={newCat.nameBn}
                      onChange={(e) => setNewCat({ ...newCat, nameBn: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-xs"
                    />
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#174236] text-white text-xs font-bold cursor-pointer">
                      Add
                    </button>
                  </form>
                  <div className="divide-y divide-[#EFE8DC]">
                    {categories.map((c) => (
                      <div key={c.id} className="py-2.5 flex items-center justify-between text-xs">
                        <span><strong>{c.nameBn}</strong> ({c.name})</span>
                        <span className="text-[#7D7267]">{c._count?.books || 0} books</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="paper-card rounded-2xl p-6 space-y-4">
                  <h2 className="font-editorial text-xl font-bold">Authors ({authors.length})</h2>
                  <form onSubmit={createAuthor} className="flex gap-2">
                    <input
                      type="text"
                      required
                      placeholder="Author Name (EN)"
                      value={newAuthor.name}
                      onChange={(e) => setNewAuthor({ ...newAuthor, name: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-xs"
                    />
                    <input
                      type="text"
                      required
                      placeholder="লেখকের নাম (বাংলা)"
                      value={newAuthor.nameBn}
                      onChange={(e) => setNewAuthor({ ...newAuthor, nameBn: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-xs"
                    />
                    <button type="submit" className="px-4 py-2 rounded-lg bg-[#1B4D3E] text-white text-xs font-bold cursor-pointer">
                      Add
                    </button>
                  </form>
                  <div className="divide-y divide-[#EFE8DC]">
                    {authors.map((a) => (
                      <div key={a.id} className="py-2.5 flex items-center justify-between text-xs">
                        <span><strong>{a.nameBn}</strong> ({a.name})</span>
                        <span className="text-[#7D7267]">{a._count?.books || 0} books</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* 8. USERS & ACCESS */}
            {tab === 'users' && (
              <div className="paper-card rounded-2xl overflow-hidden">
                <div className="p-6 border-b border-[#EFE8DC]">
                  <h1 className="font-editorial text-2xl font-bold">Users & Subscription Access ({users.length})</h1>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead className="bg-[#FAF7F2] text-xs uppercase text-[#7D7267]">
                      <tr>
                        <th className="px-4 py-3">User</th>
                        <th className="px-4 py-3">Role</th>
                        <th className="px-4 py-3">Subscription</th>
                        <th className="px-4 py-3">Status</th>
                        <th className="px-4 py-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EFE8DC]">
                      {users.map((u) => (
                        <tr key={u.id}>
                          <td className="px-4 py-3">
                            <p className="font-bold text-sm">{u.name}</p>
                            <p className="text-xs text-[#7D7267]">{u.email} {u.phone ? `· ${u.phone}` : ''}</p>
                          </td>
                          <td className="px-4 py-3 text-xs font-semibold">{u.role}</td>
                          <td className="px-4 py-3 text-xs">
                            {u.subscriptions?.[0] ? (
                              <span className="px-2 py-0.5 rounded bg-[#E9F3EF] text-[#1B4D3E] font-bold">
                                Active until {new Date(u.subscriptions[0].endDate).toLocaleDateString()}
                              </span>
                            ) : (
                              <span className="text-[#7D7267]">Free User</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-xs font-bold">{u.status}</td>
                          <td className="px-4 py-3 text-right space-x-2">
                            <button
                              type="button"
                              onClick={() => grantUserPass(u.id)}
                              className="px-2.5 py-1 rounded bg-[#1B4D3E] text-white text-xs font-semibold cursor-pointer"
                            >
                              +30d Pro
                            </button>
                            <button
                              type="button"
                              onClick={() => toggleUserStatus(u.id, u.status)}
                              className="px-2.5 py-1 rounded border border-[#DDD3C4] text-xs font-semibold cursor-pointer"
                            >
                              {u.status === 'ACTIVE' ? 'Block' : 'Unblock'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* 9. BOOK REQUESTS */}
            {tab === 'requests' && (
              <div className="paper-card rounded-2xl p-6 space-y-4">
                <h1 className="font-editorial text-2xl font-bold">Reader Book Requests ({requests.length})</h1>
                <div className="space-y-3">
                  {requests.map((r) => (
                    <div key={r.id} className="p-4 rounded-xl bg-[#FAF7F2] border border-[#E5DDD0] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div>
                        <p className="font-bold text-sm">{r.bookTitle} {r.authorName ? `— ${r.authorName}` : ''}</p>
                        <p className="text-xs text-[#7D7267]">Requested by {r.requesterName} ({r.requesterEmail})</p>
                        {r.notes && <p className="text-xs text-[#3D352E] mt-1">{r.notes}</p>}
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="px-2.5 py-1 rounded bg-white border text-xs font-bold">{r.status}</span>
                        <button
                          type="button"
                          onClick={() => updateRequestStatus(r.id, 'FULFILLED')}
                          className="px-3 py-1 rounded bg-[#1B4D3E] text-white text-xs font-semibold cursor-pointer"
                        >
                          Fulfilled
                        </button>
                        <button
                          type="button"
                          onClick={() => updateRequestStatus(r.id, 'REJECTED')}
                          className="px-3 py-1 rounded bg-red-600 text-white text-xs font-semibold cursor-pointer"
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 10. SITE & PAYMENT SETTINGS */}
            {tab === 'payouts' && <AdminPayoutsClaimsPanel onNotify={notify} />}

            {tab === 'settings' && (
              <form onSubmit={saveSiteSettings} className="paper-card rounded-2xl p-6 max-w-3xl space-y-5">
                <h1 className="font-editorial text-2xl font-bold">Site, Payment &amp; Google AdSense Settings</h1>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold mb-1">bKash Number (for Manual ৳20 Payment)</label>
                    <input
                      type="text"
                      value={settings.bkash_number || ''}
                      onChange={(e) => setSettings({ ...settings, bkash_number: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold mb-1">Nagad Number (for Manual ৳20 Payment)</label>
                    <input
                      type="text"
                      value={settings.nagad_number || ''}
                      onChange={(e) => setSettings({ ...settings, nagad_number: e.target.value })}
                      className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm font-mono"
                    />
                  </div>
                </div>

                {/* Google AdSense Footer-Only Control Center */}
                <div className="p-4 rounded-xl bg-[#F4F2EC] border border-[#E2DFD6] space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-[#141413]">Google AdSense Control (Footer Only · Free Users)</h3>
                      <p className="text-[11px] text-[#6B6860]">Paste your AdSense Publisher ID &amp; Slot ID — active ৳20/mo Pro users remain 100% Ad-Free.</p>
                    </div>
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${settings.adsense_enabled !== 'false' ? 'bg-[#174236] text-white' : 'bg-[#D6D2C7] text-[#52504A]'}`}>
                      {settings.adsense_enabled !== 'false' ? 'ADS ACTIVE' : 'ADS PAUSED'}
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-xs font-semibold mb-1">Google AdSense Publisher ID / Key (ca-pub-...)</label>
                      <input
                        type="text"
                        placeholder="ca-pub-xxxxxxxxxxxxxxxx"
                        value={settings.adsense_client_id || ''}
                        onChange={(e) => setSettings({ ...settings, adsense_client_id: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#DDD3C4] text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold mb-1">Footer Ad Slot ID</label>
                      <input
                        type="text"
                        placeholder="1234567890"
                        value={settings.adsense_footer_slot || ''}
                        onChange={(e) => setSettings({ ...settings, adsense_footer_slot: e.target.value })}
                        className="w-full px-3 py-2 rounded-lg bg-white border border-[#DDD3C4] text-sm font-mono"
                      />
                    </div>
                  </div>
                  <div className="flex flex-wrap gap-5 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.adsense_enabled !== 'false'}
                        onChange={(e) => setSettings({ ...settings, adsense_enabled: e.target.checked ? 'true' : 'false' })}
                        className="accent-[#174236]"
                      />
                      Enable Footer Google Ads for Free Users
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={settings.adsense_reader_footer !== 'false'}
                        onChange={(e) => setSettings({ ...settings, adsense_reader_footer: e.target.checked ? 'true' : 'false' })}
                        className="accent-[#174236]"
                      />
                      Show Slim Footer Ad Below E-Ink Reader (Never interrupts reading)
                    </label>
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold mb-1">Top Announcement Bar (বাংলা)</label>
                  <input
                    type="text"
                    value={settings.announcement_bn || ''}
                    onChange={(e) => setSettings({ ...settings, announcement_bn: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1">Top Announcement Bar (English)</label>
                  <input
                    type="text"
                    value={settings.announcement_en || ''}
                    onChange={(e) => setSettings({ ...settings, announcement_en: e.target.value })}
                    className="w-full px-3 py-2 rounded-lg bg-[#FAF7F2] border border-[#DDD3C4] text-sm"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[#EFE8DC]">
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.allow_guest_free_read !== 'false'}
                      onChange={(e) =>
                        setSettings({ ...settings, allow_guest_free_read: e.target.checked ? 'true' : 'false' })
                      }
                      className="accent-[#174236]"
                    />
                    Allow reading FREE PDF books without login
                  </label>
                  <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                    <input
                      type="checkbox"
                      checked={settings.enable_demo_instant_pay !== 'false'}
                      onChange={(e) =>
                        setSettings({ ...settings, enable_demo_instant_pay: e.target.checked ? 'true' : 'false' })
                      }
                      className="accent-[#174236]"
                    />
                    Enable Demo Instant Subscription Activation (Test Mode)
                  </label>
                </div>

                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-[#174236] text-white text-sm font-bold hover:bg-[#103128] cursor-pointer"
                >
                  Save All Settings
                </button>
              </form>
            )}
          </>
        )}
      </div>
    </div>
  );
}
