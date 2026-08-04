'use client';
import { useState, useEffect } from 'react';
import { Box, Text } from '@mantine/core';

export default function PigMascot() {
  const [mascotIndex, setMascotIndex] = useState(0); // 0 = Lợn (Việt Phi), 1 = Cún (Tuất Dương Phi)
  const [showBubble, setShowBubble] = useState(true);

  useEffect(() => {
    const interval = setInterval(() => {
      // Fade out bubble first, then switch mascot, then fade bubble back in
      setShowBubble(false);
      setTimeout(() => {
        setMascotIndex((prev) => (prev === 0 ? 1 : 0));
        setShowBubble(true);
      }, 400);
    }, 4500); // Switches mascot & speech bubble every 4.5 seconds

    return () => clearInterval(interval);
  }, []);

  const handleClick = () => {
    setShowBubble(false);
    setTimeout(() => {
      setMascotIndex((prev) => (prev === 0 ? 1 : 0));
      setShowBubble(true);
    }, 200);
  };

  const isPig = mascotIndex === 0;
  const mascotName = isPig ? 'Việt Phi' : 'Tuất Dương Phi';
  const themeColor = isPig ? '#d6336c' : '#d97706';
  const bubbleBorder = isPig ? '#ffdeeb' : '#fef3c7';
  const shadowColor = isPig ? 'rgba(255, 105, 180, 0.35)' : 'rgba(245, 158, 11, 0.35)';

  return (
    <Box
      style={{
        position: 'fixed',
        bottom: 24,
        right: 24,
        zIndex: 9999,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        cursor: 'pointer',
        userSelect: 'none',
      }}
      onClick={handleClick}
    >
      {/* Đám mây thoại */}
      <Box
        style={{
          position: 'relative',
          marginBottom: 10,
          backgroundColor: '#ffffff',
          color: themeColor,
          padding: '8px 18px',
          borderRadius: '20px',
          boxShadow: `0 8px 24px ${shadowColor}`,
          border: `2px solid ${bubbleBorder}`,
          transform: showBubble ? 'scale(1) translateY(0)' : 'scale(0) translateY(15px)',
          opacity: showBubble ? 1 : 0,
          transition: 'all 0.4s cubic-bezier(0.68, -0.55, 0.27, 1.55)',
          pointerEvents: 'none',
        }}
      >
        <Text fw={800} size="sm" style={{ letterSpacing: '0.5px', color: themeColor, whiteSpace: 'nowrap' }}>
          ☁️ {mascotName} ✨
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
            filter: `drop-shadow(0 2px 2px ${shadowColor})`,
          }}
        />
      </Box>

      {/* Mascot Graphic (SVG) */}
      <Box
        style={{
          width: 72,
          height: 72,
          filter: 'drop-shadow(0 6px 12px rgba(0,0,0,0.15))',
          animation: 'mascotBounce 3s ease-in-out infinite',
          transition: 'transform 0.3s ease',
        }}
      >
        <style jsx global>{`
          @keyframes mascotBounce {
            0%, 100% { transform: translateY(0) rotate(0deg); }
            50% { transform: translateY(-6px) rotate(2deg); }
          }
          @keyframes earWiggle {
            0%, 100% { transform: rotate(0deg); }
            50% { transform: rotate(-8deg); }
          }
          @keyframes earWiggleRight {
            0%, 100% { transform: rotate(0deg); }
            50% { transform: rotate(8deg); }
          }
          .ear-left {
            transform-origin: bottom right;
            animation: earWiggle 2.5s ease-in-out infinite;
          }
          .ear-right {
            transform-origin: bottom left;
            animation: earWiggleRight 2.5s ease-in-out infinite 0.2s;
          }
        `}</style>

        {isPig ? (
          /* CON LỢN (Việt Phi) */
          <svg viewBox="0 0 100 100" width="100%" height="100%">
            {/* Tai trái */}
            <path
              className="ear-left"
              d="M 22 35 C 10 15, 25 5, 40 22 Z"
              fill="#ff9ebb"
              stroke="#f7789e"
              strokeWidth="2.5"
            />
            {/* Tai phải */}
            <path
              className="ear-right"
              d="M 78 35 C 90 15, 75 5, 60 22 Z"
              fill="#ff9ebb"
              stroke="#f7789e"
              strokeWidth="2.5"
            />
            {/* Mặt lợn */}
            <circle cx="50" cy="54" r="38" fill="#ffb6c1" stroke="#f7789e" strokeWidth="3" />
            
            {/* Má hồng */}
            <ellipse cx="28" cy="60" rx="7" ry="4" fill="#ff6b8b" opacity="0.5" />
            <ellipse cx="72" cy="60" rx="7" ry="4" fill="#ff6b8b" opacity="0.5" />
            
            {/* Mắt trái */}
            <circle cx="36" cy="46" r="4.5" fill="#2c2c2c" />
            <circle cx="37.5" cy="44.5" r="1.5" fill="#ffffff" />
            
            {/* Mắt phải */}
            <circle cx="64" cy="46" r="4.5" fill="#2c2c2c" />
            <circle cx="65.5" cy="44.5" r="1.5" fill="#ffffff" />
            
            {/* Mũi (Snout) */}
            <ellipse cx="50" cy="58" rx="15" ry="11" fill="#ff7597" stroke="#e04e75" strokeWidth="2" />
            {/* Lỗ mũi */}
            <ellipse cx="44" cy="58" rx="3" ry="4.5" fill="#ab294b" />
            <ellipse cx="56" cy="58" rx="3" ry="4.5" fill="#ab294b" />

            {/* Miệng cười xinh */}
            <path d="M 45 72 Q 50 76 55 72" fill="none" stroke="#ab294b" strokeWidth="2.5" strokeLinecap="round" />
          </svg>
        ) : (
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
      </Box>
    </Box>
  );
}

