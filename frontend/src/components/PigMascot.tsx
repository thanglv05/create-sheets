'use client';
import { useState, useEffect } from 'react';
import { Box, Text } from '@mantine/core';

const MASCOTS = [
  {
    name: 'Việt Phi',
    themeColor: '#d6336c',
    bubbleBorder: '#ffdeeb',
    shadowColor: 'rgba(255, 105, 180, 0.35)',
  },
  {
    name: 'Tuất Dương Phi',
    themeColor: '#d97706',
    bubbleBorder: '#fef3c7',
    shadowColor: 'rgba(245, 158, 11, 0.35)',
  },
  {
    name: 'Huy Đầu Trâu',
    themeColor: '#dc2626',
    bubbleBorder: '#fecaca',
    shadowColor: 'rgba(220, 38, 38, 0.35)',
  },
];

export default function PigMascot() {
  const [mascotIndex, setMascotIndex] = useState(0); // 0 = Việt Phi, 1 = Tuất Dương Phi, 2 = Huy Đầu Trâu
  const [showBubble, setShowBubble] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      setShowBubble(false);
      setTimeout(() => {
        setMascotIndex((prev) => (prev + 1) % MASCOTS.length);
        setShowBubble(true);
      }, 400);
    }, 4500);

    return () => clearInterval(interval);
  }, []);

  const handleClick = () => {
    setShowBubble(false);
    setTimeout(() => {
      setMascotIndex((prev) => (prev + 1) % MASCOTS.length);
      setShowBubble(true);
    }, 200);
  };

  const current = MASCOTS[mascotIndex];

  return (
    <Box
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 900,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        cursor: 'pointer',
        userSelect: 'none',
      }}
      title="Nhấn để đổi mascot"
      onClick={handleClick}
    >
      {/* Đám mây thoại */}
      <Box
        style={{
          position: 'relative',
          marginBottom: 10,
          backgroundColor: '#ffffff',
          color: current.themeColor,
          padding: '8px 18px',
          borderRadius: '20px',
          boxShadow: `0 8px 24px ${current.shadowColor}`,
          border: `2px solid ${current.bubbleBorder}`,
          transform: showBubble ? 'scale(1) translateY(0)' : 'scale(0) translateY(15px)',
          opacity: showBubble ? 1 : 0,
          transition: 'all 0.4s cubic-bezier(0.68, -0.55, 0.27, 1.55)',
          pointerEvents: 'none',
        }}
      >
        <Text fw={800} size="sm" style={{ letterSpacing: '0.5px', color: current.themeColor, whiteSpace: 'nowrap' }}>
          ☁️ {current.name} ✨
        </Text>

        {/* Chân đám mây (Cloud tail) */}
        <div
          style={{
            position: 'absolute',
            bottom: -8,
            left: '50%',
            transform: 'translateX(-50%)',
            width: 0,
            height: 0,
            borderLeft: '7px solid transparent',
            borderRight: '7px solid transparent',
            borderTop: '8px solid #ffffff',
            filter: `drop-shadow(0 2px 2px ${current.shadowColor})`,
          }}
        />
      </Box>

      {/* Mascot Container */}
      <Box
        style={{
          width: 76,
          height: 76,
          filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.18))',
          animation: 'mascotBounce 3s ease-in-out infinite',
          transition: 'transform 0.3s ease',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}
      >
        <style jsx global>{`
          @keyframes mascotBounce {
            0%, 100% { transform: translateY(0) rotate(0deg); }
            50% { transform: translateY(-6px) rotate(2deg); }
          }
          .ear-left {
            transform-origin: bottom right;
            animation: earWiggle 2.5s ease-in-out infinite;
          }
          .ear-right {
            transform-origin: bottom left;
            animation: earWiggleRight 2.5s ease-in-out infinite 0.2s;
          }
          @keyframes earWiggle {
            0%, 100% { transform: rotate(0deg); }
            50% { transform: rotate(-8deg); }
          }
          @keyframes earWiggleRight {
            0%, 100% { transform: rotate(0deg); }
            50% { transform: rotate(8deg); }
          }
        `}</style>

        {mascotIndex === 0 && (
          /* CON LỢN (Việt Phi) */
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            <path className="ear-left" d="M 22 35 C 10 15, 25 5, 40 22 Z" fill="#ff9ebb" stroke="#f7789e" strokeWidth="2.5" />
            <path className="ear-right" d="M 78 35 C 90 15, 75 5, 60 22 Z" fill="#ff9ebb" stroke="#f7789e" strokeWidth="2.5" />
            <circle cx="50" cy="54" r="38" fill="#ffb6c1" stroke="#f7789e" strokeWidth="3" />
            <ellipse cx="28" cy="60" rx="7" ry="4" fill="#ff6b8b" opacity="0.5" />
            <ellipse cx="72" cy="60" rx="7" ry="4" fill="#ff6b8b" opacity="0.5" />
            <circle cx="36" cy="46" r="4.5" fill="#2c2c2c" />
            <circle cx="37.5" cy="44.5" r="1.5" fill="#ffffff" />
            <circle cx="64" cy="46" r="4.5" fill="#2c2c2c" />
            <circle cx="65.5" cy="44.5" r="1.5" fill="#ffffff" />
            <ellipse cx="50" cy="58" rx="15" ry="11" fill="#ff7597" stroke="#e04e75" strokeWidth="2" />
            <ellipse cx="44" cy="58" rx="3" ry="4.5" fill="#ab294b" />
            <ellipse cx="56" cy="58" rx="3" ry="4.5" fill="#ab294b" />
            <path d="M 45 72 Q 50 76 55 72" fill="none" stroke="#ab294b" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        )}

        {mascotIndex === 1 && (
          /* CON CÚN BOSS (Tuất Dương Phi) */
          <img
            src="/tuat_duong_phi.png"
            alt="Tuất Dương Phi"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'contain',
              filter: 'drop-shadow(0 4px 8px rgba(0,0,0,0.3))',
            }}
          />
        )}

        {mascotIndex === 2 && (
          /* CẬU BÉ GIẢI RUBIK (Huy Đầu Trâu) */
          <img
            src="/huy_dau_trau.jpg"
            alt="Huy Đầu Trâu"
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: '18px',
              backgroundColor: '#ffffff',
              border: '2px solid #fecaca',
              boxShadow: '0 6px 14px rgba(220, 38, 38, 0.25)',
            }}
          />
        )}
      </Box>
    </Box>
  );
}
