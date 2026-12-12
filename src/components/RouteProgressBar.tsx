'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';
import { OkhhorLogo } from './OkhhorLogo';

/**
 * Branded অক্ষর | OKHHOR instant top progress bar + floating page-turn loader pill.
 * Fires immediately on any link click so users always get instant visual feedback.
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Stop loader when navigation completes
  useEffect(() => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (active) {
      setProgress(100);
      const t = setTimeout(() => {
        setActive(false);
        setProgress(0);
      }, 180);
      return () => clearTimeout(t);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname, searchParams?.toString()]);

  // Start loader immediately on internal link click
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const anchor = (e.target as HTMLElement | null)?.closest('a');
      if (!anchor) return;
      const href = anchor.getAttribute('href');
      if (!href || href.startsWith('#') || href.startsWith('http') || anchor.target === '_blank') return;

      const currentUrl = `${window.location.pathname}${window.location.search}`;
      if (href === currentUrl) return;

      setActive(true);
      setProgress(24);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setProgress((prev) => (prev >= 88 ? 88 : prev + Math.max(2, (90 - prev) * 0.14)));
      }, 120);
    };

    document.addEventListener('click', onClick, true);
    return () => {
      document.removeEventListener('click', onClick, true);
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  if (!active && progress === 0) return null;

  return (
    <>
      {/* Crisp Navy + Gold Top Progress Ribbon */}
      <div className="fixed top-0 inset-x-0 z-[100] pointer-events-none">
        <div className="h-[3.5px] w-full bg-transparent overflow-hidden">
          <div
            className="h-full bg-gradient-to-r from-[#0A2647] via-[#F2A922] to-[#174236] transition-all duration-150 ease-out shadow-[0_0_10px_rgba(242,169,34,0.6)]"
            style={{ width: `${progress}%` }}
          />
        </div>
      </div>

      {/* Subtle Floating অক্ষর Branded Loader Pill */}
      {active && progress < 100 && (
        <div className="fixed bottom-5 right-5 z-[99] pointer-events-none">
          <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-full bg-[#0A2647]/95 text-white shadow-2xl border border-[#F2A922]/30 backdrop-blur-md">
            <div className="animate-pulse">
              <OkhhorLogo variant="icon" size="sm" />
            </div>
            <div className="leading-tight pr-1">
              <span className="block text-xs font-bold tracking-wide text-[#F2A922]">
                অক্ষর লোড হচ্ছে...
              </span>
              <span className="block text-[10px] text-white/70">
                Loading page
              </span>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
