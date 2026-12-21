'use client';
import { useMemo } from 'react';

interface ChristmasDecorProps {
  showSnow?: boolean;
}

interface Snowflake {
  id: number;
  left: string;
  size: number;
  opacity: number;
  duration: string;
  delay: string;
  drift: string;
  char: string;
}

export function ChristmasSnow({ showSnow = true }: ChristmasDecorProps) {
  const flakes = useMemo<Snowflake[]>(() => {
    const chars = ['❄', '❅', '•', '·', '✻'];
    return Array.from({ length: 34 }, (_, i) => {
      // Deterministic pseudo-random values so SSR/CSR never mismatch
      const seed = (i * 9301 + 49297) % 233280;
      const r1 = seed / 233280;
      const r2 = ((i * 7919 + 12347) % 233280) / 233280;
      const r3 = ((i * 4211 + 31337) % 233280) / 233280;
      const isDot = i % 3 === 0;
      return {
        id: i,
        left: `${(r1 * 100).toFixed(2)}%`,
        size: isDot ? 4 + Math.floor(r2 * 4) : 10 + Math.floor(r2 * 10),
        opacity: isDot ? 0.35 + r3 * 0.35 : 0.25 + r3 * 0.45,
        duration: `${9 + r2 * 11}s`,
        delay: `${-(r1 * 18).toFixed(2)}s`,
        drift: `${((r3 - 0.5) * 70).toFixed(1)}px`,
        char: isDot ? '•' : chars[i % chars.length],
      };
    });
  }, []);

  if (!showSnow) return null;

  return (
    <div
      aria-hidden="true"
      className="christmas-snow-layer"
      style={{
        position: 'fixed',
        inset: 0,
        pointerEvents: 'none',
        zIndex: 50,
        overflow: 'hidden',
      }}
    >
      {flakes.map((flake) => (
        <span
          key={flake.id}
          className="christmas-snowflake"
          style={
            {
              left: flake.left,
              fontSize: `${flake.size}px`,
              opacity: flake.opacity,
              animationDuration: flake.duration,
              animationDelay: flake.delay,
              '--snow-drift': flake.drift,
            } as React.CSSProperties
          }
        >
          {flake.char}
        </span>
      ))}
    </div>
  );
}

const LIGHT_COLORS = ['#ef4444', '#facc15', '#10b981', '#f97316', '#38bdf8'];

export function ChristmasLights() {
  const bulbs = useMemo(
    () =>
      Array.from({ length: 28 }, (_, i) => ({
        id: i,
        color: LIGHT_COLORS[i % LIGHT_COLORS.length],
        delay: `${(i % 5) * 0.35}s`,
      })),
    []
  );

  return (
    <div
      aria-hidden="true"
      className="christmas-lights-bar"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        bottom: -6,
        height: 10,
        display: 'flex',
        justifyContent: 'space-around',
        alignItems: 'flex-start',
        pointerEvents: 'none',
        overflow: 'hidden',
        zIndex: 10,
      }}
    >
      {bulbs.map((bulb) => (
        <span
          key={bulb.id}
          className="christmas-bulb"
          style={
            {
              backgroundColor: bulb.color,
              boxShadow: `0 0 6px ${bulb.color}, 0 0 12px ${bulb.color}`,
              animationDelay: bulb.delay,
              '--bulb-color': bulb.color,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}
