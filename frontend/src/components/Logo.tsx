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
      style={{ overflow: 'visible' }}
      aria-hidden="true"
    >
      {/* Khối nền phẳng */}
      <rect x="8" y="18" width="88" height="88" rx="16" fill="#2b764a" />

      {/* Lưới ô bảng tính */}
      <rect x="26" y="38" width="52" height="50" rx="4" fill="#ffffff" />
      <line x1="26" y1="55" x2="78" y2="55" stroke="#2b764a" strokeWidth="3" />
      <line x1="26" y1="71" x2="78" y2="71" stroke="#2b764a" strokeWidth="3" />
      <line x1="45" y1="38" x2="45" y2="88" stroke="#2b764a" strokeWidth="3" />

      {/* Mũ Noel */}
      <g transform="rotate(14 82 22)">
        <path d="M54 24 C60 4, 86 -2, 102 18 L98 25 Z" fill="#c0392b" />
        <rect x="52" y="20" width="49" height="9" rx="4.5" fill="#ffffff" stroke="#d9d9d4" strokeWidth="1.2" />
        <circle cx="104" cy="18" r="6" fill="#ffffff" stroke="#d9d9d4" strokeWidth="1.2" />
      </g>
    </svg>
  );
}
