'use client';

import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { dictionary, Lang } from '@/lib/i18n';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: string;
  preferredLanguage: string;
  isAdmin: boolean;
  hasActiveSubscription: boolean;
  activeSubscription?: {
    id: string;
    endDate: string;
    plan: {
      name: string;
      nameBn: string;
      price: number;
    };
  } | null;
}

interface AppContextType {
  lang: Lang;
  setLang: (l: Lang) => void;
  toggleLang: () => void;
  t: typeof dictionary.bn | typeof dictionary.en;
  user: AuthUser | null;
  loadingUser: boolean;
  refreshUser: () => Promise<void>;
  logout: () => Promise<void>;
  settings: Record<string, string>;
}

const AppContext = createContext<AppContextType | null>(null);

export function AppProvider({
  children,
  initialSettings = {},
}: {
  children: React.ReactNode;
  initialSettings?: Record<string, string>;
}) {
  const [lang, setLangState] = useState<Lang>('bn');
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [settings, setSettings] = useState<Record<string, string>>(initialSettings);

  useEffect(() => {
    const saved = typeof window !== 'undefined' ? localStorage.getItem('dp_lang') : null;
    if (saved === 'en' || saved === 'bn') {
      setLangState(saved);
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const res = await fetch('/api/v1/auth/me', { cache: 'no-store' });
      const data = await res.json();
      setUser(data.user || null);
    } catch {
      setUser(null);
    } finally {
      setLoadingUser(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
    if (Object.keys(initialSettings).length === 0) {
      fetch('/api/v1/admin/settings')
        .then((r) => r.json())
        .then((d) => {
          if (d.settings) setSettings(d.settings);
        })
        .catch(() => {});
    }
  }, [refreshUser, initialSettings]);

  const setLang = (l: Lang) => {
    setLangState(l);
    if (typeof window !== 'undefined') {
      localStorage.setItem('dp_lang', l);
    }
  };

  const toggleLang = () => setLang(lang === 'bn' ? 'en' : 'bn');

  const logout = async () => {
    await fetch('/api/v1/auth/logout', { method: 'POST' });
    setUser(null);
    window.location.href = '/';
  };

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        toggleLang,
        t: dictionary[lang],
        user,
        loadingUser,
        refreshUser,
        logout,
        settings,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProvider');
  return ctx;
}
