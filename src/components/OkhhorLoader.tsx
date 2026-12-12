'use client';

import React from 'react';
import { OkhhorLogo } from './OkhhorLogo';

interface OkhhorLoaderProps {
  message?: string;
  subMessage?: string;
  compact?: boolean;
  dark?: boolean;
}

/**
 * Reusable branded অক্ষর | OKHHOR loader used across page transitions,
 * E-Ink PDF loading, Neural Audio buffering, and catalog filtering.
 */
export function OkhhorLoader({
  message = 'অক্ষরে অক্ষরে জ্ঞানের পথে · লোড হচ্ছে...',
  subMessage,
  compact = false,
  dark = false,
}: OkhhorLoaderProps) {
  if (compact) {
    return (
      <div
        className={`inline-flex items-center gap-2.5 px-3.5 py-2 rounded-full border shadow-sm ${
          dark
            ? 'bg-[#0A2647] border-[#F2A922]/35 text-white'
            : 'bg-white border-[#E2DFD6] text-[#0A2647]'
        }`}
      >
        <div className="animate-pulse">
          <OkhhorLogo variant="icon" size="sm" />
        </div>
        <div className="flex items-center gap-2 text-xs font-semibold">
          <span>{message}</span>
          <span className="flex items-center gap-1">
            <span className="w-1.5 h-1.5 rounded-full bg-[#F2A922] animate-bounce [animation-delay:-0.2s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#F2A922] animate-bounce [animation-delay:-0.1s]" />
            <span className="w-1.5 h-1.5 rounded-full bg-[#F2A922] animate-bounce" />
          </span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-12 text-center">
      <div className="animate-pulse">
        <OkhhorLogo size="lg" dark={dark} />
      </div>
      <div className="space-y-1">
        <div
          className={`inline-flex items-center gap-2 text-xs sm:text-sm font-semibold ${
            dark ? 'text-[#F2A922]' : 'text-[#0A2647]'
          }`}
        >
          <span className="flex items-center gap-1">
            <span className="w-2 h-2 rounded-full bg-[#F2A922] animate-bounce [animation-delay:-0.2s]" />
            <span className="w-2 h-2 rounded-full bg-[#F2A922] animate-bounce [animation-delay:-0.1s]" />
            <span className="w-2 h-2 rounded-full bg-[#F2A922] animate-bounce" />
          </span>
          <span>{message}</span>
        </div>
        {subMessage && (
          <p className={`text-xs ${dark ? 'text-white/65' : 'text-[#6B6860]'}`}>{subMessage}</p>
        )}
      </div>
    </div>
  );
}
