'use client';

import { useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Crown, Gift, Sparkles, Lock, ArrowRight } from 'lucide-react';
import { ParticipantAvatar } from '../common/ParticipantAvatar';
import { Leaderboard } from '../common/Leaderboard';
import { CountdownTimer } from '../common/CountdownTimer';
import { soundEngine } from '../../utils/sound';
import { resolveParticipantImage } from '../../data/participants';

export function FinalVerdictView({
  room,
  leaderboard = [],
  assignments = [],
  totalAssignments = 0,
  large = false,
}) {
  const stage = room?.gameState?.finalStage || 'leaderboard';
  const revealIndex = room?.gameState?.finalRevealIndex ?? -1;
  const currentPair = revealIndex >= 0 ? assignments[revealIndex] : null;
  const revealedPairs = assignments.filter((a) => a.revealed);

  const currentPairId = currentPair?._id;
  useEffect(() => {
    if (stage === 'podium' || stage === 'complete' || currentPairId) {
      soundEngine.fanfare();
      try {
        confetti({
          particleCount: stage === 'complete' ? 120 : 65,
          spread: 75,
          origin: { y: 0.6 },
          colors: ['#D4AF37', '#F3E5AB', '#B91C1C', '#10B981'],
        });
      } catch {
        // Ignore confetti failures in headless environments
      }
    }
  }, [stage, revealIndex, currentPairId]);

  const top3 = leaderboard.slice(0, 3);

  return (
    <div className="space-y-6">
      {stage === 'leaderboard' && (
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          className="dossier-card rounded-3xl p-6 md:p-8"
        >
          <div className="text-center mb-6">
            <p className="text-xs font-mono uppercase tracking-[0.28em] text-[#D4AF37]">
              Case Closed • Final Standings
            </p>
            <h2 className="mt-1 font-display text-2xl md:text-4xl font-bold gold-shimmer-text">
              The Final Detective Leaderboard
            </h2>
          </div>
          <Leaderboard leaderboard={leaderboard} />
        </motion.div>
      )}

      {stage === 'podium' && (
        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          className="dossier-card rounded-3xl p-6 md:p-10 text-center"
        >
          <p className="text-xs font-mono uppercase tracking-[0.3em] text-[#D4AF37]">
            Honors of Investigation
          </p>
          <h2 className="mt-1 font-display text-3xl md:text-5xl font-bold gold-shimmer-text mb-8">
            Top Three Detectives
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 items-end max-w-4xl mx-auto">
            {/* 2nd Place */}
            {top3[1] && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.2 }}
                className="order-2 md:order-1 rounded-2xl border border-slate-300/40 bg-[#0B2219]/90 p-5"
              >
                <span className="inline-block rounded-full bg-slate-300/20 px-3 py-1 text-xs font-mono font-bold text-slate-200 mb-3">
                  2ND PLACE
                </span>
                <ParticipantAvatar participant={top3[1]} size="lg" className="mx-auto mb-3" />
                <p className="font-display text-lg font-bold text-[#F4EFE6]">
                  {top3[1].codename || top3[1].realName}
                </p>
                <p className="text-xs text-[#B8B0A2]">{top3[1].realName}</p>
                <p className="mt-2 font-mono text-2xl font-bold text-slate-200">{top3[1].score} pts</p>
              </motion.div>
            )}

            {/* 1st Place */}
            {top3[0] && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
                className="order-1 md:order-2 rounded-2xl border-2 border-[#D4AF37] bg-gradient-to-b from-[#2E2308]/90 to-[#0B2219]/95 p-6 shadow-[0_0_50px_rgba(212,175,55,0.25)]"
              >
                <Crown className="h-9 w-9 text-[#F3E5AB] mx-auto mb-2" />
                <span className="inline-block rounded-full bg-[#D4AF37]/25 px-3 py-1 text-xs font-mono font-bold text-[#F3E5AB] mb-3">
                  CHIEF DETECTIVE • 1ST
                </span>
                <ParticipantAvatar participant={top3[0]} size="xl" ring="gold" className="mx-auto mb-3" />
                <p className="font-display text-2xl font-bold text-[#F3E5AB]">
                  {top3[0].codename || top3[0].realName}
                </p>
                <p className="text-sm text-[#B8B0A2]">{top3[0].realName}</p>
                <p className="mt-2 font-mono text-3xl font-bold text-[#F3E5AB]">{top3[0].score} pts</p>
              </motion.div>
            )}

            {/* 3rd Place */}
            {top3[2] && (
              <motion.div
                initial={{ opacity: 0, y: 30 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.1 }}
                className="order-3 rounded-2xl border border-amber-700/50 bg-[#0B2219]/90 p-5"
              >
                <span className="inline-block rounded-full bg-amber-700/25 px-3 py-1 text-xs font-mono font-bold text-amber-400 mb-3">
                  3RD PLACE
                </span>
                <ParticipantAvatar participant={top3[2]} size="lg" className="mx-auto mb-3" />
                <p className="font-display text-lg font-bold text-[#F4EFE6]">
                  {top3[2].codename || top3[2].realName}
                </p>
                <p className="text-xs text-[#B8B0A2]">{top3[2].realName}</p>
                <p className="mt-2 font-mono text-2xl font-bold text-amber-400">{top3[2].score} pts</p>
              </motion.div>
            )}
          </div>
        </motion.div>
      )}

      {stage === 'countdown' && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          className="dossier-card rounded-3xl p-8 md:p-14 text-center"
        >
          <Lock className="h-12 w-12 text-[#D4AF37] mx-auto mb-4 animate-pulse" />
          <h2 className="font-display text-3xl md:text-5xl font-bold gold-shimmer-text mb-3">
            Declassifying The Secret Santa Files
          </h2>
          <p className="text-[#B8B0A2] mb-8 max-w-xl mx-auto">
            Every secret identity is about to be revealed on screen...
          </p>
          <div className="max-w-md mx-auto">
            <CountdownTimer room={room} playTicks={large} large />
          </div>
        </motion.div>
      )}

      {(stage === 'revealing' || stage === 'complete') && (
        <div className="space-y-6">
          {/* Active Pair Spotlight */}
          <AnimatePresence mode="wait">
            {currentPair ? (
              <motion.div
                key={currentPair._id}
                initial={{ opacity: 0, scale: 0.94, y: 20 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95 }}
                transition={{ type: 'spring', stiffness: 200, damping: 22 }}
                className="relative overflow-hidden rounded-3xl border-2 border-[#D4AF37]/60 bg-gradient-to-br from-[#3A0B0B]/85 via-[#0B2219]/95 to-[#06120D] p-6 md:p-10 shadow-[0_30px_90px_rgba(0,0,0,0.85)]"
              >
                <div className="text-center mb-6">
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/50 bg-black/45 px-4 py-1 text-xs font-mono uppercase tracking-[0.22em] text-[#F3E5AB]">
                    <Gift className="h-3.5 w-3.5 text-[#D4AF37]" />
                    Reveal #{revealIndex + 1} of {totalAssignments || revealedPairs.length}
                  </span>
                </div>

                <div className="flex flex-col md:flex-row items-center justify-center gap-6 md:gap-12">
                  {/* Secret Santa */}
                  <motion.div
                    initial={{ x: -30, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.25 }}
                    className="flex flex-col items-center text-center"
                  >
                    <span className="mb-2 rounded-full bg-[#991B1B] px-3 py-0.5 text-[11px] font-mono uppercase tracking-widest text-[#F3E5AB]">
                      The Secret Santa
                    </span>
                    <div className="rounded-2xl border-2 border-[#D4AF37] bg-black/40 p-2 shadow-[0_0_35px_rgba(212,175,55,0.28)]">
                      {resolveParticipantImage({
                        realName: currentPair.santaName,
                        officialId: currentPair.santaOfficialId,
                        photoUrl: currentPair.santaPhotoUrl,
                      }) ? (
                        <img
                          src={resolveParticipantImage({
                            realName: currentPair.santaName,
                            officialId: currentPair.santaOfficialId,
                            photoUrl: currentPair.santaPhotoUrl,
                          })}
                          alt={currentPair.santaName}
                          className={`${large ? 'h-48 w-48 md:h-56 md:w-56' : 'h-32 w-32'} rounded-xl object-cover object-top`}
                        />
                      ) : (
                        <ParticipantAvatar
                          participant={{
                            realName: currentPair.santaName,
                            officialId: currentPair.santaOfficialId,
                            photoUrl: currentPair.santaPhotoUrl,
                          }}
                          size="2xl"
                        />
                      )}
                    </div>
                    <h3 className="mt-3 font-display text-2xl md:text-3xl font-bold text-[#F3E5AB]">
                      {currentPair.santaName}
                    </h3>
                    {currentPair.santaCodename && (
                      <p className="text-xs font-mono text-[#B8B0A2]">{currentPair.santaCodename}</p>
                    )}
                  </motion.div>

                  {/* Connector */}
                  <motion.div
                    initial={{ scale: 0 }}
                    animate={{ scale: 1 }}
                    transition={{ delay: 0.15, type: 'spring' }}
                    className="flex flex-col items-center gap-1 text-[#D4AF37]"
                  >
                    <div className="flex items-center gap-2 rounded-full border border-[#D4AF37]/40 bg-black/40 px-4 py-2">
                      <Sparkles className="h-4 w-4" />
                      <span className="font-mono text-xs uppercase tracking-widest">Gifted To</span>
                      <ArrowRight className="h-4 w-4" />
                    </div>
                  </motion.div>

                  {/* Recipient */}
                  <motion.div
                    initial={{ x: 30, opacity: 0 }}
                    animate={{ x: 0, opacity: 1 }}
                    transition={{ delay: 0.1 }}
                    className="flex flex-col items-center text-center"
                  >
                    <span className="mb-2 rounded-full bg-emerald-900/80 border border-emerald-400/40 px-3 py-0.5 text-[11px] font-mono uppercase tracking-widest text-emerald-200">
                      Recipient
                    </span>
                    <div className="rounded-2xl border-2 border-emerald-400/60 bg-black/40 p-2">
                      {resolveParticipantImage({
                        realName: currentPair.recipientName,
                        officialId: currentPair.recipientOfficialId,
                        photoUrl: currentPair.recipientPhotoUrl,
                      }) ? (
                        <img
                          src={resolveParticipantImage({
                            realName: currentPair.recipientName,
                            officialId: currentPair.recipientOfficialId,
                            photoUrl: currentPair.recipientPhotoUrl,
                          })}
                          alt={currentPair.recipientName}
                          className={`${large ? 'h-48 w-48 md:h-56 md:w-56' : 'h-32 w-32'} rounded-xl object-cover object-top`}
                        />
                      ) : (
                        <ParticipantAvatar
                          participant={{
                            realName: currentPair.recipientName,
                            officialId: currentPair.recipientOfficialId,
                            photoUrl: currentPair.recipientPhotoUrl,
                          }}
                          size="2xl"
                        />
                      )}
                    </div>
                    <h3 className="mt-3 font-display text-2xl md:text-3xl font-bold text-[#F4EFE6]">
                      {currentPair.recipientName}
                    </h3>
                    {currentPair.recipientCodename && (
                      <p className="text-xs font-mono text-[#B8B0A2]">{currentPair.recipientCodename}</p>
                    )}
                  </motion.div>
                </div>
              </motion.div>
            ) : (
              <div className="dossier-card rounded-3xl p-8 text-center">
                <Gift className="h-12 w-12 text-[#D4AF37] mx-auto mb-3" />
                <h3 className="font-display text-2xl text-[#F3E5AB]">
                  The Secret Vault Is Unlocked
                </h3>
                <p className="mt-2 text-sm text-[#B8B0A2]">
                  Waiting for the Host to reveal the first Secret Santa pair...
                </p>
              </div>
            )}
          </AnimatePresence>

          {/* Previously Revealed Pairs Wall */}
          {revealedPairs.length > 0 && (
            <div className="dossier-card rounded-3xl p-5 md:p-6">
              <div className="flex items-center justify-between mb-4">
                <h4 className="font-display text-sm md:text-base uppercase tracking-widest text-[#D4AF37]">
                  Declassified Secret Santa Matches ({revealedPairs.length}/{totalAssignments || revealedPairs.length})
                </h4>
                {stage === 'complete' && (
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-400/40 px-3 py-1 text-xs font-mono text-emerald-300">
                    MERRY CHRISTMAS 2026
                  </span>
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {revealedPairs.map((pair) => (
                  <div
                    key={pair._id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-[#D4AF37]/20 bg-black/35 px-3 py-2.5"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ParticipantAvatar
                        participant={{ realName: pair.santaName, photoUrl: pair.santaPhotoUrl }}
                        size="xs"
                        ring="gold"
                      />
                      <span className="truncate text-sm font-semibold text-[#F3E5AB]">{pair.santaName}</span>
                    </div>
                    <ArrowRight className="h-4 w-4 text-[#B91C1C] shrink-0" />
                    <div className="flex items-center gap-2 min-w-0 justify-end">
                      <span className="truncate text-sm font-medium text-[#F4EFE6]">{pair.recipientName}</span>
                      <ParticipantAvatar
                        participant={{ realName: pair.recipientName, photoUrl: pair.recipientPhotoUrl }}
                        size="xs"
                        ring="emerald"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
