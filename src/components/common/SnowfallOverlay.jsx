'use client';

import { useMemo } from 'react';
import { motion, useReducedMotion } from 'framer-motion';

export function SnowfallOverlay({ density = 26 }) {
  const reduced = useReducedMotion();

  const flakes = useMemo(() => {
    return Array.from({ length: density }, (_, i) => ({
      id: i,
      left: `${(i * 37) % 100}%`,
      size: 2 + (i % 4) * 1.4,
      duration: 9 + (i % 7) * 2.2,
      delay: -(i % 10) * 1.3,
      opacity: 0.16 + (i % 4) * 0.1,
      drift: (i % 2 === 0 ? 1 : -1) * (12 + (i % 5) * 6),
    }));
  }, [density]);

  const lights = useMemo(
    () =>
      Array.from({ length: 18 }, (_, i) => ({
        id: i,
        color: i % 3 === 0 ? '#D4AF37' : i % 3 === 1 ? '#DC2626' : '#F3E5AB',
        delay: (i % 5) * 0.45,
      })),
    []
  );

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      {/* Subtle top string lights glow */}
      <div className="absolute top-0 left-0 right-0 flex justify-between px-4 opacity-55">
        {lights.map((light) => (
          <motion.div
            key={light.id}
            animate={reduced ? undefined : { opacity: [0.35, 0.95, 0.4] }}
            transition={{ duration: 2.8, repeat: Infinity, delay: light.delay, ease: 'easeInOut' }}
            className="h-2 w-2 rounded-full blur-[1px]"
            style={{
              backgroundColor: light.color,
              boxShadow: `0 0 12px 3px ${light.color}`,
            }}
          />
        ))}
      </div>

      {/* Subtle snowfall */}
      {!reduced &&
        flakes.map((flake) => (
          <motion.div
            key={flake.id}
            initial={{ y: -20, x: 0 }}
            animate={{ y: '105vh', x: [0, flake.drift, 0] }}
            transition={{
              y: { duration: flake.duration, repeat: Infinity, delay: flake.delay, ease: 'linear' },
              x: { duration: flake.duration * 0.6, repeat: Infinity, ease: 'easeInOut' },
            }}
            style={{
              position: 'absolute',
              left: flake.left,
              width: flake.size,
              height: flake.size,
              opacity: flake.opacity,
              willChange: 'transform',
            }}
            className="rounded-full bg-[#F4EFE6]"
          />
        ))}
    </div>
  );
}
