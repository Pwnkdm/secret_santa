'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { QRCodeSVG } from 'qrcode.react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Maximize2,
  Minimize2,
  Lightbulb,
  Sparkles,
  CheckCircle2,
  Users,
  Home,
  ArrowRight,
  Lock,
} from 'lucide-react';
import { api } from '../../utils/api';
import { createRoomSocket } from '../../utils/socket';
import { soundEngine } from '../../utils/sound';
import { SnowfallOverlay } from '../common/SnowfallOverlay';
import { SoundToggle } from '../common/SoundToggle';
import { ParticipantAvatar } from '../common/ParticipantAvatar';
import { CountdownTimer } from '../common/CountdownTimer';
import { Leaderboard } from '../common/Leaderboard';
import { ClassifiedStamp, WaxSealBadge } from '../common/WaxSealBadge';
import { GAMES, CLUE_TYPE_LABELS } from '../games/GameMetadata';
import { OFFICIAL_PARTICIPANT_COUNT } from '../../data/participants';
import { SuspectBoardView } from '../games/SuspectBoardView';
import { RedEnvelopeAnimation } from '../games/RedEnvelopeAnimation';
import { FinalVerdictView } from '../games/FinalVerdictView';
import { useCountdown } from '../../hooks/useCountdown';

export function ProjectorInterface() {
  const { roomCode: paramCode } = useParams();
  const router = useRouter();

  const [codeInput, setCodeInput] = useState((paramCode || '').toUpperCase());
  const [state, setState] = useState(null);
  const [origin, setOrigin] = useState('');
  const [error, setError] = useState('');
  const [isFullscreen, setIsFullscreen] = useState(false);

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);

  const prevPhaseRef = useRef(null);
  const prevItemRef = useRef(null);

  const activeCode = (paramCode || '').toUpperCase().trim();

  useEffect(() => {
    if (!activeCode) return;
    let active = true;
    setError('');
    const fetchState = () => {
      api
        .getRoomState(activeCode)
        .then((s) => {
          if (active) setState(s);
        })
        .catch((err) => {
          if (active) setError(err.message);
        });
    };
    fetchState();

    const socket = createRoomSocket();
    socket.on('connect', () => {
      socket.emit('room:subscribe', { roomCode: activeCode, role: 'projector' });
    });
    socket.on('room:state', (nextState) => {
      if (active) setState(nextState);
    });
    socket.on('room:error', (payload) => {
      if (active) setError(payload?.error || 'Room error');
    });

    const fallbackInterval = setInterval(() => {
      if (!socket.connected) fetchState();
    }, 4000);

    return () => {
      active = false;
      clearInterval(fallbackInterval);
      socket.disconnect();
    };
  }, [activeCode]);

  // Play sound effects on phase transitions
  useEffect(() => {
    const phase = state?.room?.gameState?.phase;
    const game = state?.room?.currentGame;
    const itemId = state?.room?.gameState?.activeItemId;

    if (prevPhaseRef.current && prevPhaseRef.current !== phase) {
      if (phase === 'locked') soundEngine.lock();
      if (phase === 'revealing') {
        if (game === 5) soundEngine.envelopeOpen();
        else soundEngine.reveal();
      }
      if (phase === 'completed' && game === 1) {
        soundEngine.fanfare();
      }
    } else if (game === 5 && itemId && prevItemRef.current !== itemId) {
      soundEngine.envelopeOpen();
    }

    prevPhaseRef.current = phase;
    prevItemRef.current = itemId;
  }, [state?.room?.gameState?.phase, state?.room?.currentGame, state?.room?.gameState?.activeItemId]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
      setIsFullscreen(true);
    } else {
      document.exitFullscreen?.().catch(() => {});
      setIsFullscreen(false);
    }
  };

  const { remainingSec: countdownRemaining } = useCountdown(state?.room, { playTicks: true });

  // Code entry screen
  if (!activeCode) {
    return (
      <div className="bg-mystery-radial relative min-h-screen flex items-center justify-center p-6">
        <SnowfallOverlay density={24} />
        <div className="relative z-10 dossier-card w-full max-w-md rounded-3xl p-8 text-center space-y-5">
          <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#B8B0A2] hover:text-[#F3E5AB]">
            <Home className="h-3.5 w-3.5" /> Back to Home
          </Link>
          <WaxSealBadge label="26" size="lg" className="mx-auto" />
          <h1 className="font-display text-3xl font-bold gold-shimmer-text">Projector Mode</h1>
          <p className="text-xs text-[#B8B0A2]">
            Enter your Case Room Code to launch the synchronized cinema display.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              if (codeInput.trim()) router.push(`/projector/${codeInput.trim().toUpperCase()}`);
            }}
            className="flex gap-2"
          >
            <input
              type="text"
              value={codeInput}
              onChange={(e) => setCodeInput(e.target.value.toUpperCase())}
              placeholder="ROOM CODE"
              className="flex-1 rounded-xl border border-[#D4AF37]/35 bg-black/50 px-4 py-3 text-center font-mono text-lg font-bold uppercase tracking-widest text-[#F3E5AB]"
              required
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1.5 rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-bold text-[#071510] cursor-pointer"
            >
              Launch <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-mystery-radial min-h-screen flex items-center justify-center p-6 text-center">
        <div className="dossier-card rounded-3xl p-8 max-w-md space-y-4">
          <h2 className="font-display text-2xl text-red-300">{error}</h2>
          <Link
            href="/projector"
            className="inline-block rounded-xl bg-[#D4AF37] px-5 py-2.5 text-sm font-bold text-[#071510]"
          >
            Enter Another Code
          </Link>
        </div>
      </div>
    );
  }

  const room = state?.room;
  const participants = state?.participants || [];
  const leaderboard = state?.leaderboard || [];
  const facts = state?.facts || [];
  const clues = state?.clues || [];
  const envelopes = state?.envelopes || [];
  const activeStats = state?.activeRoundStats || {};
  const currentGame = room?.currentGame || 1;
  const phase = room?.gameState?.phase || 'idle';
  const gameMeta = GAMES.find((g) => g.number === currentGame) || GAMES[0];
  const joinUrl = origin ? `${origin}/play/${activeCode}` : `/play/${activeCode}`;

  const activeFact = facts.find((f) => f._id === room?.gameState?.activeItemId);
  const activeClue = clues.find((c) => c._id === room?.gameState?.activeItemId);
  const activeEnvelope = envelopes.find((e) => e._id === room?.gameState?.activeItemId);
  const activePerformer = participants.find((p) => p._id === room?.gameState?.selectedPerformerId);

  return (
    <div className="bg-mystery-radial relative min-h-screen text-[#F4EFE6] flex flex-col">
      <SnowfallOverlay density={30} />

      {/* Cinema Header */}
      <header className="relative z-20 flex items-center justify-between border-b border-[#D4AF37]/20 bg-black/40 px-6 py-4 backdrop-blur-md">
        <div className="flex items-center gap-4">
          <WaxSealBadge label="26" size="sm" />
          <div>
            <h1 className="font-display text-lg md:text-2xl font-bold gold-shimmer-text tracking-wider">
              {room?.title || 'THE SECRET FILES 2026'}
            </h1>
            <p className="text-xs font-serif italic text-[#B8B0A2]">
              Everyone has a secret. Everyone is a suspect.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden md:flex items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#0C241B]/90 px-4 py-1.5">
            <span className="font-mono text-xs font-bold tracking-widest text-[#F3E5AB]">
              {OFFICIAL_PARTICIPANT_COUNT} DETECTIVES
            </span>
          </div>
          <div className="hidden sm:flex items-center gap-2 rounded-full border border-[#D4AF37]/35 bg-[#0C241B]/90 px-4 py-1.5">
            <span className="text-[11px] font-mono uppercase text-[#B8B0A2]">Case Code</span>
            <span className="font-mono text-base font-bold tracking-widest text-[#F3E5AB]">
              {activeCode}
            </span>
          </div>
          <SoundToggle />
          <button
            type="button"
            onClick={toggleFullscreen}
            title="Toggle Fullscreen"
            className="rounded-full border border-[#D4AF37]/30 bg-[#0A2018] p-2 text-[#F3E5AB] hover:border-[#D4AF37] cursor-pointer"
          >
            {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
          </button>
        </div>
      </header>

      {/* Main Stage */}
      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-6 py-6 flex flex-col gap-6">
        {/* Round Title Bar */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-3">
              <ClassifiedStamp text={`ROUND 0${currentGame}`} />
              <span className="font-mono text-xs uppercase tracking-widest text-[#D4AF37]">
                {room?.status === 'paused' ? 'PAUSED' : phase}
              </span>
            </div>
            <h2 className="mt-1 font-display text-2xl md:text-4xl font-bold text-[#F4EFE6]">
              {gameMeta.title}
            </h2>
          </div>

          <div className="w-full sm:w-80">
            <CountdownTimer room={room} playTicks large />
          </div>
        </div>

        {/* GAME 1: THE INVESTIGATION BEGINS */}
        {currentGame === 1 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start flex-1">
            {/* QR Join Panel */}
            <div className="lg:col-span-4 dossier-card rounded-3xl p-6 text-center space-y-4">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#D4AF37]">
                Scan To Join Investigation
              </p>
              <div className="mx-auto inline-block rounded-2xl bg-[#F4EFE6] p-4 shadow-2xl">
                <QRCodeSVG value={joinUrl} size={230} fgColor="#071912" bgColor="#F4EFE6" />
              </div>
              <div>
                <p className="text-xs text-[#B8B0A2]">Or enter room code at /play:</p>
                <p className="mt-1 font-mono text-4xl font-extrabold tracking-[0.25em] text-[#F3E5AB]">
                  {activeCode}
                </p>
              </div>
            </div>

            {/* Live Joining Agents Wall */}
            <div className="lg:col-span-8 dossier-card rounded-3xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-display text-xl font-bold text-[#F3E5AB] flex items-center gap-2">
                  <Users className="h-5 w-5 text-[#D4AF37]" />
                  {OFFICIAL_PARTICIPANT_COUNT} DETECTIVES — Checked In (
                  {participants.filter((p) => p.joined).length} / {OFFICIAL_PARTICIPANT_COUNT})
                </h3>
                {phase === 'completed' && (
                  <span className="rounded-full bg-emerald-500/20 border border-emerald-400/50 px-4 py-1 text-xs font-mono font-bold text-emerald-300">
                    INVESTIGATION OPEN!
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {participants.map((p, idx) => (
                  <motion.div
                    key={p._id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: Math.min(idx * 0.04, 0.4) }}
                    className={`rounded-2xl border p-3 flex flex-col items-center text-center transition ${
                      p.joined
                        ? 'border-[#D4AF37]/60 bg-[#0F2C21]/85 shadow-lg'
                        : 'border-white/10 bg-black/35 opacity-55'
                    }`}
                  >
                    <ParticipantAvatar participant={p} size="lg" showOnline ring={p.joined ? 'gold' : 'emerald'} />
                    <p className="mt-2.5 truncate w-full font-semibold text-sm text-[#F4EFE6]">
                      {p.realName}
                    </p>
                    <p className="truncate w-full text-xs font-mono text-[#D4AF37]">
                      {p.codename || (p.joined ? 'Agent Active' : 'Awaiting Scan')}
                    </p>
                  </motion.div>
                ))}
              </div>
            </div>

            {/* Dramatic Countdown Overlay */}
            <AnimatePresence>
              {phase === 'countdown' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#050807]/92 backdrop-blur-md text-center p-6"
                >
                  <p className="font-mono text-sm uppercase tracking-[0.35em] text-[#D4AF37] mb-4">
                    Initializing The Secret Files 2026
                  </p>
                  <motion.div
                    key={countdownRemaining}
                    initial={{ scale: 1.5, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    className="font-display text-9xl font-extrabold gold-shimmer-text"
                  >
                    {countdownRemaining > 0 ? countdownRemaining : 'GO!'}
                  </motion.div>
                  <p className="mt-6 font-serif italic text-2xl text-[#F4EFE6]/85">
                    Everyone has a secret. Everyone is a suspect.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* GAME 2: THE ANONYMOUS WITNESS */}
        {currentGame === 2 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8 space-y-6">
              {!activeFact ? (
                <div className="dossier-card rounded-3xl p-12 text-center">
                  <Sparkles className="h-12 w-12 text-[#D4AF37] mx-auto mb-3" />
                  <h3 className="font-display text-3xl text-[#F3E5AB]">
                    Prepare Your Deductions
                  </h3>
                  <p className="mt-2 text-[#B8B0A2]">
                    Waiting for the Host to present the next anonymous witness confession.
                  </p>
                </div>
              ) : (
                <motion.div
                  key={activeFact._id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="dossier-card rounded-3xl p-8 md:p-12 text-center space-y-6"
                >
                  <div className="flex items-center justify-center gap-3">
                    <ClassifiedStamp text="ANONYMOUS WITNESS FILE" />
                    <span className="rounded-full bg-[#0F2C21] border border-[#D4AF37]/40 px-3 py-1 font-mono text-xs text-[#F3E5AB]">
                      {activeFact.points} PTS
                    </span>
                  </div>

                  <p className="font-serif text-3xl md:text-4xl leading-snug text-[#F4EFE6]">
                    “{activeFact.factText}”
                  </p>

                  {!activeFact.revealed ? (
                    <div className="pt-4 flex items-center justify-center gap-3 text-sm font-mono text-[#D4AF37]">
                      <Lock className="h-4 w-4 text-[#B91C1C]" />
                      <span>
                        {activeStats.submittedCount || 0} /{' '}
                        {activeStats.totalJoined || participants.length} Detectives Have Guessed
                      </span>
                    </div>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.9 }}
                      animate={{ opacity: 1, scale: 1 }}
                      transition={{ type: 'spring', stiffness: 200 }}
                      className="mt-4 rounded-3xl border-2 border-[#D4AF37] bg-gradient-to-b from-[#113326] to-[#071912] p-6 md:p-8 inline-flex flex-col items-center gap-3 shadow-[0_0_50px_rgba(212,175,55,0.28)]"
                    >
                      <span className="font-mono text-xs uppercase tracking-[0.28em] text-[#D4AF37]">
                        Witness Identified
                      </span>
                      <ParticipantAvatar
                        participant={{
                          officialId: activeFact.ownerOfficialId,
                          realName: activeFact.ownerName,
                          photoUrl: activeFact.ownerPhotoUrl,
                        }}
                        size="2xl"
                        ring="gold"
                      />
                      <h3 className="font-display text-3xl md:text-4xl font-bold text-[#F3E5AB]">
                        {activeFact.ownerName}
                      </h3>
                      <p className="text-sm text-emerald-300 font-semibold">
                        {activeStats.correctCount || 0} detective(s) guessed correctly!
                      </p>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </div>

            <div className="lg:col-span-4 space-y-3">
              <h3 className="font-display text-lg font-bold text-[#F3E5AB]">Live Standings</h3>
              <Leaderboard leaderboard={leaderboard} maxItems={8} compact />
            </div>
          </div>
        )}

        {/* GAME 3: DECODE THE CHRISTMAS CLUES */}
        {currentGame === 3 && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-8">
              {!activeClue ? (
                <div className="dossier-card rounded-3xl p-12 text-center">
                  <h3 className="font-display text-3xl text-[#F3E5AB]">Cipher Deck Ready</h3>
                  <p className="mt-2 text-[#B8B0A2]">
                    Waiting for the Host to project the next Christmas mystery puzzle.
                  </p>
                </div>
              ) : (
                <motion.div
                  key={activeClue._id}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="dossier-card rounded-3xl p-8 md:p-12 text-center space-y-6"
                >
                  <div className="flex items-center justify-center gap-3">
                    <span className="rounded-full bg-[#991B1B] px-4 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#F3E5AB]">
                      {CLUE_TYPE_LABELS[activeClue.type]}
                    </span>
                    <span className="rounded-full border border-[#D4AF37]/40 bg-black/40 px-4 py-1 font-mono text-xs text-[#F3E5AB]">
                      {activeClue.points} PTS
                    </span>
                  </div>

                  <p className="font-serif text-3xl md:text-5xl whitespace-pre-line leading-snug text-[#F4EFE6] py-4">
                    {activeClue.prompt}
                  </p>

                  {activeClue.hint && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mx-auto max-w-xl rounded-2xl border border-[#D4AF37]/50 bg-[#2C2006]/70 px-5 py-3 text-base text-[#F3E5AB] flex items-center justify-center gap-2"
                    >
                      <Lightbulb className="h-5 w-5 text-[#D4AF37] shrink-0" />
                      <span>
                        <strong>Hint:</strong> {activeClue.hint}
                      </span>
                    </motion.div>
                  )}

                  {!activeClue.revealed ? (
                    <p className="font-mono text-sm text-[#D4AF37]">
                      {activeStats.submittedCount || 0} answers submitted on mobile devices
                    </p>
                  ) : (
                    <motion.div
                      initial={{ opacity: 0, scale: 0.92 }}
                      animate={{ opacity: 1, scale: 1 }}
                      className="rounded-2xl border-2 border-[#D4AF37] bg-[#0F2C21] p-6 space-y-4"
                    >
                      <div>
                        <p className="font-mono text-xs uppercase tracking-widest text-[#D4AF37]">
                          Decoded Answer
                        </p>
                        <h3 className="font-display text-4xl font-bold text-[#F3E5AB]">
                          {activeClue.answer}
                        </h3>
                      </div>

                      {activeStats.winners?.length > 0 && (
                        <div className="flex flex-wrap justify-center gap-3 pt-2">
                          {activeStats.winners.map((w) => (
                            <div
                              key={w.participantId}
                              className="flex items-center gap-2 rounded-full border border-emerald-400/40 bg-black/40 px-3 py-1.5"
                            >
                              <ParticipantAvatar
                                participant={{
                                  officialId: w.officialId,
                                  realName: w.realName,
                                  photoUrl: w.photoUrl,
                                }}
                                size="xs"
                              />
                              <span className="text-xs font-semibold text-emerald-200">
                                {w.codename || w.realName} +{w.pointsAwarded}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  )}
                </motion.div>
              )}
            </div>

            <div className="lg:col-span-4 space-y-3">
              <h3 className="font-display text-lg font-bold text-[#F3E5AB]">Live Standings</h3>
              <Leaderboard leaderboard={leaderboard} maxItems={8} compact />
            </div>
          </div>
        )}

        {/* GAME 4: THE SUSPECT BOARD */}
        {currentGame === 4 && (
          <SuspectBoardView
            participants={participants}
            recipientIds={state?.suspectBoardRecipientIds || []}
            assignments={state?.assignments || []}
            pairsRevealed={Boolean(room?.gameState?.suspectBoardPairsRevealed)}
            scoredSummary={room?.gameState?.lastScoredSummary}
            submittedCount={activeStats.submittedCount || 0}
            totalAgents={activeStats.totalJoined || participants.length}
            large
          />
        )}

        {/* GAME 5: THE RED ENVELOPE */}
        {currentGame === 5 && (
          <div className="space-y-6">
            <RedEnvelopeAnimation envelope={activeEnvelope} performer={activePerformer} large />

            <div className="grid grid-cols-4 md:grid-cols-8 gap-3">
              {envelopes.map((env) => {
                const isActive = env._id === activeEnvelope?._id;
                return (
                  <div
                    key={env._id}
                    className={`rounded-2xl border p-3 text-center transition ${
                      isActive
                        ? 'border-[#D4AF37] bg-[#661212] scale-105 shadow-lg'
                        : env.opened
                          ? 'border-white/10 bg-black/30 opacity-45'
                          : 'border-[#B91C1C]/50 bg-[#3B0B0B]/60'
                    }`}
                  >
                    <WaxSealBadge label={env.label?.replace('SEAL ', '') || '★'} size="sm" className="mx-auto mb-1.5" />
                    <p className="font-mono text-[10px] text-[#F3E5AB] truncate">{env.label}</p>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* GAME 6: THE FINAL VERDICT */}
        {currentGame === 6 && (
          <FinalVerdictView
            room={room}
            leaderboard={leaderboard}
            assignments={state?.assignments || []}
            totalAssignments={state?.assignmentCount || 0}
            large
          />
        )}
      </main>
    </div>
  );
}
