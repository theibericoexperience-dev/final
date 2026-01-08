"use client";

import Link from 'next/link';
import React from 'react';

export function BehindHeader({
  isHeaderOpaque,
}: {
  isHeaderOpaque: boolean;
}) {
  return (
    <header className={`fixed top-0 left-0 right-0 z-50 p-6 bg-transparent`} style={{ backgroundColor: 'transparent' }}>
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex-1">
          <Link
            href="/"
            className={`relative -left-8 text-2xl font-extrabold tracking-widest no-underline transition-colors duration-300 text-white`}
          >
            IBERO
          </Link>
        </div>

        <div className="flex items-center gap-4">
          <button
            aria-label="Open map"
            onClick={() => {
              try {
                const fn = (window as any).openInteractiveMap;
                if (typeof fn === 'function') {
                  fn();
                } else {
                  try {
                    window.dispatchEvent(new Event('openMap'));
                  } catch {
                    // ignore
                  }
                }
              } catch {
                // ignore
              }
            }}
            className={`p-3 rounded-full ${isHeaderOpaque ? 'bg-white/10 text-black' : 'bg-white/5 text-white'}`}
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="2" y1="12" x2="22" y2="12" />
              <path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" />
            </svg>
          </button>
        </div>
      </div>
    </header>
  );
}
