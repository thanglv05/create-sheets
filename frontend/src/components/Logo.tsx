'use client';
import React from 'react';

interface LogoProps {
  size?: number;
}

export default function Logo({ size = 32 }: LogoProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 112 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      style={{ filter: 'drop-shadow(0px 2px 6px rgba(0, 0, 0, 0.2))', overflow: 'visible' }}
    >
      <defs>
        <linearGradient id="logo-grad-xmas" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#0f766e" />
          <stop offset="55%" stopColor="#15803d" />
          <stop offset="100%" stopColor="#dc2626" />
        </linearGradient>
        <linearGradient id="bolt-grad-xmas" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="100%" stopColor="#f59e0b" />
        </linearGradient>
        <linearGradient id="santa-hat-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#b91c1c" />
        </linearGradient>
      </defs>

      {/* Background Rounded Card */}
      <rect x="8" y="18" width="88" height="88" rx="22" fill="url(#logo-grad-xmas)" />

      {/* Grid Pattern (Spreadsheet Cells) */}
      <rect x="27" y="37" width="50" height="50" rx="8" fill="white" fillOpacity="0.16" stroke="white" strokeWidth="4" strokeLinejoin="round" />
      <line x1="27" y1="54" x2="77" y2="54" stroke="white" strokeWidth="3" strokeOpacity="0.45" />
      <line x1="27" y1="70" x2="77" y2="70" stroke="white" strokeWidth="3" strokeOpacity="0.45" />
      <line x1="47" y1="37" x2="47" y2="87" stroke="white" strokeWidth="3" strokeOpacity="0.45" />

      {/* Auto Bolt Overlay */}
      <path
        d="M60 28 L35 66 H54 L44 96 L74 56 H52 L60 28 Z"
        fill="url(#bolt-grad-xmas)"
        stroke="#451a03"
        strokeWidth="2.8"
        strokeLinejoin="round"
        style={{ filter: 'drop-shadow(0px 3px 6px rgba(0, 0, 0, 0.35))' }}
      />

      {/* Festive Santa Hat perched on top-right corner */}
      <g transform="rotate(14 82 22)">
        <path
          d="M54 24 C60 4, 86 -2, 102 18 L98 25 Z"
          fill="url(#santa-hat-grad)"
          stroke="#7f1d1d"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        {/* Hat trim */}
        <rect x="52" y="20" width="49" height="9" rx="4.5" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
        {/* Pom-pom */}
        <circle cx="104" cy="18" r="6" fill="#ffffff" stroke="#e2e8f0" strokeWidth="1.2" />
      </g>
    </svg>
  );
}
