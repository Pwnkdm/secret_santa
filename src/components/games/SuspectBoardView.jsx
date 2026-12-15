'use client';

import { motion } from 'framer-motion';
import { Lock, CheckCircle2, Eye, Pin } from 'lucide-react';
import { ParticipantAvatar } from '../common/ParticipantAvatar';
import { ClassifiedStamp } from '../common/WaxSealBadge';
import { resolveParticipantImage } from '../../data/participants';

export function SuspectBoardView({
  participants = [],
  recipientIds = [],
  assignments = [],
  pairsRevealed = false,
  scoredSummary = null,
  submittedCount = 0,
  totalAgents = 0,
  large = false,
}) {
  const byId = new Map(participants.map((p) => [p._id, p]));
  const targets =
    recipientIds.length > 0
      ? recipientIds.map((id) => byId.get(id)).filter(Boolean)
      : participants;

  const assignmentByRecipient = new Map(
    assignments.map((a) => [a.recipientParticipantId, a])
  );

  return (
    <div className="bg-corkboard relative rounded-3xl border border-[#D4AF37]/30 p-5 md:p-8 shadow-2xl overflow-hidden">
      {/* Decorative red yarn lines SVG */}
      <svg
        className="pointer-events-none absolute inset-0 h-full w-full opacity-25"
        preserveAspectRatio="none"
      >
        <line x1="10%" y1="15%" x2="45%" y2="55%" stroke="#B91C1C" strokeWidth="1.5" strokeDasharray="5 5" />
        <line x1="45%" y1="55%" x2="85%" y2="25%" stroke="#B91C1C" strokeWidth="1.5" strokeDasharray="5 5" />
        <line x1="22%" y1="80%" x2="72%" y2="68%" stroke="#D4AF37" strokeWidth="1" strokeDasharray="4 6" />
      </svg>

      <div className="relative z-10 flex flex-wrap items-center justify-between gap-4 mb-6">
        <div>
          <ClassifiedStamp text="EVIDENCE WALL • CASE #04" className="mb-2" />
          <h3 className={`font-display font-bold text-[#F3E5AB] ${large ? 'text-2xl md:text-3xl' : 'text-xl'}`}>
            The Suspect Board
          </h3>
          <p className="text-xs md:text-sm text-[#B8B0A2]">
            Match each colleague to their suspected Secret Santa on your mobile device.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="rounded-xl border border-[#D4AF37]/30 bg-black/50 px-4 py-2 text-right">
            <p className="text-[10px] font-mono uppercase tracking-widest text-[#B8B0A2]">Dossiers Filed</p>
            <p className="font-mono text-lg font-bold text-[#F3E5AB]">
              {submittedCount} / {totalAgents || participants.length}
            </p>
          </div>
        </div>
      </div>

      {scoredSummary && !pairsRevealed && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="relative z-10 mb-6 rounded-2xl border border-[#D4AF37]/50 bg-[#0C241B]/90 p-4 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-6 w-6 text-emerald-400 shrink-0" />
            <div>
              <p className="font-display text-sm md:text-base font-bold text-[#F3E5AB]">
                Predictions Scored — True Pairs Remain Classified Until The Final Verdict!
              </p>
              <p className="text-xs text-[#B8B0A2]">
                {scoredSummary.totalSubmissions} suspect boards evaluated across {scoredSummary.totalPairs} Secret Santa pairs.
              </p>
            </div>
          </div>
          {scoredSummary.bestAgent && (
            <div className="flex items-center gap-3 rounded-xl border border-[#D4AF37]/40 bg-black/40 px-3.5 py-2">
              <ParticipantAvatar participant={scoredSummary.bestAgent} size="sm" ring="gold" />
              <div>
                <p className="text-[10px] font-mono uppercase text-[#D4AF37]">Top Suspect Hunter</p>
                <p className="text-sm font-bold text-[#F4EFE6]">
                  {scoredSummary.bestAgent.codename || scoredSummary.bestAgent.realName} ({scoredSummary.bestAgent.correctCount} matches)
                </p>
              </div>
            </div>
          )}
        </motion.div>
      )}

      {/* Polaroid Evidence Cards */}
      <div className="relative z-10 grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-4">
        {targets.map((person, idx) => {
          const revealedPair = pairsRevealed ? assignmentByRecipient.get(person._id) : null;
          const tilt = idx % 3 === 0 ? '-rotate-1' : idx % 3 === 1 ? 'rotate-1' : 'rotate-0';

          return (
            <motion.div
              key={person._id}
              initial={{ opacity: 0, scale: 0.92 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: Math.min(idx * 0.03, 0.4) }}
              className={`group relative rounded-xl border border-[#D4AF37]/25 bg-[#191612]/95 p-3 shadow-xl ${tilt} hover:rotate-0 transition-transform`}
            >
              {/* Red pushpin */}
              <div className="absolute -top-2 left-1/2 -translate-x-1/2 flex h-5 w-5 items-center justify-center rounded-full bg-[#B91C1C] shadow-md border border-red-300/40">
                <Pin className="h-2.5 w-2.5 text-[#F4EFE6]" />
              </div>

              <div className="mt-1 aspect-square w-full overflow-hidden rounded-lg bg-[#091510] border border-white/10">
                {resolveParticipantImage(person) ? (
                  <img
                    src={resolveParticipantImage(person)}
                    alt={person.realName}
                    className="h-full w-full object-cover object-top"
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center">
                    <ParticipantAvatar participant={person} size="lg" />
                  </div>
                )}
              </div>

              <div className="mt-2.5 text-center">
                <p className="truncate font-semibold text-sm text-[#F4EFE6]">{person.realName}</p>
                {person.codename && (
                  <p className="truncate text-[11px] font-mono text-[#D4AF37]">{person.codename}</p>
                )}
              </div>

              <div className="mt-2 border-t border-white/10 pt-2 text-center">
                {revealedPair ? (
                  <div className="flex items-center justify-center gap-1.5 text-xs text-emerald-300 font-semibold">
                    <Eye className="h-3.5 w-3.5" />
                    <span className="truncate">Santa: {revealedPair.santaName}</span>
                  </div>
                ) : (
                  <div className="flex items-center justify-center gap-1 text-[10px] font-mono uppercase tracking-wider text-[#B8B0A2]">
                    <Lock className="h-3 w-3 text-[#B91C1C]" />
                    <span>Santa Classified</span>
                  </div>
                )}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
