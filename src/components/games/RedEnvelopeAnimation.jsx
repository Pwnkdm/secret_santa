'use client';

import { motion, AnimatePresence } from 'framer-motion';
import { Sparkles, MailOpen } from 'lucide-react';
import { ENVELOPE_TYPE_LABELS } from './GameMetadata';
import { ParticipantAvatar } from '../common/ParticipantAvatar';
import { WaxSealBadge } from '../common/WaxSealBadge';

export function RedEnvelopeAnimation({ envelope, performer = null, large = false }) {
  if (!envelope) {
    return (
      <div className="dossier-card rounded-3xl p-8 text-center">
        <WaxSealBadge label="?" size="lg" className="mx-auto mb-4" />
        <h3 className="font-display text-xl text-[#F3E5AB]">Awaiting Seal Selection</h3>
        <p className="mt-2 text-sm text-[#B8B0A2]">
          The Host will draw a mystery Red Envelope momentarily.
        </p>
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait">
      <motion.div
        key={envelope._id}
        initial={{ opacity: 0, scale: 0.9, y: 24 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.92 }}
        transition={{ type: 'spring', stiffness: 220, damping: 22 }}
        className="relative mx-auto max-w-3xl overflow-hidden rounded-3xl border border-[#D4AF37]/50 bg-gradient-to-b from-[#4B0C0C] via-[#2C0808] to-[#0B1B15] p-6 md:p-10 shadow-[0_30px_80px_rgba(0,0,0,0.85)]"
      >
        {/* Animated top envelope flap */}
        <motion.div
          initial={{ rotateX: 0, opacity: 1 }}
          animate={{ rotateX: -145, opacity: 0.15 }}
          transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          style={{ transformOrigin: 'top center', willChange: 'transform, opacity' }}
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-gradient-to-b from-[#8B1A1A] to-[#5E1111] border-b border-[#D4AF37]/40"
        />

        <div className="relative z-10 flex flex-col items-center text-center">
          <motion.div
            initial={{ scale: 1.4, rotate: -15 }}
            animate={{ scale: 1, rotate: 0 }}
            transition={{ type: 'spring', stiffness: 280, damping: 18 }}
            className="mb-4 flex items-center gap-3"
          >
            <WaxSealBadge label={envelope.label?.replace('SEAL ', '') || '★'} size="md" />
            <span className="rounded-full border border-[#D4AF37]/50 bg-black/40 px-4 py-1 text-xs font-mono uppercase tracking-[0.2em] text-[#F3E5AB]">
              {ENVELOPE_TYPE_LABELS[envelope.challengeType] || envelope.challengeType}
            </span>
          </motion.div>

          {/* Rising parchment challenge card */}
          <motion.div
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            transition={{ delay: 0.25, type: 'spring', stiffness: 200, damping: 22 }}
            className="w-full rounded-2xl border border-[#D4AF37]/40 bg-[#F4EFE6] p-6 md:p-8 text-[#14110E] shadow-2xl"
          >
            <div className="flex items-center justify-center gap-2 text-xs font-mono uppercase tracking-widest text-[#8B1A1A] mb-2">
              <MailOpen className="h-4 w-4" />
              <span>{envelope.label} • DECLASSIFIED CHALLENGE</span>
            </div>

            <h3 className={`font-display font-bold text-[#0C241B] ${large ? 'text-2xl md:text-4xl' : 'text-xl md:text-2xl'}`}>
              {envelope.title}
            </h3>

            <p className={`mt-4 font-serif leading-relaxed text-[#26201A] ${large ? 'text-xl md:text-2xl' : 'text-base md:text-lg'}`}>
              {envelope.prompt}
            </p>

            {envelope.clues?.length > 0 && (
              <div className="mt-4 flex flex-wrap justify-center gap-2">
                {envelope.clues.map((c, idx) => (
                  <span
                    key={idx}
                    className="rounded-full bg-[#0C241B]/10 px-3 py-1 text-xs font-medium text-[#0C241B]"
                  >
                    Tip: {c}
                  </span>
                ))}
              </div>
            )}

            <div className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#8B1A1A] px-4 py-1.5 text-xs font-mono font-bold uppercase tracking-wider text-[#F3E5AB]">
              <Sparkles className="h-3.5 w-3.5" />
              Reward: +{envelope.bonusPoints} Bonus Points
            </div>
          </motion.div>

          {performer && (
            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.45 }}
              className="mt-6 flex items-center gap-4 rounded-2xl border border-[#D4AF37]/45 bg-black/50 px-5 py-3"
            >
              <ParticipantAvatar participant={performer} size="md" ring="gold" />
              <div className="text-left">
                <p className="text-[11px] font-mono uppercase tracking-widest text-[#D4AF37]">
                  Spotlight Agent Selected
                </p>
                <p className="font-display text-lg font-bold text-[#F4EFE6]">
                  {performer.realName}
                </p>
                {performer.codename && (
                  <p className="text-xs text-[#B8B0A2]">Codename: {performer.codename}</p>
                )}
              </div>
            </motion.div>
          )}
        </div>
      </motion.div>
    </AnimatePresence>
  );
}
