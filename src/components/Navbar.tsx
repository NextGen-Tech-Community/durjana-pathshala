'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  BookOpen,
  Headphones,
  Mic,
  Search,
  Sparkles,
  User,
  ShieldCheck,
  LogOut,
  Menu,
  X,
  Globe,
  Crown,
} from 'lucide-react';
import { useApp } from './AppProvider';

export function Navbar() {
  const { lang, toggleLang, t, user, logout, settings } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [searchQuery, setSearchQuery] = useState('');
  const [mobileOpen, setMobileOpen] = useState(false);

  // Hide navbar on immersive reader and admin panel (admin has its own sidebar layout)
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
    { href: '/audiobooks', label: t.nav.audiobooks, icon: Headphones },
    { href: '/podcasts', label: t.nav.podcasts, icon: Mic },
    { href: '/pricing', label: t.nav.pricing, highlight: true },
    { href: '/book-request', label: t.nav.requestBook },
  ];

  return (
    <header className="sticky top-0 z-40 border-b border-[#E5DDD0] bg-[#FAF7F2]/95 backdrop-blur-md">
      {/* Top Announcement Bar */}
      <div className="bg-[#1B4D3E] text-[#FAF7F2] px-4 py-1.5 text-center text-xs sm:text-sm font-medium">
        <div className="max-w-7xl mx-auto flex items-center justify-center gap-2 flex-wrap">
          <Sparkles className="w-3.5 h-3.5 text-[#E5C17B] shrink-0" />
          <span>{announcement}</span>
          <Link
            href="/pricing"
            className="underline decoration-[#E5C17B] underline-offset-4 font-semibold text-[#F6E3BC] hover:text-white ml-1"
          >
            {lang === 'bn' ? 'প্ল্যান দেখুন →' : 'View Plans →'}
          </Link>
        </div>
      </div>

      {/* Main Navigation */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* Logo */}
        <Link href="/" className="flex items-center gap-2.5 shrink-0 group">
          <div className="w-9 h-9 rounded-lg bg-[#9E3A24] text-[#FAF7F2] flex items-center justify-center shadow-sm group-hover:bg-[#7F2D1B] transition-colors">
            <BookOpen className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <span className="block font-editorial text-lg font-bold text-[#1E1915]">
              {lang === 'bn' ? settings.site_name_bn || t.brand : settings.site_name || t.brand}
            </span>
            <span className="block text-[11px] text-[#5C534A] tracking-wide">
              {t.brandSub}
            </span>
          </div>
        </Link>

        {/* Desktop Links */}
        <nav className="hidden lg:flex items-center gap-0.5 shrink-0">
          {navLinks.map((item) => {
            const active =
              item.href === '/'
                ? pathname === '/'
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`px-2.5 py-2 rounded-lg text-[13px] font-medium whitespace-nowrap transition-colors flex items-center gap-1 ${
                  active
                    ? 'bg-[#EFE7DA] text-[#9E3A24]'
                    : item.highlight
                      ? 'text-[#1B4D3E] hover:bg-[#E9F3EF] font-semibold'
                      : 'text-[#3D352E] hover:bg-[#F2ECE1]'
                }`}
              >
                {item.highlight && <Crown className="w-3.5 h-3.5 text-[#A67C2E] shrink-0" />}
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Search + Actions */}
        <div className="hidden md:flex items-center gap-2 shrink-0">
          <form onSubmit={handleSearch} className="relative hidden xl:block">
            <Search className="w-3.5 h-3.5 text-[#84796D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="w-44 2xl:w-56 pl-8 pr-3 py-1.5 text-xs rounded-full bg-white border border-[#DDD3C4] text-[#1E1915] placeholder:text-[#92867A] focus:outline-none focus:border-[#9E3A24] transition-colors"
            />
          </form>

          {/* Language Toggle */}
          <button
            type="button"
            onClick={toggleLang}
            title="Switch Language"
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[#DDD3C4] bg-white text-xs font-semibold text-[#1E1915] hover:bg-[#F2ECE1] transition-colors cursor-pointer shrink-0"
          >
            <Globe className="w-3.5 h-3.5 text-[#9E3A24]" />
            <span>{lang === 'bn' ? 'EN' : 'বাংলা'}</span>
          </button>

          {user ? (
            <div className="flex items-center gap-1.5 shrink-0">
              {user.isAdmin && (
                <Link
                  href="/admin"
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#1E1915] text-[#FAF7F2] text-xs font-semibold hover:bg-[#332B25] transition-colors whitespace-nowrap"
                >
                  <ShieldCheck className="w-3.5 h-3.5 text-[#E5C17B]" />
                  {lang === 'bn' ? 'অ্যাডমিন' : 'Admin'}
                </Link>
              )}
              <Link
                href="/dashboard"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#EFE7DA] text-[#1E1915] text-xs font-semibold hover:bg-[#E4D9C7] transition-colors whitespace-nowrap"
              >
                <User className="w-3.5 h-3.5 text-[#9E3A24]" />
                <span className="max-w-[76px] truncate">{user.name.split(' ')[0]}</span>
                {user.hasActiveSubscription && (
                  <span className="px-1.5 py-0.5 rounded bg-[#1B4D3E] text-white text-[10px]">PRO</span>
                )}
              </Link>
              <button
                type="button"
                onClick={logout}
                title={t.nav.logout}
                className="p-1.5 rounded-lg border border-[#DDD3C4] text-[#5C534A] hover:text-[#9E3A24] hover:bg-white transition-colors cursor-pointer shrink-0"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                href="/login"
                className="px-3 py-1.5 rounded-lg text-sm font-medium text-[#1E1915] hover:bg-[#EFE7DA] transition-colors"
              >
                {t.nav.login}
              </Link>
              <Link
                href="/register"
                className="px-3.5 py-1.5 rounded-lg text-sm font-semibold bg-[#9E3A24] text-white hover:bg-[#7F2D1B] transition-colors shadow-xs"
              >
                {t.nav.register}
              </Link>
            </div>
          )}
        </div>

        {/* Mobile menu button */}
        <div className="flex md:hidden items-center gap-2">
          <button
            type="button"
            onClick={toggleLang}
            className="px-2.5 py-1 rounded-md border border-[#DDD3C4] bg-white text-xs font-semibold"
          >
            {lang === 'bn' ? 'EN' : 'বাংলা'}
          </button>
          <button
            type="button"
            onClick={() => setMobileOpen(!mobileOpen)}
            className="p-2 rounded-lg text-[#1E1915] hover:bg-[#EFE7DA]"
            aria-label="Toggle Menu"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-[#E5DDD0] bg-[#FAF7F2] px-4 py-4 space-y-3">
          <form onSubmit={handleSearch} className="relative">
            <Search className="w-4 h-4 text-[#84796D] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t.nav.searchPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-sm rounded-lg bg-white border border-[#DDD3C4]"
            />
          </form>
          <div className="grid grid-cols-2 gap-1.5">
            {navLinks.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className="px-3 py-2 rounded-lg text-sm font-medium bg-white border border-[#E5DDD0] text-[#1E1915]"
              >
                {item.label}
              </Link>
            ))}
          </div>
          <div className="pt-2 border-t border-[#E5DDD0] flex flex-wrap gap-2">
            {user ? (
              <>
                <Link
                  href="/dashboard"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg bg-[#1B4D3E] text-white text-sm font-semibold"
                >
                  {t.nav.dashboard}
                </Link>
                {user.isAdmin && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex-1 text-center px-3 py-2 rounded-lg bg-[#1E1915] text-white text-sm font-semibold"
                  >
                    {t.nav.admin}
                  </Link>
                )}
                <button
                  type="button"
                  onClick={logout}
                  className="px-3 py-2 rounded-lg border border-[#DDD3C4] text-sm text-[#9E3A24] font-medium"
                >
                  {t.nav.logout}
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg border border-[#DDD3C4] bg-white text-sm font-semibold"
                >
                  {t.nav.login}
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="flex-1 text-center px-3 py-2 rounded-lg bg-[#9E3A24] text-white text-sm font-semibold"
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
