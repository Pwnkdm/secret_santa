'use client';

import { Clock, Pause } from 'lucide-react';
import { motion } from 'framer-motion';
import { useCountdown } from '../../hooks/useCountdown';

export function CountdownTimer({ room, playTicks = false, large = false }) {
  const { remainingSec, progress } = useCountdown(room, { playTicks });
  const phase = room?.gameState?.phase;
  const isPaused = room?.status === 'paused';

  if (phase !== 'active' && phase !== 'countdown' && !isPaused) {
    return null;
  }

  const isUrgent = remainingSec <= 10 && remainingSec > 0 && !isPaused;
  const mins = Math.floor(remainingSec / 60);
  const secs = remainingSec % 60;
  const formatted = mins > 0 ? `${mins}:${String(secs).padStart(2, '0')}` : `${secs}s`;

  return (
    <div
      className={`dossier-card rounded-2xl px-4 py-3 ${
        isUrgent ? 'border-[#DC2626]/70 shadow-[0_0_24px_rgba(220,38,38,0.28)]' : ''
      }`}
    >
      <div className="flex items-center justify-between gap-4 mb-2">
        <div className="flex items-center gap-2 text-xs font-mono uppercase tracking-widest text-[#B8B0A2]">
          {isPaused ? (
            <>
              <Pause className="h-3.5 w-3.5 text-amber-400" />
              <span className="text-amber-300">Timer Paused</span>
            </>
          ) : (
            <>
              <Clock className={`h-3.5 w-3.5 ${isUrgent ? 'text-red-400 animate-pulse' : 'text-[#D4AF37]'}`} />
              <span>{phase === 'countdown' ? 'Initiating' : 'Time Remaining'}</span>
            </>
          )}
        </div>
        <motion.span
          key={remainingSec}
          initial={isUrgent ? { scale: 1.15 } : false}
          animate={{ scale: 1 }}
          className={`font-mono font-bold tabular-nums ${
            large ? 'text-3xl md:text-4xl' : 'text-xl md:text-2xl'
          } ${isUrgent ? 'text-red-400' : 'text-[#F3E5AB]'}`}
        >
          {formatted}
        </motion.span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-black/50">
        <div
          className={`h-full rounded-full transition-all duration-200 ${
            isUrgent
              ? 'bg-gradient-to-r from-[#991B1B] to-[#EF4444]'
              : 'bg-gradient-to-r from-[#8A6D20] via-[#D4AF37] to-[#F3E5AB]'
          }`}
          style={{ width: `${Math.round(progress * 100)}%` }}
        />
      </div>
    </div>
  );
}
