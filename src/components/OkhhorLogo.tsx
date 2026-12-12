'use client';

import React from 'react';

interface OkhhorLogoProps {
  variant?: 'wordmark' | 'icon';
  dark?: boolean;
  size?: 'sm' | 'md' | 'lg';
}

/**
 * Crisp vector brand mark for অক্ষর | OKHHOR
 * Inspired by the Navy (#0A2647) & Golden Amber (#F2A922) open-book + pen-nib + অ emblem.
 */
export function OkhhorLogo({ variant = 'wordmark', dark = false, size = 'md' }: OkhhorLogoProps) {
  const iconBox =
    size === 'lg' ? 'w-16 h-16' : size === 'sm' ? 'w-9 h-9' : 'w-12 h-12';

  const emblem = (
    <div
      className={`${iconBox} rounded-xl bg-[#0A2647] flex items-center justify-center shrink-0 shadow-md border border-[#F2A922]/35`}
    >
      <svg viewBox="0 0 64 64" className="w-[85%] h-[85%]" aria-hidden="true">
        {/* Golden Fountain Pen Nib */}
        <path
          d="M32 4 L38 15 L35 20 L29 20 L26 15 Z"
          fill="#F2A922"
        />
        <circle cx="32" cy="14" r="1.6" fill="#0A2647" />
        <line x1="32" y1="4" x2="32" y2="12.5" stroke="#0A2647" strokeWidth="1.2" />

        {/* Stylized Bangla 'অ' */}
        <text
          x="32"
          y="42"
          textAnchor="middle"
          fill="#FFFFFF"
          fontSize="27"
          fontWeight="800"
          fontFamily="var(--font-serif-bn), 'Noto Serif Bengali', serif"
        >
          অ
        </text>

        {/* Golden Open Book Pages */}
        <path
          d="M11 49 C18 45, 26 46, 32 52 C38 46, 46 45, 53 49 L51 53 C45 50, 38 51, 32 56 C26 51, 19 50, 13 53 Z"
          fill="#F2A922"
        />
        <path
          d="M8 53 C17 50, 25 52, 32 58 C39 52, 47 50, 56 53 L55 56 C47 53.5, 39 55, 32 61 C25 55, 17 53.5, 9 56 Z"
          fill="#93C5FD"
          opacity="0.45"
        />
      </svg>
    </div>
  );

  if (variant === 'icon') {
    return emblem;
  }

  return (
    <div className="flex items-center gap-3 shrink-0">
      {emblem}
      <div className="leading-none">
        <div className="flex items-baseline gap-2">
          <span
            className={`font-editorial font-bold tracking-tight ${
              size === 'lg' ? 'text-3xl' : size === 'sm' ? 'text-lg' : 'text-2xl'
            } ${dark ? 'text-white' : 'text-[#0A2647]'}`}
          >
            অক্ষর
          </span>
          <span className="h-4 w-[2px] bg-[#F2A922] self-center rounded-full" />
          <span
            className={`font-sans font-extrabold tracking-[0.15em] uppercase ${
              size === 'lg' ? 'text-base' : size === 'sm' ? 'text-[11px]' : 'text-xs'
            } ${dark ? 'text-[#F2A922]' : 'text-[#0A2647]'}`}
          >
            OKHHOR
          </span>
        </div>
        <span
          className={`block text-[10.5px] font-medium tracking-wide mt-0.5 ${
            dark ? 'text-[#C4CCD8]' : 'text-[#5A5852]'
          }`}
        >
          অক্ষরে অক্ষরে জ্ঞানের পথে
        </span>
      </div>
    </div>
  );
}
