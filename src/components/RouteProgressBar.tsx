'use client';

import React, { useEffect, useRef, useState } from 'react';
import { usePathname, useSearchParams } from 'next/navigation';

/**
 * Instant global top loading progress bar for Next.js App Router transitions.
 * Fires immediately when a user clicks any internal link so the UI never feels frozen.
 */
export function RouteProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [active, setActive] = useState(false);
  const [progress, setProgress] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Stop bar when route changes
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

  // Start bar immediately on any internal anchor click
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
      setProgress(22);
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
    <div className="fixed top-0 inset-x-0 z-[100] pointer-events-none">
      <div className="h-[3px] w-full bg-transparent overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-[#174236] via-[#B08943] to-[#174236] transition-all duration-150 ease-out shadow-[0_0_8px_rgba(23,66,54,0.45)]"
          style={{ width: `${progress}%` }}
        />
      </div>
    </div>
  );
}
