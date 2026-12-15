'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldAlert,
  Users,
  Lock,
  Layers,
  Trophy,
  Play,
  Pause,
  Square,
  Eye,
  Lightbulb,
  Sparkles,
  MonitorPlay,
  QrCode,
  LogOut,
  RotateCcw,
  Gift,
  Shuffle,
  CheckCircle2,
  Copy,
  Check,
  Home,
} from 'lucide-react';
import { api } from '../../utils/api';
import { createRoomSocket } from '../../utils/socket';
import { SnowfallOverlay } from '../common/SnowfallOverlay';
import { SoundToggle } from '../common/SoundToggle';
import { CountdownTimer } from '../common/CountdownTimer';
import { Leaderboard } from '../common/Leaderboard';
import { ParticipantAvatar } from '../common/ParticipantAvatar';
import { GAMES, CLUE_TYPE_LABELS } from '../games/GameMetadata';
import { OFFICIAL_PARTICIPANT_COUNT } from '../../data/participants';
import { ParticipantManager } from './ParticipantManager';
import { SecretAssignmentsManager } from './SecretAssignmentsManager';
import { GameDecksManager } from './GameDecksManager';
import { RedEnvelopeAnimation } from '../games/RedEnvelopeAnimation';

const STORAGE_KEY = 'sf26_host_session';

export function HostDashboard() {
  const [session, setSession] = useState(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) setSession(JSON.parse(saved));
    } catch {
      // ignore storage errors
    }
  }, []);

  const [authMode, setAuthMode] = useState('create');
  const [title, setTitle] = useState('THE SECRET FILES 2026');
  const [passcode, setPasscode] = useState('');
  const [loginCode, setLoginCode] = useState('');
  const [authError, setAuthError] = useState('');
  const [authBusy, setAuthBusy] = useState(false);

  const [state, setState] = useState(null);
  const [origin, setOrigin] = useState('');
  const [activeTab, setActiveTab] = useState('live');

  useEffect(() => {
    setOrigin(window.location.origin);
  }, []);
  const [showQrModal, setShowQrModal] = useState(false);
  const [copied, setCopied] = useState(false);
  const [controlError, setControlError] = useState('');
  const [suspectBoardDuration, setSuspectBoardDuration] = useState(480);
  const [bonusTargetId, setBonusTargetId] = useState('');
  const [bonusPoints, setBonusPoints] = useState(100);
  const [pickRandomPerformer, setPickRandomPerformer] = useState(true);

  useEffect(() => {
    if (!session?.roomCode || !session?.hostToken) return;

    let active = true;
    const fetchState = () => {
      api
        .getRoomState(session.roomCode, session.hostToken)
        .then((s) => {
          if (active) setState(s);
        })
        .catch((err) => {
          console.error(err);
        });
    };
    fetchState();

    const socket = createRoomSocket();
    socket.on('connect', () => {
      socket.emit('room:subscribe', {
        roomCode: session.roomCode,
        role: 'host',
        token: session.hostToken,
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
  }, [session?.roomCode, session?.hostToken]);

  const handleCreateRoom = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const data = await api.createRoom({ title, hostPasscode: passcode });
      const nextSession = { roomCode: data.roomCode, hostToken: data.hostToken };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      setState(data.state);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignIn = async (e) => {
    e.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    try {
      const code = loginCode.trim().toUpperCase();
      const data = await api.hostAuth(code, passcode);
      const nextSession = { roomCode: data.roomCode, hostToken: data.hostToken };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(nextSession));
      setSession(nextSession);
      setState(data.state);
    } catch (err) {
      setAuthError(err.message);
    } finally {
      setAuthBusy(false);
    }
  };

  const handleLogout = () => {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setState(null);
  };

  const sendControl = async (action, payload = {}) => {
    setControlError('');
    try {
      const { state: next } = await api.control(session.roomCode, session.hostToken, action, payload);
      setState(next);
    } catch (err) {
      setControlError(err.message);
    }
  };

  const handleAwardBonus = async (e) => {
    e.preventDefault();
    if (!bonusTargetId) return;
    setControlError('');
    try {
      const { state: next } = await api.awardBonus(session.roomCode, session.hostToken, {
        participantId: bonusTargetId,
        points: Number(bonusPoints),
      });
      setState(next);
    } catch (err) {
      setControlError(err.message);
    }
  };

  // Auth gate screen
  if (!session) {
    return (
      <div className="bg-mystery-radial relative min-h-screen flex flex-col items-center justify-center px-4 py-12">
        <SnowfallOverlay density={20} />
        <div className="relative z-10 w-full max-w-md dossier-card rounded-3xl p-7 md:p-8">
          <div className="flex items-center justify-between mb-6">
            <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-[#B8B0A2] hover:text-[#F3E5AB]">
              <Home className="h-3.5 w-3.5" /> Home
            </Link>
            <SoundToggle />
          </div>

          <div className="text-center mb-6">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#8B1A1A]/35 border border-[#B91C1C]/60 text-[#F3E5AB]">
              <ShieldAlert className="h-7 w-7" />
            </div>
            <h1 className="font-display text-2xl font-bold text-[#F3E5AB]">Host Command Center</h1>
            <p className="mt-1 text-xs text-[#B8B0A2]">
              Create a new game room or unlock an existing dossier.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-2 rounded-xl bg-black/45 p-1 mb-5">
            <button
              type="button"
              onClick={() => {
                setAuthMode('create');
                setAuthError('');
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                authMode === 'create' ? 'bg-[#991B1B] text-[#F4EFE6]' : 'text-[#B8B0A2]'
              }`}
            >
              Create New Room
            </button>
            <button
              type="button"
              onClick={() => {
                setAuthMode('login');
                setAuthError('');
              }}
              className={`rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${
                authMode === 'login' ? 'bg-[#991B1B] text-[#F4EFE6]' : 'text-[#B8B0A2]'
              }`}
            >
              Reconnect Existing
            </button>
          </div>

          {authError && (
            <div className="mb-4 rounded-xl border border-red-500/50 bg-red-950/50 px-3.5 py-2.5 text-xs text-red-200">
              {authError}
            </div>
          )}

          {authMode === 'create' ? (
            <form onSubmit={handleCreateRoom} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#B8B0A2] mb-1.5">
                  Event Title
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-black/45 px-3.5 py-2.5 text-sm text-[#F4EFE6] focus:border-[#D4AF37] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#B8B0A2] mb-1.5">
                  Host Secret Passcode (min 4 chars)
                </label>
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Protect Secret Santa assignments"
                  minLength={4}
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-black/45 px-3.5 py-2.5 text-sm text-[#F4EFE6] focus:border-[#D4AF37] focus:outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-gradient-to-r from-[#B88F24] to-[#D4AF37] py-3 text-sm font-bold text-[#071510] hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {authBusy ? 'Creating Case Room...' : 'Generate Room & Enter Dashboard'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleSignIn} className="space-y-4">
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#B8B0A2] mb-1.5">
                  Room Code
                </label>
                <input
                  type="text"
                  value={loginCode}
                  onChange={(e) => setLoginCode(e.target.value.toUpperCase())}
                  placeholder="e.g. XMAS26"
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-black/45 px-3.5 py-2.5 font-mono uppercase text-sm text-[#F3E5AB] focus:border-[#D4AF37] focus:outline-none"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-mono uppercase tracking-wider text-[#B8B0A2] mb-1.5">
                  Host Passcode
                </label>
                <input
                  type="password"
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  className="w-full rounded-xl border border-[#D4AF37]/30 bg-black/45 px-3.5 py-2.5 text-sm text-[#F4EFE6] focus:border-[#D4AF37] focus:outline-none"
                  required
                />
              </div>
              <button
                type="submit"
                disabled={authBusy}
                className="w-full rounded-xl bg-gradient-to-r from-[#991B1B] to-[#B91C1C] py-3 text-sm font-bold text-[#F4EFE6] hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {authBusy ? 'Unlocking...' : 'Unlock Host Dashboard'}
              </button>
            </form>
          )}
        </div>
      </div>
    );
  }

  const room = state?.room;
  const participants = state?.participants || [];
  const facts = state?.facts || [];
  const clues = state?.clues || [];
  const envelopes = state?.envelopes || [];
  const assignments = state?.assignments || [];
  const leaderboard = state?.leaderboard || [];
  const activeStats = state?.activeRoundStats || {};
  const currentGame = room?.currentGame || 1;
  const phase = room?.gameState?.phase || 'idle';
  const joinUrl = origin ? `${origin}/play/${session.roomCode}` : `/play/${session.roomCode}`;

  const activeFact = facts.find((f) => f._id === room?.gameState?.activeItemId);
  const activeClue = clues.find((c) => c._id === room?.gameState?.activeItemId);
  const activeEnvelope = envelopes.find((e) => e._id === room?.gameState?.activeItemId);
  const activePerformer = participants.find((p) => p._id === room?.gameState?.selectedPerformerId);

  const copyJoinUrl = () => {
    navigator.clipboard?.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <div className="bg-mystery-radial relative min-h-screen text-[#F4EFE6] pb-16">
      <SnowfallOverlay density={16} />

      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#D4AF37]/20 bg-[#050807]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-3">
            <Link href="/" className="text-[#B8B0A2] hover:text-[#F3E5AB]" title="Landing Page">
              <Home className="h-4 w-4" />
            </Link>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-display text-sm md:text-base font-bold text-[#F3E5AB]">
                  HOST COMMAND
                </span>
                <span className="rounded-lg border border-[#D4AF37]/40 bg-[#0C241B] px-2.5 py-0.5 font-mono text-xs font-bold tracking-widest text-[#F3E5AB]">
                  {session.roomCode}
                </span>
                <span className="hidden sm:inline-block rounded-full bg-white/10 px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#B8B0A2]">
                  {room?.status || 'loading'} • {phase}
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setShowQrModal(true)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/35 bg-[#0A2018] px-3 py-1.5 text-xs font-medium text-[#F3E5AB] hover:border-[#D4AF37] cursor-pointer"
            >
              <QrCode className="h-3.5 w-3.5" />
              <span>Join QR</span>
            </button>

            <a
              href={`/projector/${session.roomCode}`}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-[#991B1B] px-3.5 py-1.5 text-xs font-semibold text-[#F4EFE6] hover:bg-[#B91C1C]"
            >
              <MonitorPlay className="h-3.5 w-3.5" />
              <span>Open Projector</span>
            </a>

            <SoundToggle />

            <button
              type="button"
              onClick={handleLogout}
              title="Leave Host Session"
              className="inline-flex items-center gap-1 rounded-full border border-white/15 px-2.5 py-1.5 text-xs text-[#B8B0A2] hover:text-red-300 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="mx-auto flex max-w-7xl gap-1 overflow-x-auto px-4 pb-2">
          {[
            { id: 'live', label: 'Live Show Control', icon: Play },
            { id: 'participants', label: `${OFFICIAL_PARTICIPANT_COUNT} DETECTIVES`, icon: Users },
            { id: 'assignments', label: `Secret Assignments (${assignments.length}/${OFFICIAL_PARTICIPANT_COUNT})`, icon: Lock },
            { id: 'decks', label: 'Game Decks', icon: Layers },
            { id: 'leaderboard', label: 'Leaderboard & Bonus', icon: Trophy },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl px-3.5 py-2 text-xs font-semibold transition cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37] text-[#071510]'
                    : 'text-[#B8B0A2] hover:bg-white/5 hover:text-[#F3E5AB]'
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </header>

      <main className="relative z-10 mx-auto max-w-7xl px-4 pt-6 space-y-6">
        {controlError && (
          <div className="rounded-xl border border-red-500/50 bg-red-950/60 px-4 py-3 text-sm text-red-200">
            {controlError}
          </div>
        )}

        {/* TAB 1: LIVE SHOW CONTROL */}
        {activeTab === 'live' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left column: Game selector + Global Timer */}
            <div className="lg:col-span-4 space-y-4">
              <div className="dossier-card rounded-2xl p-4">
                <p className="text-[11px] font-mono uppercase tracking-widest text-[#D4AF37] mb-3">
                  Select Active Game Round
                </p>
                <div className="space-y-2">
                  {GAMES.map((g) => {
                    const selected = currentGame === g.number;
                    return (
                      <button
                        key={g.number}
                        type="button"
                        onClick={() => sendControl('select_game', { gameNumber: g.number })}
                        className={`w-full text-left rounded-xl border px-3.5 py-2.5 transition cursor-pointer ${
                          selected
                            ? 'border-[#D4AF37] bg-[#0F2C21] text-[#F3E5AB]'
                            : 'border-white/10 bg-black/30 text-[#B8B0A2] hover:border-[#D4AF37]/40 hover:text-[#F4EFE6]'
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-semibold text-sm">{g.shortTitle}</span>
                          {selected && (
                            <span className="rounded bg-[#D4AF37] px-1.5 py-0.5 text-[10px] font-mono font-bold text-[#071510]">
                              LIVE
                            </span>
                          )}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <CountdownTimer room={room} />

              {/* Quick Timer Controls */}
              {(phase === 'active' || room?.status === 'paused') && (
                <div className="dossier-card rounded-2xl p-4 flex flex-wrap gap-2">
                  {room?.status === 'paused' ? (
                    <button
                      type="button"
                      onClick={() => sendControl('resume_timer')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      <Play className="h-3.5 w-3.5" /> Resume
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => sendControl('pause_timer')}
                      className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-amber-600 px-3 py-2 text-xs font-bold text-white cursor-pointer"
                    >
                      <Pause className="h-3.5 w-3.5" /> Pause
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => sendControl('lock_round')}
                    className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#991B1B] px-3 py-2 text-xs font-bold text-white cursor-pointer"
                  >
                    <Square className="h-3.5 w-3.5" /> Lock Now
                  </button>
                </div>
              )}

              {/* Live Participation Status */}
              <div className="dossier-card rounded-2xl p-4">
                <div className="flex items-center justify-between text-xs text-[#B8B0A2] mb-2">
                  <span>Agents Joined</span>
                  <span className="font-mono text-[#F3E5AB]">
                    {participants.filter((p) => p.joined).length} / {OFFICIAL_PARTICIPANT_COUNT} DETECTIVES
                  </span>
                </div>
                <div className="flex items-center justify-between text-xs text-[#B8B0A2]">
                  <span>Current Round Submissions</span>
                  <span className="font-mono text-emerald-300">
                    {activeStats.submittedCount || 0}
                  </span>
                </div>
              </div>
            </div>

            {/* Right column: Controls for Selected Game */}
            <div className="lg:col-span-8 space-y-5">
              {/* GAME 1 */}
              {currentGame === 1 && (
                <div className="dossier-card rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">
                        Game 1: The Investigation Begins
                      </h2>
                      <p className="text-xs text-[#B8B0A2]">
                        Display the QR code on the projector so team members can join and claim
                        their profiles.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => sendControl('start_countdown', { durationSec: 5 })}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#B91C1C] px-5 py-3 text-sm font-bold text-[#F4EFE6] shadow-lg hover:brightness-110 cursor-pointer"
                    >
                      <Sparkles className="h-4 w-4" />
                      Start 5s Dramatic Countdown
                    </button>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {participants.map((p) => (
                      <div
                        key={p._id}
                        className={`rounded-xl border p-2.5 flex items-center gap-2.5 ${
                          p.joined
                            ? 'border-emerald-500/40 bg-emerald-950/25'
                            : 'border-white/10 bg-black/30 opacity-65'
                        }`}
                      >
                        <ParticipantAvatar participant={p} size="sm" showOnline />
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-[#F4EFE6]">{p.realName}</p>
                          <p className="truncate text-[10px] font-mono text-[#D4AF37]">
                            {p.codename || (p.joined ? 'Joined' : 'Waiting...')}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* GAME 2 */}
              {currentGame === 2 && (
                <div className="dossier-card rounded-2xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">
                      Game 2: The Anonymous Witness
                    </h2>
                    <p className="text-xs text-[#B8B0A2]">
                      Launch a witness statement. Once submissions close, click Reveal Witness to
                      unveil their photo & award points.
                    </p>
                  </div>

                  {activeFact && (
                    <div className="rounded-2xl border border-[#D4AF37]/40 bg-black/45 p-4 flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <p className="text-[11px] font-mono uppercase text-[#D4AF37]">
                          Active Statement • {activeStats.submittedCount || 0} guesses received
                        </p>
                        <p className="mt-1 font-serif text-lg text-[#F4EFE6]">“{activeFact.factText}”</p>
                        <p className="mt-1 text-xs text-emerald-300">
                          Host Reference — True Witness: {activeFact.ownerName}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => sendControl('reveal_answer')}
                        disabled={activeFact.revealed}
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#B88F24] to-[#D4AF37] px-4 py-2.5 text-sm font-bold text-[#071510] disabled:opacity-50 cursor-pointer"
                      >
                        <Eye className="h-4 w-4" />
                        {activeFact.revealed ? 'Revealed' : 'Reveal Witness & Score'}
                      </button>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {facts.map((fact, idx) => (
                      <div
                        key={fact._id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                          fact._id === activeFact?._id
                            ? 'border-[#D4AF37] bg-[#0F2C21]/70'
                            : 'border-white/10 bg-black/30'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs font-mono text-[#D4AF37]">
                            <span>FACT #{idx + 1}</span>
                            <span>• Witness: {fact.ownerName}</span>
                            {fact.revealed && <span className="text-emerald-400">• SCORED</span>}
                          </div>
                          <p className="text-sm text-[#F4EFE6] mt-0.5">“{fact.factText}”</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            sendControl('start_round', {
                              itemId: fact._id,
                              durationSec: fact.timeLimitSec || 30,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#991B1B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5" />
                          {fact.revealed ? 'Replay' : 'Launch'} ({fact.timeLimitSec}s)
                        </button>
                      </div>
                    ))}
                    {facts.length === 0 && (
                      <p className="text-sm text-[#B8B0A2]">
                        No anonymous facts yet. Add them in the <strong>Game Decks</strong> tab!
                      </p>
                    )}
                  </div>
                </div>
              )}

              {/* GAME 3 */}
              {currentGame === 3 && (
                <div className="dossier-card rounded-2xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">
                      Game 3: Decode the Christmas Clues
                    </h2>
                    <p className="text-xs text-[#B8B0A2]">
                      Launch puzzles one at a time. Release a hint if the room gets stuck, then
                      reveal & score!
                    </p>
                  </div>

                  {activeClue && (
                    <div className="rounded-2xl border border-[#D4AF37]/40 bg-black/45 p-4 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <span className="text-[11px] font-mono uppercase text-[#D4AF37]">
                            {CLUE_TYPE_LABELS[activeClue.type]} • {activeStats.submittedCount || 0} answers
                          </span>
                          <p className="mt-1 text-lg font-semibold text-[#F4EFE6] whitespace-pre-line">
                            {activeClue.prompt}
                          </p>
                          <p className="mt-1 text-xs text-emerald-300 font-mono">
                            Host Reference Answer: {activeClue.answer}
                          </p>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {activeClue.hint && (
                            <button
                              type="button"
                              onClick={() => sendControl('reveal_hint')}
                              disabled={room?.gameState?.hintRevealed}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-[#D4AF37]/50 bg-[#0A2018] px-3.5 py-2 text-xs font-semibold text-[#F3E5AB] disabled:opacity-50 cursor-pointer"
                            >
                              <Lightbulb className="h-3.5 w-3.5" />
                              {room?.gameState?.hintRevealed ? 'Hint Shown' : 'Release Hint'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => sendControl('reveal_answer')}
                            disabled={activeClue.revealed}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#B88F24] to-[#D4AF37] px-4 py-2 text-xs font-bold text-[#071510] disabled:opacity-50 cursor-pointer"
                          >
                            <Eye className="h-3.5 w-3.5" />
                            {activeClue.revealed ? 'Scored' : 'Reveal & Score'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {clues.map((clue, idx) => (
                      <div
                        key={clue._id}
                        className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border p-3.5 ${
                          clue._id === activeClue?._id
                            ? 'border-[#D4AF37] bg-[#0F2C21]/70'
                            : 'border-white/10 bg-black/30'
                        }`}
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 text-xs font-mono text-[#D4AF37]">
                            <span>#{idx + 1} • {CLUE_TYPE_LABELS[clue.type]}</span>
                            <span className="text-emerald-300">• Ans: {clue.answer}</span>
                            {clue.revealed && <span className="text-emerald-400">• SCORED</span>}
                          </div>
                          <p className="text-sm text-[#F4EFE6] mt-0.5 truncate">{clue.prompt}</p>
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            sendControl('start_round', {
                              itemId: clue._id,
                              durationSec: clue.timeLimitSec || 40,
                            })
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl bg-[#991B1B] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#B91C1C] cursor-pointer"
                        >
                          <Play className="h-3.5 w-3.5" />
                          Launch ({clue.timeLimitSec}s)
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* GAME 4 */}
              {currentGame === 4 && (
                <div className="dossier-card rounded-2xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">
                      Game 4: The Suspect Board (Main Investigation)
                    </h2>
                    <p className="text-xs text-[#B8B0A2]">
                      Ensure Secret Santa assignments are saved in the Secret Assignments tab before
                      opening predictions.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="rounded-xl border border-white/10 bg-black/35 p-3">
                      <p className="text-[10px] font-mono uppercase text-[#B8B0A2]">Pairs Configured</p>
                      <p className="font-mono text-2xl font-bold text-[#F3E5AB]">
                        {state?.assignmentCount || 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/35 p-3">
                      <p className="text-[10px] font-mono uppercase text-[#B8B0A2]">Boards Filed</p>
                      <p className="font-mono text-2xl font-bold text-emerald-300">
                        {activeStats.submittedCount || 0}
                      </p>
                    </div>
                    <div className="rounded-xl border border-white/10 bg-black/35 p-3">
                      <p className="text-[10px] font-mono uppercase text-[#B8B0A2]">Scoring Status</p>
                      <p className="font-mono text-sm font-bold text-[#D4AF37] mt-1">
                        {room?.gameState?.suspectBoardScored ? 'Scored (Pairs Secret)' : 'Not Scored Yet'}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-end gap-3 pt-2">
                    <div>
                      <label className="block text-[11px] font-mono uppercase text-[#B8B0A2] mb-1">
                        Timer (seconds)
                      </label>
                      <input
                        type="number"
                        value={suspectBoardDuration}
                        onChange={(e) => setSuspectBoardDuration(Number(e.target.value) || 300)}
                        className="w-28 rounded-xl border border-[#D4AF37]/30 bg-black/45 px-3 py-2.5 text-sm font-mono text-[#F3E5AB]"
                      />
                    </div>
                    <button
                      type="button"
                      onClick={() => sendControl('start_round', { durationSec: suspectBoardDuration })}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#991B1B] px-5 py-2.5 text-sm font-bold text-white hover:bg-[#B91C1C] cursor-pointer"
                    >
                      <Play className="h-4 w-4" /> Open Suspect Board Predictions
                    </button>
                    <button
                      type="button"
                      onClick={() => sendControl('score_suspect_board', { pointsPerMatch: 100 })}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#B88F24] to-[#D4AF37] px-5 py-2.5 text-sm font-bold text-[#071510] cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Score Predictions (Keep Pairs Secret)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (
                          window.confirm(
                            'Authorize revealing ALL actual Secret Santa pairs on Projector & Player screens now? (Normally saved for Game 6 Finale!)'
                          )
                        ) {
                          sendControl('authorize_suspect_board_reveal');
                        }
                      }}
                      className="inline-flex items-center gap-2 rounded-xl border border-[#B91C1C]/60 bg-black/40 px-4 py-2.5 text-xs font-semibold text-red-200 hover:bg-[#991B1B]/40 cursor-pointer"
                    >
                      <Eye className="h-4 w-4" /> Authorize Pair Reveal
                    </button>
                  </div>
                </div>
              )}

              {/* GAME 5 */}
              {currentGame === 5 && (
                <div className="dossier-card rounded-2xl p-6 space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">
                        Game 5: The Red Envelope
                      </h2>
                      <p className="text-xs text-[#B8B0A2]">
                        Draw a mystery wax-sealed envelope and award bonus points for live performances.
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <label className="inline-flex items-center gap-2 text-xs text-[#B8B0A2] cursor-pointer">
                        <input
                          type="checkbox"
                          checked={pickRandomPerformer}
                          onChange={(e) => setPickRandomPerformer(e.target.checked)}
                          className="accent-[#D4AF37]"
                        />
                        Auto-pick performer
                      </label>
                      <button
                        type="button"
                        onClick={() =>
                          sendControl('pick_random_envelope', { pickPerformer: pickRandomPerformer })
                        }
                        className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#B91C1C] px-4 py-2.5 text-sm font-bold text-white cursor-pointer"
                      >
                        <Shuffle className="h-4 w-4" /> Draw Random Seal
                      </button>
                    </div>
                  </div>

                  {activeEnvelope && (
                    <RedEnvelopeAnimation envelope={activeEnvelope} performer={activePerformer} />
                  )}

                  {/* Quick Bonus Awarder */}
                  <form
                    onSubmit={handleAwardBonus}
                    className="rounded-2xl border border-[#D4AF37]/30 bg-black/40 p-4 flex flex-wrap items-center gap-3"
                  >
                    <span className="text-xs font-mono uppercase text-[#D4AF37]">Award Bonus:</span>
                    <select
                      value={bonusTargetId}
                      onChange={(e) => setBonusTargetId(e.target.value)}
                      className="flex-1 min-w-[160px] rounded-xl border border-[#D4AF37]/25 bg-[#071510] px-3 py-2 text-sm text-[#F3E5AB]"
                      required
                    >
                      <option value="">Select Participant...</option>
                      {participants.map((p) => (
                        <option key={p._id} value={p._id}>
                          {p.realName} ({p.score} pts)
                        </option>
                      ))}
                    </select>
                    <input
                      type="number"
                      value={bonusPoints}
                      onChange={(e) => setBonusPoints(Number(e.target.value))}
                      className="w-24 rounded-xl border border-[#D4AF37]/25 bg-black/50 px-3 py-2 text-sm font-mono text-[#F3E5AB]"
                    />
                    <button
                      type="submit"
                      className="rounded-xl bg-[#D4AF37] px-4 py-2 text-xs font-bold text-[#071510] cursor-pointer"
                    >
                      + Award Points
                    </button>
                  </form>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {envelopes.map((env) => (
                      <button
                        key={env._id}
                        type="button"
                        onClick={() =>
                          sendControl('open_envelope', {
                            envelopeId: env._id,
                            pickPerformer: pickRandomPerformer,
                          })
                        }
                        className={`rounded-xl border p-3 text-left transition cursor-pointer ${
                          env.opened
                            ? 'border-white/10 bg-black/25 opacity-60'
                            : 'border-[#B91C1C]/50 bg-[#3B0B0B]/40 hover:border-[#D4AF37]'
                        }`}
                      >
                        <p className="font-mono text-[11px] text-[#D4AF37]">{env.label}</p>
                        <p className="text-xs font-semibold text-[#F4EFE6] truncate">{env.title}</p>
                        <p className="text-[10px] text-[#B8B0A2] mt-1">
                          {env.opened ? 'Opened' : 'Tap to Open'}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* GAME 6 */}
              {currentGame === 6 && (
                <div className="dossier-card rounded-2xl p-6 space-y-5">
                  <div>
                    <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">
                      Game 6: The Final Verdict & Secret Santa Reveal
                    </h2>
                    <p className="text-xs text-[#B8B0A2]">
                      Control the finale manually step-by-step on the Projector screen.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <button
                      type="button"
                      onClick={() => sendControl('set_final_stage', { stage: 'leaderboard' })}
                      className="rounded-xl border border-[#D4AF37]/35 bg-black/40 p-3.5 text-left hover:border-[#D4AF37] cursor-pointer"
                    >
                      <p className="font-mono text-xs text-[#D4AF37]">STEP 1</p>
                      <p className="font-semibold text-sm text-[#F4EFE6]">Show Final Leaderboard</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sendControl('set_final_stage', { stage: 'podium' })}
                      className="rounded-xl border border-[#D4AF37]/35 bg-black/40 p-3.5 text-left hover:border-[#D4AF37] cursor-pointer"
                    >
                      <p className="font-mono text-xs text-[#D4AF37]">STEP 2</p>
                      <p className="font-semibold text-sm text-[#F4EFE6]">Announce Top 3 Detectives</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sendControl('start_countdown', { durationSec: 5 })}
                      className="rounded-xl border border-[#B91C1C]/50 bg-[#3B0B0B]/50 p-3.5 text-left hover:border-[#D4AF37] cursor-pointer"
                    >
                      <p className="font-mono text-xs text-red-300">STEP 3</p>
                      <p className="font-semibold text-sm text-[#F4EFE6]">Start 5s Reveal Countdown</p>
                    </button>

                    <button
                      type="button"
                      onClick={() => sendControl('reveal_next_santa')}
                      className="rounded-xl bg-gradient-to-r from-[#B88F24] to-[#D4AF37] p-3.5 text-left text-[#071510] hover:brightness-110 cursor-pointer"
                    >
                      <p className="font-mono text-xs font-bold">
                        STEP 4 ({state?.revealedAssignmentCount || 0}/{state?.assignmentCount || 0})
                      </p>
                      <p className="font-bold text-sm flex items-center gap-1.5">
                        <Gift className="h-4 w-4" />
                        Reveal Next Secret Santa Pair
                      </p>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 2: PARTICIPANTS & PHOTOS */}
        {activeTab === 'participants' && (
          <ParticipantManager
            roomCode={session.roomCode}
            hostToken={session.hostToken}
            participants={participants}
            onStateUpdate={setState}
          />
        )}

        {/* TAB 3: SECRET ASSIGNMENTS */}
        {activeTab === 'assignments' && (
          <SecretAssignmentsManager
            roomCode={session.roomCode}
            hostToken={session.hostToken}
            participants={participants}
            assignments={assignments}
            onStateUpdate={setState}
          />
        )}

        {/* TAB 4: GAME DECKS */}
        {activeTab === 'decks' && (
          <GameDecksManager
            roomCode={session.roomCode}
            hostToken={session.hostToken}
            participants={participants}
            facts={facts}
            clues={clues}
            envelopes={envelopes}
            onStateUpdate={setState}
          />
        )}

        {/* TAB 5: LEADERBOARD & BONUS */}
        {activeTab === 'leaderboard' && (
          <div className="space-y-6">
            <div className="dossier-card rounded-2xl p-6 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">
                  Live Detective Standings
                </h2>
                <p className="text-xs text-[#B8B0A2]">
                  Award manual bonus points or reset scores for a fresh rehearsal.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (
                    window.confirm(
                      'Reset all scores, submissions, and reveal flags while keeping participants, photos, and Secret Santa assignments?'
                    )
                  ) {
                    sendControl('reset_game_progress');
                  }
                }}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/40 bg-red-950/40 px-4 py-2 text-xs font-semibold text-red-200 hover:bg-red-900/50 cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Reset Game Progress
              </button>
            </div>

            <form
              onSubmit={handleAwardBonus}
              className="dossier-card rounded-2xl p-4 flex flex-wrap items-center gap-3"
            >
              <span className="text-xs font-mono uppercase text-[#D4AF37]">Manual Score Adjustment:</span>
              <select
                value={bonusTargetId}
                onChange={(e) => setBonusTargetId(e.target.value)}
                className="flex-1 min-w-[180px] rounded-xl border border-[#D4AF37]/25 bg-[#071510] px-3 py-2 text-sm text-[#F3E5AB]"
                required
              >
                <option value="">Choose Detective...</option>
                {participants.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.realName} ({p.score} pts)
                  </option>
                ))}
              </select>
              <input
                type="number"
                value={bonusPoints}
                onChange={(e) => setBonusPoints(Number(e.target.value))}
                className="w-28 rounded-xl border border-[#D4AF37]/25 bg-black/50 px-3 py-2 text-sm font-mono text-[#F3E5AB]"
              />
              <button
                type="submit"
                className="rounded-xl bg-[#D4AF37] px-5 py-2 text-xs font-bold text-[#071510] cursor-pointer"
              >
                Apply Points
              </button>
            </form>

            <Leaderboard leaderboard={leaderboard} />
          </div>
        )}
      </main>

      {/* QR Code Modal */}
      {showQrModal && (
        <div
          onClick={() => setShowQrModal(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="dossier-card w-full max-w-sm rounded-3xl p-6 text-center space-y-4"
          >
            <h3 className="font-display text-xl font-bold text-[#F3E5AB]">
              Scan to Join Case {session.roomCode}
            </h3>
            <div className="mx-auto inline-block rounded-2xl bg-[#F4EFE6] p-4">
              <QRCodeSVG value={joinUrl} size={220} fgColor="#071912" bgColor="#F4EFE6" />
            </div>
            <p className="font-mono text-xs text-[#B8B0A2] break-all">{joinUrl}</p>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={copyJoinUrl}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#D4AF37] py-2.5 text-xs font-bold text-[#071510] cursor-pointer"
              >
                {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                {copied ? 'Copied!' : 'Copy Join Link'}
              </button>
              <button
                type="button"
                onClick={() => setShowQrModal(false)}
                className="rounded-xl border border-white/20 px-4 py-2.5 text-xs text-[#F4EFE6] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
