import React from 'react';

export default function BrandIcon({ size = 30, className = '' }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={`shrink-0 ${className}`}
      aria-hidden="true"
    >
      <defs>
        <clipPath id="agri-gear-inner">
          <circle cx="32" cy="39" r="16.5" />
        </clipPath>
        <linearGradient id="agri-leaf" x1="20" y1="10" x2="44" y2="44" gradientUnits="userSpaceOnUse">
          <stop stopColor="#84cc16" />
          <stop offset="1" stopColor="#4d7c0f" />
        </linearGradient>
      </defs>

      {/* Bottom gear arc (slate ring with crisp teeth) */}
      <g fill="#64748b">
        <path d="M13.5 31.5a19.5 19.5 0 1 0 37 0l-3.6 1.2a15.8 15.8 0 1 1-29.8 0l-3.6-1.2Z" />
        {/* Gear teeth around the lower perimeter */}
        <rect x="29.5" y="57.2" width="5" height="4.2" rx="1.2" transform="rotate(0 32 39)" />
        <rect x="29.5" y="57.2" width="5" height="4.2" rx="1.2" transform="rotate(28 32 39)" />
        <rect x="29.5" y="57.2" width="5" height="4.2" rx="1.2" transform="rotate(56 32 39)" />
        <rect x="29.5" y="57.2" width="5" height="4.2" rx="1.2" transform="rotate(84 32 39)" />
        <rect x="29.5" y="57.2" width="5" height="4.2" rx="1.2" transform="rotate(-28 32 39)" />
        <rect x="29.5" y="57.2" width="5" height="4.2" rx="1.2" transform="rotate(-56 32 39)" />
        <rect x="29.5" y="57.2" width="5" height="4.2" rx="1.2" transform="rotate(-84 32 39)" />
      </g>

      {/* Curved farmland soil stripes clipped inside the gear */}
      <g clipPath="url(#agri-gear-inner)">
        <path d="M14 40c9-2.5 14 2.5 22 4s11-2 15-4v18H14V40Z" fill="#65a30d" />
        <path d="M14 43.2c8.5-1.5 15 4 23 7.5s10 2 14 1v7H14v-15.5Z" fill="#a3b963" />
        <path d="M14 46.8c7 0 13 4.8 19 9.5H14v-9.5Z" fill="#84983d" />
        <path d="M14 50.6c5.2.6 9.5 3.6 13.5 6.8H14v-6.8Z" fill="#6b7f2b" />
        {/* Crisp white furrow divider lines */}
        <path d="M14 42.6c9-1.2 15.5 4.2 24 7.6" stroke="#1c1c1e" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        <path d="M14 46.2c7.5.2 13.5 5 19.5 9.8" stroke="#1c1c1e" strokeWidth="1.2" strokeLinecap="round" fill="none" />
        <path d="M14 50c5 .8 9.2 3.8 13.2 7" stroke="#1c1c1e" strokeWidth="1.2" strokeLinecap="round" fill="none" />
      </g>

      {/* Main curved stem rising from the farmland */}
      <path
        d="M32 41.5c0-6 2.5-11.5 4-15.5 2-5.2-1.5-10.2-6-11.8"
        stroke="#84cc16"
        strokeWidth="2.6"
        strokeLinecap="round"
        fill="none"
      />
      {/* Left branch curve */}
      <path
        d="M32.5 34.5c-1.5-5.5-5-8.5-10.2-6.5"
        stroke="#84cc16"
        strokeWidth="2.2"
        strokeLinecap="round"
        fill="none"
      />

      {/* Top arching leaf */}
      <path
        d="M32.5 15c-4.5-1.2-8.2-4.8-9.5-9.5 5.2 1.2 9.4 4.2 11.2 8.8l-1.7.7Z"
        fill="url(#agri-leaf)"
      />
      {/* Left arching leaf */}
      <path
        d="M23 28.2c-4.8.2-9 2.4-12.5 0 3.2-3.5 8.2-4.2 13-2.2l-.5 2.2Z"
        fill="url(#agri-leaf)"
      />
      {/* Small inner upper leaf */}
      <path
        d="M35.5 27.5c-2.6-2-3.8-5.2-3-8.5 3 1.8 4.6 4.8 4.5 8l-1.5.5Z"
        fill="#a3e635"
      />
      {/* Right upright leaf */}
      <path
        d="M34 36.2c2.2-6 5.8-10.8 11.2-13.2.2 6.2-3.2 11.8-9.8 14.2L34 36.2Z"
        fill="url(#agri-leaf)"
      />
    </svg>
  );
}
