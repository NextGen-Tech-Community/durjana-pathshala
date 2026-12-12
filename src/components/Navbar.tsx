'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Search,
  User,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Globe,
  Crown,
  Upload,
} from 'lucide-react';
import { useApp } from './AppProvider';

export function Navbar() {
  const { lang, toggleLang, t, user, logout, settings } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  if (pathname?.startsWith('/reader/') || pathname?.startsWith('/admin')) {
    return null;
  }

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/books?q=${encodeURIComponent(searchQuery.trim())}`);
      setMobileOpen(false);
    }
  };

  const announcement =
    lang === 'bn'
      ? settings.announcement_bn || 'মাসিক মাত্র ৳২০ সাবস্ক্রিপশনে সব প্রিমিয়াম PDF বই, অডিওবুক ও পডকাস্ট আনলক করুন!'
      : settings.announcement_en || 'Unlock all Premium PDF Books, Audiobooks & Podcasts for just ৳20/month!';

  const navLinks = [
    { href: '/', label: t.nav.home },
    { href: '/books', label: t.nav.books },
    { href: '/upload', label: lang === 'bn' ? 'PDF আপলোড' : 'Upload PDF', upload: true },
    { href: '/audiobooks', label: t.nav.audiobooks },
    { href: '/podcasts', label: t.nav.podcasts },
    { href: '/pricing', label: t.nav.pricing, highlight: true },
  ];

  return (
    <header className="sticky top-0 z-40 bg-[#F8F7F4]/88 backdrop-blur-xl border-b border-[#E6E3DB]">
      {/* Refined Minimal Ink Ribbon */}
      <div className="bg-[#141413] text-[#E6E3DB] px-4 py-1.5 text-center text-[11px] sm:text-xs font-medium tracking-wide">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 flex-wrap">
          <span className="text-[#D8B46A]">✦</span>
          <span>{announcement}</span>
          <Link
            href="/pricing"
            className="text-white underline decoration-[#D8B46A]/80 underline-offset-4 hover:text-[#F0D69A] font-semibold ml-1"
          >
            {lang === 'bn' ? 'প্ল্যান দেখুন →' : 'View Pass →'}
          </Link>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Brand Wordmark */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-8 h-8 rounded-lg bg-[#141413] text-[#F8F7F4] flex items-center justify-center group-hover:bg-[#174236] transition-colors">
            <BookOpen className="w-4 h-4" />
          </div>
          <div className="leading-none">
            <span className="block font-editorial text-lg font-bold text-[#141413] tracking-tight">
              {lang === 'bn' ? settings.site_name_bn || t.brand : settings.site_name || t.brand}
            </span>
            <span className="block text-[10px] text-[#7A7770] tracking-widest uppercase mt-0.5">
              {lang === 'bn' ? 'ই-ইঙ্ক ডিজিটাল পাঠাগার' : 'E-Ink Digital Library'}
            </span>
          </div>
        </Link>

        {/* Clean Minimal Desktop Links */}
        <nav className="hidden lg:flex items-center gap-1 shrink-0">
          {navLinks.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-3 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                  active
                    ? 'bg-[#141413] text-white'
                    : item.upload
                      ? 'bg-[#E7F0EC] text-[#174236] hover:bg-[#174236] hover:text-white font-semibold'
                      : item.highlight
                        ? 'text-[#174236] hover:bg-[#E7F0EC] font-semibold'
                        : 'text-[#52504A] hover:text-[#141413] hover:bg-[#ECEAE2]'
                }`}
              >
                {item.upload && <Upload className="w-3.5 h-3.5 shrink-0" />}
                {item.highlight && <Crown className="w-3.5 h-3.5 text-[#B08943] shrink-0" />}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Right Controls */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <form onSubmit={handleSearch} className="relative hidden xl:block">
            <Search className="w-3.5 h-3.5 text-[#8C8982] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="w-44 2xl:w-52 pl-8 pr-3 py-1.5 text-xs rounded-full bg-white border border-[#E2DFD6] text-[#141413] placeholder:text-[#99968E] focus:outline-none focus:border-[#141413] transition-colors"
            />
          </form>

          <button
            type="button"
            onClick={toggleLang}
            title="Switch Language"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-full border border-[#E2DFD6] bg-white text-xs font-semibold text-[#141413] hover:bg-[#ECEAE2] transition-colors cursor-pointer shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-[#174236]" />
            <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
          </button>

          {user ? (
            <div className="flex items-center gap-1.5 shrink-0">
              {user.isAdmin && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1 px-3 py-1.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2C2C2A] transition-colors whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#D8B46A]" />
                  {lang === 'bn' ? 'অ্যাডমিন' : 'Admin'}
                </Link>
              )}
              <Link
                href="/dashboard"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#E2DFD6] text-[#141413] text-xs font-semibold hover:bg-[#ECEAE2] transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-[#174236]" />
                <span className="max-w-[74px] truncate">{user.name.split(' ')[0]}</span>
                {user.hasActiveSubscription && (
                  <span className="px-1.5 py-0.5 rounded-full bg-[#174236] text-white text-[9px] font-bold">PRO</span>
                )}
              </Link>
              <button
                type="button"
                onClick={logout}
                title={t.nav.logout}
                className="p-1.5 rounded-full border border-[#E2DFD6] bg-white text-[#5E5C56] hover:text-[#141413] hover:bg-[#ECEAE2] transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <Link
                href="/login"
                className="px-3.5 py-1.5 rounded-full text-xs font-semibold text-[#141413] hover:bg-[#ECEAE2] transition-colors whitespace-nowrap"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="px-4 py-1.5 rounded-full text-xs font-semibold bg-[#141413] text-white hover:bg-[#174236] transition-colors whitespace-nowrap"
              >
                {t.nav.register}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile Toggle */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            className="px-2.5 py-1 rounded-full border border-[#E2DFD6] bg-white text-xs font-semibold"
          >
            {lang === 'bn' ? 'EN' : 'বাংলা'}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-full text-[#141413] hover:bg-[#ECEAE2]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E6E3DB] bg-[#F8F7F4] px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-[#8C8982] absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="w-full pl-10 pr-3 py-2 text-sm rounded-full bg-white border border-[#E2DFD6]"
            />
          </form>
          <div className="grid grid-cols-2 gap-1.5">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3.5 py-2.5 rounded-xl text-sm font-medium bg-white border border-[#E6E3DB] text-[#141413]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="pt-2 border-t border-[#E6E3DB] flex flex-wrap gap-2">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2.5 rounded-full bg-[#174236] text-white text-sm font-semibold"
                >
                  {t.nav.dashboard}
                </Link>
                {user.isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-3 py-2.5 rounded-full bg-[#141413] text-white text-sm font-semibold"
                  >
                    {t.nav.admin}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="px-4 py-2.5 rounded-full border border-[#E2DFD6] bg-white text-sm text-[#141413] font-medium"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2.5 rounded-full border border-[#E2DFD6] bg-white text-sm font-semibold"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2.5 rounded-full bg-[#141413] text-white text-sm font-semibold"
                >
                  {t.nav.register}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
