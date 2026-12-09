"use client";

import React from "react";
import Link from "next/link";

export function BrandLogo({
  href = "/",
  compact = false,
}: {
  href?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className="inline-flex items-center gap-2.5 group focus:outline-none"
    >
      <div className="relative flex h-9 w-9 items-center justify-center rounded-xl bg-[#111827] border border-white/10 shadow-sm group-hover:border-purple-500/40 transition-colors">
        <svg
          width="22"
          height="22"
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
          className="transition-transform duration-300 group-hover:scale-105"
        >
          <circle cx="12" cy="6" r="3" fill="#8B5CF6" />
          <circle cx="6.5" cy="17" r="3" fill="#06B6D4" />
          <circle cx="17.5" cy="17" r="3" fill="#F59E0B" />
          <path
            d="M10.5 8.5L7.8 14.2M13.5 8.5L16.2 14.2M9.5 17H14.5"
            stroke="#94A3B8"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>
      {!compact && (
        <div className="flex flex-col leading-none">
          <span className="text-base font-semibold tracking-tight text-slate-50">
            EventVerse <span className="text-purple-400">AI</span>
          </span>
          <span className="text-[10px] font-mono uppercase tracking-[0.16em] text-slate-400 mt-0.5">
            Plan. Predict. Perfect.
          </span>
        </div>
      )}
    </Link>
  );
}
