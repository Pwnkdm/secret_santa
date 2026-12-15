'use client';

import { Award, Crown, Shield } from 'lucide-react';
import { motion } from 'framer-motion';
import { ParticipantAvatar } from './ParticipantAvatar';

export function Leaderboard({ leaderboard = [], highlightParticipantId = null, maxItems = 20, compact = false }) {
  const list = leaderboard.slice(0, maxItems);

  if (!list.length) {
    return (
      <div className="dossier-card rounded-2xl p-6 text-center text-sm text-[#B8B0A2]">
        No detectives on the board yet.
      </div>
    );
  }

  return (
    <div className="space-y-2.5">
      {list.map((agent, index) => {
        const isMe = highlightParticipantId && agent._id === highlightParticipantId;
        const rank = index + 1;
        const rankStyle =
          rank === 1
            ? 'border-[#D4AF37]/70 bg-gradient-to-r from-[#2B220B]/80 via-[#0E271D]/90 to-[#091B14]/90'
            : rank === 2
              ? 'border-slate-300/40 bg-[#0C241B]/85'
              : rank === 3
                ? 'border-amber-700/50 bg-[#0C241B]/85'
                : 'border-[#D4AF37]/15 bg-[#081A13]/80';

        return (
          <motion.div
            key={agent._id}
            layout
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.25, delay: Math.min(index * 0.03, 0.3) }}
            className={`flex items-center justify-between gap-3 rounded-xl border px-3.5 ${
              compact ? 'py-2' : 'py-2.5'
            } ${rankStyle} ${isMe ? 'ring-2 ring-[#D4AF37]' : ''}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-7 flex justify-center shrink-0">
                {rank === 1 ? (
                  <Crown className="h-5 w-5 text-[#F3E5AB] drop-shadow-[0_0_8px_rgba(212,175,55,0.6)]" />
                ) : rank === 2 ? (
                  <Award className="h-5 w-5 text-slate-300" />
                ) : rank === 3 ? (
                  <Award className="h-5 w-5 text-amber-500" />
                ) : (
                  <span className="font-mono text-sm font-bold text-[#B8B0A2]">#{rank}</span>
                )}
              </div>

              <ParticipantAvatar
                participant={agent}
                size={compact ? 'xs' : 'sm'}
                ring={rank === 1 ? 'gold' : 'emerald'}
              />

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <p className="truncate font-semibold text-[#F4EFE6] text-sm md:text-base">
                    {agent.codename || agent.realName}
                  </p>
                  {isMe && (
                    <span className="rounded bg-[#D4AF37]/20 px-1.5 py-0.5 text-[10px] font-mono uppercase text-[#F3E5AB]">
                      You
                    </span>
                  )}
                </div>
                <p className="truncate text-xs text-[#B8B0A2]">
                  {agent.codename ? agent.realName : 'Undercover Agent'}
                  {agent.correctGuesses > 0 ? ` • ${agent.correctGuesses} solved` : ''}
                </p>
              </div>
            </div>

            <div className="text-right shrink-0">
              <div className="flex items-center gap-1.5 justify-end">
                <Shield className="h-3.5 w-3.5 text-[#D4AF37]" />
                <span className="font-mono text-base md:text-lg font-bold text-[#F3E5AB] tabular-nums">
                  {agent.score}
                </span>
              </div>
              {agent.lastScoreDelta > 0 && (
                <span className="text-[10px] font-mono text-emerald-400">+{agent.lastScoreDelta} last</span>
              )}
            </div>
          </motion.div>
        );
      })}
    </div>
  );
}
