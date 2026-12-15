'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Search,
  Trophy,
  UserCheck,
  Send,
  CheckCircle2,
  Lock,
  Lightbulb,
  Sparkles,
  Home,
  LogOut,
  X,
  BookOpen,
} from 'lucide-react';
import { api } from '../../utils/api';
import { createRoomSocket } from '../../utils/socket';
import { soundEngine } from '../../utils/sound';
import { SnowfallOverlay } from '../common/SnowfallOverlay';
import { SoundToggle } from '../common/SoundToggle';
import { ParticipantAvatar } from '../common/ParticipantAvatar';
import { CountdownTimer } from '../common/CountdownTimer';
import { Leaderboard } from '../common/Leaderboard';
import { GAMES, CLUE_TYPE_LABELS } from '../games/GameMetadata';
import { OFFICIAL_PARTICIPANT_COUNT } from '../../data/participants';
import { RedEnvelopeAnimation } from '../games/RedEnvelopeAnimation';
import { FinalVerdictView } from '../games/FinalVerdictView';

const PLAYER_STORAGE_KEY = 'sf26_player_session';

export function PlayerInterface() {
  const { roomCode: paramCode } = useParams();
  const router = useRouter();

  const [session, setSession] = useState(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(PLAYER_STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : null;
      if (parsed && (!paramCode || parsed.roomCode === String(paramCode).toUpperCase())) {
        setSession(parsed);
      }
    } catch {
      // ignore storage errors
    }
  }, [paramCode]);

  const [roomCodeInput, setRoomCodeInput] = useState((paramCode || '').toUpperCase());
  const [publicRoom, setPublicRoom] = useState(null);
  const [selectedRosterId, setSelectedRosterId] = useState('');
  const [codename, setCodename] = useState('');
  const [joinError, setJoinError] = useState('');
  const [joining, setJoining] = useState(false);

  const [state, setState] = useState(null);
  const [tab, setTab] = useState('play');
  const [clueInput, setClueInput] = useState('');
  const [predictionsMap, setPredictionsMap] = useState({});
  const [pickerRecipientId, setPickerRecipientId] = useState(null);
  const [submitFeedback, setSubmitFeedback] = useState('');
  const [submitError, setSubmitError] = useState('');

  // Load public roster if roomCode in URL
  useEffect(() => {
    if (session) return;
    const code = (paramCode || '').toUpperCase().trim();
    if (!code) return;
    setRoomCodeInput(code);
    api
      .getPublicRoom(code)
      .then((data) => {
        setPublicRoom(data);
        setJoinError('');
      })
      .catch((err) => setJoinError(err.message));
  }, [paramCode, session]);

  // Connect player socket & fetch state
  useEffect(() => {
    if (!session?.roomCode || !session?.playerToken) return;
    let active = true;
    const fetchState = () => {
      api
        .getRoomState(session.roomCode, session.playerToken)
        .then((s) => {
          if (active) setState(s);
        })
        .catch((err) => console.error(err));
    };
    fetchState();

    const socket = createRoomSocket();
    socket.on('connect', () => {
      socket.emit('room:subscribe', {
        roomCode: session.roomCode,
        role: 'player',
        token: session.playerToken,
      });
    });
    socket.on('room:state', (nextState) => {
      if (active) setState(nextState);
    });

    const fallbackInterval = setInterval(() => {
      if (!socket.connected) fetchState();
    }, 4000);

    return () => {
      active = false;
      clearInterval(fallbackInterval);
      socket.disconnect();
    };
  }, [session?.roomCode, session?.playerToken]);

  // Sync saved predictions from server & local draft per room/player (refresh-safe)
  const draftStorageKey =
    session?.roomCode && session?.participantId
      ? `sf26_suspect_draft_${session.roomCode}_${session.participantId}`
      : null;

  useEffect(() => {
    if (!draftStorageKey) return;
    try {
      const savedDraft = localStorage.getItem(draftStorageKey);
      if (savedDraft) {
        const parsed = JSON.parse(savedDraft);
        if (parsed && typeof parsed === 'object') {
          setPredictionsMap((prev) => (Object.keys(prev).length ? prev : parsed));
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [draftStorageKey]);

  useEffect(() => {
    const sub = state?.mySubmissions?.find((s) => s.roundKey === 'suspect-board');
    if (sub?.predictions?.length) {
      const next = {};
      sub.predictions.forEach((p) => {
        next[p.recipientId] = p.predictedSantaId;
      });
      setPredictionsMap((prev) => (Object.keys(prev).length ? prev : next));
    }
  }, [state?.mySubmissions]);

  const updatePredictionsMap = (updater) => {
    setPredictionsMap((prev) => {
      const next = typeof updater === 'function' ? updater(prev) : updater;
      if (draftStorageKey) {
        try {
          localStorage.setItem(draftStorageKey, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
      }
      return next;
    });
  };

  // Clear per-round feedback when active item changes
  useEffect(() => {
    setSubmitFeedback('');
    setSubmitError('');
    setClueInput('');
  }, [state?.room?.currentGame, state?.room?.gameState?.activeItemId]);

  const handleLookupRoom = async (e) => {
    e.preventDefault();
    const code = roomCodeInput.trim().toUpperCase();
    if (!code) return;
    setJoinError('');
    try {
      const data = await api.getPublicRoom(code);
      setPublicRoom(data);
      router.replace(`/play/${code}`);
    } catch (err) {
      setJoinError(err.message);
      setPublicRoom(null);
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    const code = (publicRoom?.room?.code || roomCodeInput).trim().toUpperCase();
    if (!code || !selectedRosterId) {
      setJoinError('Please select your profile from the 14 official detectives.');
      return;
    }
    setJoining(true);
    setJoinError('');
    try {
      const data = await api.joinRoom(code, {
        participantId: selectedRosterId,
        codename: codename.trim(),
      });
      const nextSession = {
        roomCode: code,
        playerToken: data.playerToken,
        playerSecret: data.playerSecret,
        participantId: data.participantId,
      };
      localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      setState(data.state);
      soundEngine.success();
    } catch (err) {
      setJoinError(err.message);
    } finally {
      setJoining(false);
    }
  };

  const handleLeaveRoom = () => {
    localStorage.removeItem(PLAYER_STORAGE_KEY);
    setSession(null);
    setState(null);
  };

  // JOIN SCREEN
  if (!session) {
    const roster = publicRoom?.participants || [];
    return (
      <div className="bg-mystery-radial relative min-h-screen px-4 py-8 flex flex-col items-center justify-center">
        <SnowfallOverlay density={18} />
        <div className="relative z-10 w-full max-w-lg dossier-card rounded-3xl p-6 md:p-8 space-y-5">
          <div className="flex items-center justify-between">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#B8B0A2] hover:text-[#F3E5AB]">
              <Home className="h-3.5 w-3.5" /> Home
            </Link>
            <div className="flex items-center gap-2">
              <Link
                href="/how-to-play"
                className="inline-flex items-center gap-1 rounded-full border border-[#D4AF37]/30 bg-[#0A2018] px-2.5 py-1 text-[11px] font-medium text-[#F3E5AB] hover:border-[#D4AF37] transition"
              >
                <BookOpen className="h-3 w-3 text-[#D4AF37]" />
                <span>Player Guide</span>
              </Link>
              <SoundToggle />
            </div>
          </div>

          <div className="text-center">
            <p className="text-[11px] font-mono uppercase tracking-[0.25em] text-[#D4AF37]">
              THE SECRET FILES 2026 • {OFFICIAL_PARTICIPANT_COUNT} DETECTIVES
            </p>
            <h1 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F3E5AB]">
              Detective Check-In
            </h1>
            <p className="mt-1 text-xs text-[#B8B0A2]">
              Select your official detective profile and enter your codename.
            </p>
          </div>

          {joinError && (
            <div className="rounded-xl border border-red-500/50 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
              {joinError}
            </div>
          )}

          {!publicRoom ? (
            <form onSubmit={handleLookupRoom} className="space-y-3">
              <label className="block text-xs font-mono uppercase tracking-wider text-[#B8B0A2]">
                Case Room Code
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={roomCodeInput}
                  onChange={(e) => setRoomCodeInput(e.target.value.toUpperCase())}
                  placeholder="e.g. XMAS26"
                  className="flex-1 rounded-xl border border-[#D4AF37]/30 bg-black/50 px-4 py-3 text-center font-mono text-lg font-bold uppercase tracking-widest text-[#F3E5AB] focus:border-[#D4AF37] focus:outline-none"
                  required
                />
                <button
                  type="submit"
                  className="rounded-xl bg-[#D4AF37] px-5 py-3 text-sm font-bold text-[#071510] cursor-pointer"
                >
                  Find Case
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleJoinSubmit} className="space-y-5">
              <div className="flex items-center justify-between rounded-xl border border-[#D4AF37]/25 bg-black/40 px-4 py-2.5">
                <div>
                  <p className="text-[10px] font-mono uppercase text-[#B8B0A2]">Connected Case</p>
                  <p className="font-display text-sm font-bold text-[#F3E5AB]">
                    {publicRoom.room.title} ({publicRoom.room.code})
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setPublicRoom(null)}
                  className="text-xs text-[#D4AF37] underline cursor-pointer"
                >
                  Change
                </button>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-xs font-mono uppercase tracking-wider text-[#B8B0A2]">
                    Select Your Official Profile *
                  </label>
                  <span className="text-[10px] font-mono text-[#D4AF37]">
                    {OFFICIAL_PARTICIPANT_COUNT} DETECTIVES
                  </span>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 max-h-64 overflow-y-auto pr-1">
                  {roster.map((p) => {
                    const picked = selectedRosterId === p._id;
                    const alreadyJoined = Boolean(p.joined);
                    return (
                      <button
                        key={p._id}
                        type="button"
                        disabled={alreadyJoined}
                        onClick={() => {
                          setSelectedRosterId(p._id);
                          if (p.codename && !codename) setCodename(p.codename);
                        }}
                        className={`rounded-xl border p-2.5 flex flex-col items-center text-center transition ${
                          alreadyJoined
                            ? 'border-emerald-500/25 bg-black/25 opacity-55 cursor-not-allowed'
                            : picked
                              ? 'border-[#D4AF37] bg-[#0F2C21] ring-2 ring-[#D4AF37]/50 cursor-pointer'
                              : 'border-white/10 bg-black/35 hover:border-[#D4AF37]/40 cursor-pointer'
                        }`}
                      >
                        <ParticipantAvatar participant={p} size="md" />
                        <p className="mt-2 truncate w-full text-xs font-semibold text-[#F4EFE6]">
                          {p.realName}
                        </p>
                        {alreadyJoined && (
                          <span className="text-[10px] font-mono text-emerald-400">Checked In</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#B8B0A2] mb-1">
                  Choose Detective Codename *
                </label>
                <input
                  type="text"
                  value={codename}
                  onChange={(e) => setCodename(e.target.value)}
                  placeholder="e.g. Agent Mistletoe, Inspector Frost"
                  required
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-black/45 px-3.5 py-2.5 text-sm text-[#F3E5AB] focus:border-[#D4AF37] focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={joining || !selectedRosterId}
                className="w-full rounded-xl bg-gradient-to-r from-[#991B1B] to-[#B91C1C] py-3.5 text-sm font-bold text-[#F4EFE6] shadow-lg hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {joining ? 'Entering Investigation...' : 'Accept Case & Enter'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  // PLAYER ACTIVE DASHBOARD
  const room = state?.room;
  const me = state?.me;
  const participants = state?.participants || [];
  const leaderboard = state?.leaderboard || [];
  const facts = state?.facts || [];
  const clues = state?.clues || [];
  const envelopes = state?.envelopes || [];
  const mySubmissions = state?.mySubmissions || [];
  const currentGame = room?.currentGame || 1;
  const phase = room?.gameState?.phase || 'idle';
  const myRank = leaderboard.findIndex((p) => p._id === me?._id) + 1;
  const gameMeta = GAMES.find((g) => g.number === currentGame) || GAMES[0];

  const activeFact = facts.find((f) => f._id === room?.gameState?.activeItemId);
  const activeClue = clues.find((c) => c._id === room?.gameState?.activeItemId);
  const activeEnvelope = envelopes.find((e) => e._id === room?.gameState?.activeItemId);
  const activePerformer = participants.find((p) => p._id === room?.gameState?.selectedPerformerId);

  const myFactSubmission = activeFact
    ? mySubmissions.find((s) => s.roundKey === `fact:${activeFact._id}`)
    : null;
  const myClueSubmission = activeClue
    ? mySubmissions.find((s) => s.roundKey === `clue:${activeClue._id}`)
    : null;
  const mySuspectSubmission = mySubmissions.find((s) => s.roundKey === 'suspect-board');

  const handleFactGuess = async (guessedParticipantId) => {
    if (phase !== 'active' || !activeFact) return;
    setSubmitError('');
    setSubmitFeedback('');
    try {
      const { state: next } = await api.submitFactGuess(session.roomCode, session.playerToken, {
        factId: activeFact._id,
        guessedParticipantId,
      });
      setState(next);
      soundEngine.success();
      setSubmitFeedback('Guess locked in! You can change it until time runs out.');
    } catch (err) {
      setSubmitError(err.message);
    }
  };

  const handleClueSubmit = async (e) => {
    e.preventDefault();
    if (!clueInput.trim() || phase !== 'active' || !activeClue) return;
    setSubmitError('');
    setSubmitFeedback('');
    try {
      const { state: next } = await api.submitClueAnswer(session.roomCode, session.playerToken, {
        clueId: activeClue._id,
        textAnswer: clueInput.trim(),
      });
      setState(next);
      soundEngine.success();
      setSubmitFeedback('Decoded answer filed!');
    } catch (err) {
      setSubmitError(err.message);
    }
  };

  const handleSuspectBoardSubmit = async () => {
    const predictions = Object.entries(predictionsMap)
      .filter(([, predictedSantaId]) => Boolean(predictedSantaId))
      .map(([recipientId, predictedSantaId]) => ({ recipientId, predictedSantaId }));
    if (!predictions.length) {
      setSubmitError('Tap at least one colleague to predict their Secret Santa.');
      return;
    }
    setSubmitError('');
    setSubmitFeedback('');
    try {
      const { state: next } = await api.submitSuspectBoard(
        session.roomCode,
        session.playerToken,
        predictions
      );
      setState(next);
      soundEngine.success();
      setSubmitFeedback(`Suspect Board saved (${predictions.length} predictions filed)!`);
    } catch (err) {
      setSubmitError(err.message);
    }
  };

  const recipientTargets =
    state?.suspectBoardRecipientIds?.length > 0
      ? state.suspectBoardRecipientIds
          .map((id) => participants.find((p) => p._id === id))
          .filter(Boolean)
      : participants;

  const participantMap = new Map(participants.map((p) => [p._id, p]));

  return (
    <div className="bg-mystery-radial relative min-h-screen text-[#F4EFE6] pb-20">
      <SnowfallOverlay density={12} />

      {/* Mobile Sticky Agent Header */}
      <header className="sticky top-0 z-30 border-b border-[#D4AF37]/20 bg-[#050807]/92 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <ParticipantAvatar participant={me} size="sm" ring="gold" showOnline />
            <div className="min-w-0">
              <p className="truncate font-display text-sm font-bold text-[#F3E5AB]">
                {me?.codename || me?.realName || 'Detective'}
              </p>
              <p className="truncate text-[11px] text-[#B8B0A2]">
                {me?.realName} • Room {session.roomCode}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="rounded-xl border border-[#D4AF37]/35 bg-[#0C241B] px-2.5 py-1 text-right">
              <p className="text-[9px] font-mono uppercase text-[#B8B0A2]">
                {myRank > 0 ? `Rank #${myRank}` : 'Score'}
              </p>
              <p className="font-mono text-sm font-bold text-[#F3E5AB]">{me?.score || 0} pts</p>
            </div>
            <SoundToggle />
            <button
              type="button"
              onClick={handleLeaveRoom}
              title="Switch Profile / Leave"
              className="rounded-full border border-white/15 p-1.5 text-[#B8B0A2] hover:text-red-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto grid max-w-2xl grid-cols-3 gap-1 px-4 pb-2">
          {[
            { id: 'play', label: 'Active Case', icon: Search },
            { id: 'leaderboard', label: 'Leaderboard', icon: Trophy },
            { id: 'profile', label: 'My Profile', icon: UserCheck },
          ].map((t) => {
            const Icon = t.icon;
            return (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={`inline-flex items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold transition cursor-pointer ${
                  tab === t.id
                    ? 'bg-[#D4AF37] text-[#071510]'
                    : 'bg-black/30 text-[#B8B0A2] hover:text-[#F3E5AB]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {t.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-2xl px-4 pt-5 space-y-4">
        {tab === 'play' && (
          <>
            {/* Active Game Banner */}
            <div className="dossier-card rounded-2xl p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF37]">
                  Round 0{currentGame} of 06
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#F3E5AB]">
                  {room?.status === 'paused' ? 'Paused' : phase}
                </span>
              </div>
              <h1 className="mt-1 font-display text-xl font-bold text-[#F3E5AB]">
                {gameMeta.title}
              </h1>
              <p className="text-xs text-[#B8B0A2] mt-0.5">{gameMeta.subtitle}</p>
            </div>

            <CountdownTimer room={room} />

            {submitError && (
              <div className="rounded-xl border border-red-500/50 bg-red-950/60 px-3.5 py-2.5 text-xs text-red-200">
                {submitError}
              </div>
            )}
            {submitFeedback && (
              <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 px-3.5 py-2.5 text-xs text-emerald-200 flex items-center gap-2">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                <span>{submitFeedback}</span>
              </div>
            )}

            {/* GAME 1 */}
            {currentGame === 1 && (
              <div className="dossier-card rounded-2xl p-5 space-y-4">
                {phase === 'countdown' ? (
                  <div className="py-6 text-center">
                    <Sparkles className="h-10 w-10 text-[#D4AF37] mx-auto mb-2 animate-pulse" />
                    <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">
                      Investigation Starting!
                    </h2>
                    <p className="text-xs text-[#B8B0A2] mt-1">Watch the main screen...</p>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center justify-between">
                      <h2 className="font-display text-base font-bold text-[#F3E5AB]">
                        Detectives Checked In ({participants.filter((p) => p.joined).length})
                      </h2>
                      <span className="text-xs text-emerald-300 font-mono">Standing By</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      {participants
                        .filter((p) => p.joined)
                        .map((p) => (
                          <div
                            key={p._id}
                            className="rounded-xl border border-white/10 bg-black/35 p-2 flex flex-col items-center text-center"
                          >
                            <ParticipantAvatar participant={p} size="sm" showOnline />
                            <p className="mt-1.5 truncate w-full text-[11px] font-semibold text-[#F4EFE6]">
                              {p.codename || p.realName}
                            </p>
                            <p className="truncate w-full text-[10px] text-[#B8B0A2]">{p.realName}</p>
                          </div>
                        ))}
                    </div>
                  </>
                )}
              </div>
            )}

            {/* GAME 2: ANONYMOUS WITNESS */}
            {currentGame === 2 && (
              <div className="space-y-4">
                {!activeFact ? (
                  <div className="dossier-card rounded-2xl p-8 text-center">
                    <p className="font-display text-lg text-[#F3E5AB]">
                      Awaiting Next Witness Statement
                    </p>
                    <p className="mt-1 text-xs text-[#B8B0A2]">
                      The Host is about to reveal a secret fact about one of your colleagues.
                    </p>
                  </div>
                ) : (
                  <>
                    <div className="dossier-card rounded-2xl p-5 text-center border-[#D4AF37]/40">
                      <span className="text-[10px] font-mono uppercase tracking-[0.25em] text-[#D4AF37]">
                        Classified Witness Statement • {activeFact.points} pts
                      </span>
                      <p className="mt-3 font-serif text-xl leading-relaxed text-[#F4EFE6]">
                        “{activeFact.factText}”
                      </p>
                    </div>

                    {activeFact.revealed && (
                      <motion.div
                        initial={{ opacity: 0, scale: 0.94 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="rounded-2xl border-2 border-[#D4AF37] bg-[#0F2C21]/90 p-5 text-center space-y-2"
                      >
                        <p className="text-xs font-mono uppercase tracking-widest text-[#D4AF37]">
                          True Witness Revealed
                        </p>
                        <ParticipantAvatar
                          participant={{
                            officialId: activeFact.ownerOfficialId,
                            realName: activeFact.ownerName,
                            photoUrl: activeFact.ownerPhotoUrl,
                          }}
                          size="xl"
                          ring="gold"
                          className="mx-auto"
                        />
                        <h3 className="font-display text-2xl font-bold text-[#F3E5AB]">
                          {activeFact.ownerName}
                        </h3>
                        {myFactSubmission && (
                          <p
                            className={`text-sm font-bold ${
                              myFactSubmission.isCorrect ? 'text-emerald-300' : 'text-red-300'
                            }`}
                          >
                            {myFactSubmission.isCorrect
                              ? `Spot on! +${myFactSubmission.pointsAwarded} pts`
                              : 'Not this time — better luck on the next witness!'}
                          </p>
                        )}
                      </motion.div>
                    )}

                    {!activeFact.revealed && (
                      <div className="dossier-card rounded-2xl p-4 space-y-3">
                        <div className="flex items-center justify-between">
                          <p className="text-xs font-mono uppercase text-[#D4AF37]">
                            {phase === 'active'
                              ? 'Tap Who You Suspect:'
                              : 'Submissions Locked — Awaiting Reveal'}
                          </p>
                          {myFactSubmission && (
                            <span className="text-xs text-emerald-300 font-semibold">
                              Selected!
                            </span>
                          )}
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                          {participants.map((p) => {
                            const selected = myFactSubmission?.guessedParticipantId === p._id;
                            return (
                              <button
                                key={p._id}
                                type="button"
                                disabled={phase !== 'active'}
                                onClick={() => handleFactGuess(p._id)}
                                className={`rounded-xl border p-2.5 flex flex-col items-center text-center transition cursor-pointer disabled:opacity-60 ${
                                  selected
                                    ? 'border-[#D4AF37] bg-[#0F2C21] ring-2 ring-[#D4AF37]'
                                    : 'border-white/10 bg-black/35 hover:border-[#D4AF37]/50'
                                }`}
                              >
                                <ParticipantAvatar participant={p} size="md" />
                                <p className="mt-2 truncate w-full text-xs font-semibold text-[#F4EFE6]">
                                  {p.realName}
                                </p>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            )}

            {/* GAME 3: DECODE THE CHRISTMAS CLUES */}
            {currentGame === 3 && (
              <div className="space-y-4">
                {!activeClue ? (
                  <div className="dossier-card rounded-2xl p-8 text-center">
                    <p className="font-display text-lg text-[#F3E5AB]">Awaiting Next Puzzle</p>
                    <p className="mt-1 text-xs text-[#B8B0A2]">
                      Get ready to decode the next Christmas mystery clue!
                    </p>
                  </div>
                ) : (
                  <div className="dossier-card rounded-2xl p-5 space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="rounded bg-[#0F2C21] px-2.5 py-1 font-mono text-[11px] uppercase text-[#D4AF37]">
                        {CLUE_TYPE_LABELS[activeClue.type]}
                      </span>
                      <span className="font-mono text-xs text-[#F3E5AB]">
                        {activeClue.points} pts
                      </span>
                    </div>

                    <p className="font-serif text-xl md:text-2xl text-center whitespace-pre-line text-[#F4EFE6] py-3">
                      {activeClue.prompt}
                    </p>

                    {activeClue.hint && (
                      <div className="rounded-xl border border-[#D4AF37]/35 bg-[#2A2007]/60 px-3.5 py-2.5 text-xs text-[#F3E5AB] flex items-center gap-2">
                        <Lightbulb className="h-4 w-4 shrink-0 text-[#D4AF37]" />
                        <span>
                          <strong>Hint:</strong> {activeClue.hint}
                        </span>
                      </div>
                    )}

                    {activeClue.revealed ? (
                      <div className="rounded-xl border border-[#D4AF37] bg-[#0F2C21] p-4 text-center space-y-1">
                        <p className="text-[11px] font-mono uppercase text-[#D4AF37]">
                          Official Decoded Answer
                        </p>
                        <p className="font-display text-2xl font-bold text-[#F3E5AB]">
                          {activeClue.answer}
                        </p>
                        {myClueSubmission && (
                          <p
                            className={`text-xs font-bold pt-1 ${
                              myClueSubmission.isCorrect ? 'text-emerald-300' : 'text-red-300'
                            }`}
                          >
                            {myClueSubmission.isCorrect
                              ? `Correct! +${myClueSubmission.pointsAwarded} pts`
                              : `Your answer "${myClueSubmission.textAnswer}" did not match.`}
                          </p>
                        )}
                      </div>
                    ) : (
                      <form onSubmit={handleClueSubmit} className="space-y-3">
                        <input
                          type="text"
                          value={clueInput}
                          onChange={(e) => setClueInput(e.target.value)}
                          disabled={phase !== 'active'}
                          placeholder={
                            myClueSubmission
                              ? `Submitted: ${myClueSubmission.textAnswer} (type to update)`
                              : 'Type your decoded answer...'
                          }
                          className="w-full rounded-xl border border-[#D4AF37]/35 bg-black/50 px-4 py-3 text-base text-[#F4EFE6] focus:border-[#D4AF37] focus:outline-none disabled:opacity-50"
                        />
                        <button
                          type="submit"
                          disabled={phase !== 'active' || !clueInput.trim()}
                          className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B88F24] to-[#D4AF37] py-3 text-sm font-bold text-[#071510] disabled:opacity-50 cursor-pointer"
                        >
                          <Send className="h-4 w-4" />
                          {phase === 'active' ? 'Submit Answer' : 'Submissions Locked'}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* GAME 4: THE SUSPECT BOARD */}
            {currentGame === 4 && (
              <div className="space-y-4">
                <div className="dossier-card rounded-2xl p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#F3E5AB]">
                        Your Secret Santa Predictions
                      </h2>
                      <p className="text-xs text-[#B8B0A2]">
                        Tap each recipient below to predict who their Secret Santa is.
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#F3E5AB]">
                      {Object.values(predictionsMap).filter(Boolean).length} / {recipientTargets.length}
                    </span>
                  </div>

                  {room?.gameState?.suspectBoardScored && mySuspectSubmission && (
                    <div className="rounded-xl border border-emerald-500/40 bg-emerald-950/50 p-3 text-center">
                      <p className="text-xs font-mono uppercase text-emerald-300">
                        Predictions Evaluated
                      </p>
                      <p className="font-display text-lg font-bold text-[#F3E5AB]">
                        You matched {mySuspectSubmission.correctCount} Secret Santa(s) (+
                        {mySuspectSubmission.pointsAwarded} pts)!
                      </p>
                      <p className="text-[11px] text-[#B8B0A2]">
                        True pairs remain classified until the Final Verdict.
                      </p>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {recipientTargets.map((recipient) => {
                      const pickedSanta = participantMap.get(predictionsMap[recipient._id]);
                      const revealedPair = state?.assignments?.find(
                        (a) => a.recipientParticipantId === recipient._id
                      );

                      return (
                        <button
                          key={recipient._id}
                          type="button"
                          disabled={phase !== 'active'}
                          onClick={() => setPickerRecipientId(recipient._id)}
                          className="w-full rounded-xl border border-[#D4AF37]/25 bg-black/40 p-3 flex items-center justify-between gap-3 text-left hover:border-[#D4AF37] disabled:opacity-75 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <ParticipantAvatar participant={recipient} size="sm" />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-[#F4EFE6]">
                                {recipient.realName}
                              </p>
                              <p className="text-[10px] font-mono text-[#B8B0A2]">Recipient</p>
                            </div>
                          </div>

                          {revealedPair ? (
                            <div className="flex items-center gap-2 rounded-lg bg-emerald-950/70 border border-emerald-500/40 px-2.5 py-1.5">
                              <span className="text-xs font-bold text-emerald-200">
                                Santa: {revealedPair.santaName}
                              </span>
                            </div>
                          ) : pickedSanta ? (
                            <div className="flex items-center gap-2 rounded-lg border border-[#D4AF37]/50 bg-[#0F2C21] px-2.5 py-1.5">
                              <ParticipantAvatar participant={pickedSanta} size="xs" />
                              <span className="text-xs font-semibold text-[#F3E5AB]">
                                {pickedSanta.realName}
                              </span>
                            </div>
                          ) : (
                            <span className="rounded-lg border border-dashed border-[#D4AF37]/40 px-3 py-1.5 text-[11px] font-mono text-[#D4AF37]">
                              {phase === 'active' ? 'Pick Santa' : 'Unpredicted'}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {phase === 'active' ? (
                    <button
                      type="button"
                      onClick={handleSuspectBoardSubmit}
                      className="w-full rounded-xl bg-gradient-to-r from-[#991B1B] to-[#B91C1C] py-3.5 text-sm font-bold text-[#F4EFE6] shadow-lg cursor-pointer"
                    >
                      {mySuspectSubmission ? 'Update Suspect Board Dossier' : 'File Suspect Board Dossier'}
                    </button>
                  ) : (
                    <div className="flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-black/35 py-3 text-xs font-mono text-[#B8B0A2]">
                      <Lock className="h-3.5 w-3.5 text-[#B91C1C]" />
                      <span>Suspect Board {phase === 'idle' ? 'Not Open Yet' : 'Locked'}</span>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* GAME 5: THE RED ENVELOPE */}
            {currentGame === 5 && (
              <RedEnvelopeAnimation envelope={activeEnvelope} performer={activePerformer} />
            )}

            {/* GAME 6: THE FINAL VERDICT */}
            {currentGame === 6 && (
              <FinalVerdictView
                room={room}
                leaderboard={leaderboard}
                assignments={state?.assignments || []}
                totalAssignments={state?.assignmentCount || 0}
              />
            )}
          </>
        )}

        {tab === 'leaderboard' && (
          <div className="space-y-4">
            <h2 className="font-display text-xl font-bold text-[#F3E5AB]">Live Leaderboard</h2>
            <Leaderboard leaderboard={leaderboard} highlightParticipantId={me?._id} />
          </div>
        )}

        {tab === 'profile' && (
          <div className="dossier-card rounded-3xl p-6 text-center space-y-4">
            <ParticipantAvatar participant={me} size="2xl" ring="gold" className="mx-auto" />
            <div>
              <p className="text-xs font-mono uppercase tracking-widest text-[#D4AF37]">
                Official Detective Dossier
              </p>
              <h2 className="mt-1 font-display text-2xl font-bold text-[#F3E5AB]">
                {me?.codename || me?.realName}
              </h2>
              <p className="text-sm text-[#B8B0A2]">{me?.realName}</p>
            </div>
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="rounded-xl bg-black/35 p-3">
                <p className="text-[10px] font-mono uppercase text-[#B8B0A2]">Score</p>
                <p className="font-mono text-xl font-bold text-[#F3E5AB]">{me?.score || 0}</p>
              </div>
              <div className="rounded-xl bg-black/35 p-3">
                <p className="text-[10px] font-mono uppercase text-[#B8B0A2]">Solved</p>
                <p className="font-mono text-xl font-bold text-emerald-300">
                  {me?.correctGuesses || 0}
                </p>
              </div>
              <div className="rounded-xl bg-black/35 p-3">
                <p className="text-[10px] font-mono uppercase text-[#B8B0A2]">Rank</p>
                <p className="font-mono text-xl font-bold text-[#F3E5AB]">
                  {myRank > 0 ? `#${myRank}` : '—'}
                </p>
              </div>
            </div>
          </div>
        )}
      </main>

      {/* Suspect Santa Picker Modal for Game 4 */}
      <AnimatePresence>
        {pickerRecipientId && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setPickerRecipientId(null)}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-3 backdrop-blur-sm"
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 40, opacity: 0 }}
              onClick={(e) => e.stopPropagation()}
              className="dossier-card w-full max-w-md rounded-3xl p-5 space-y-4 max-h-[82vh] flex flex-col"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-[10px] font-mono uppercase text-[#D4AF37]">
                    Predict Secret Santa For
                  </p>
                  <h3 className="font-display text-lg font-bold text-[#F3E5AB]">
                    {participantMap.get(pickerRecipientId)?.realName}
                  </h3>
                </div>
                <div className="flex items-center gap-2">
                  {predictionsMap[pickerRecipientId] && (
                    <button
                      type="button"
                      onClick={() => {
                        updatePredictionsMap((prev) => {
                          const next = { ...prev };
                          delete next[pickerRecipientId];
                          return next;
                        });
                        setPickerRecipientId(null);
                      }}
                      className="rounded-lg border border-red-500/40 bg-red-950/50 px-2.5 py-1 text-[11px] font-semibold text-red-200 hover:bg-red-900/60 cursor-pointer"
                    >
                      Clear Pick
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setPickerRecipientId(null)}
                    className="rounded-full bg-white/10 p-1.5 text-[#B8B0A2] cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </div>

              {(() => {
                const usedByOtherPairs = new Set(
                  Object.entries(predictionsMap)
                    .filter(([recId, santaId]) => recId !== pickerRecipientId && Boolean(santaId))
                    .map(([, santaId]) => santaId)
                );
                const availableSuspects = participants.filter(
                  (p) => p._id !== pickerRecipientId && !usedByOtherPairs.has(p._id)
                );

                return availableSuspects.length === 0 ? (
                  <p className="py-6 text-center text-xs text-[#B8B0A2]">
                    All available suspects have already been assigned to other pairs. Clear or
                    change another prediction to free up a suspect.
                  </p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 overflow-y-auto pr-1">
                    {availableSuspects.map((suspect) => {
                      const isPicked = predictionsMap[pickerRecipientId] === suspect._id;
                      return (
                        <button
                          key={suspect._id}
                          type="button"
                          onClick={() => {
                            updatePredictionsMap((prev) => {
                              // Guard against rapid clicks creating duplicate suspect selections
                              const takenElsewhere = Object.entries(prev).some(
                                ([recId, santaId]) =>
                                  recId !== pickerRecipientId && santaId === suspect._id
                              );
                              if (takenElsewhere) return prev;
                              return {
                                ...prev,
                                [pickerRecipientId]: suspect._id,
                              };
                            });
                            setPickerRecipientId(null);
                          }}
                          className={`rounded-xl border p-2.5 flex flex-col items-center text-center cursor-pointer ${
                            isPicked
                              ? 'border-[#D4AF37] bg-[#0F2C21] ring-2 ring-[#D4AF37]'
                              : 'border-white/10 bg-black/40 hover:border-[#D4AF37]/50'
                          }`}
                        >
                          <ParticipantAvatar participant={suspect} size="md" />
                          <p className="mt-1.5 truncate w-full text-xs font-semibold text-[#F4EFE6]">
                            {suspect.realName}
                          </p>
                        </button>
                      );
                    })}
                  </div>
                );
              })()}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
