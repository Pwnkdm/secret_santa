'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Compass,
  Eye,
  Gift,
  HelpCircle,
  Lock,
  MailOpen,
  Puzzle,
  QrCode,
  ShieldAlert,
  Smartphone,
  Sparkles,
  Trophy,
  Users,
} from 'lucide-react';
import { SnowfallOverlay } from '../common/SnowfallOverlay';
import { SoundToggle } from '../common/SoundToggle';
import { ClassifiedStamp, WaxSealBadge } from '../common/WaxSealBadge';
import { OFFICIAL_PARTICIPANT_COUNT } from '../../data/participants';

const JOIN_STEPS = [
  {
    step: '01',
    title: 'Scan the QR Code or Open the Website',
    desc: 'Scan the QR code shown on the host screen or open the event link in your mobile browser—no app download needed.',
  },
  {
    step: '02',
    title: 'Select Your Name from the Official List',
    desc: `Pick your own profile card from the ${OFFICIAL_PARTICIPANT_COUNT} official detectives. Only confirmed participants can enter.`,
  },
  {
    step: '03',
    title: 'Choose Your Detective Codename',
    desc: 'Enter an undercover codename (like Inspector Frost or Agent Mistletoe) to appear on the live leaderboard and suspect wall.',
  },
  {
    step: '04',
    title: 'Enter the Lobby & Wait for the Host',
    desc: 'Once checked in, watch the projector and your screen as the host kicks off the opening countdown.',
  },
  {
    step: '05',
    title: 'Keep Your Phone Ready',
    desc: 'Every puzzle, guessing round, and Suspect Board prediction is submitted directly from your phone in real time.',
  },
];

const GUIDE_ROUNDS = [
  {
    number: 1,
    code: 'ROUND 01',
    title: 'THE INVESTIGATION BEGINS',
    icon: QrCode,
    accent: 'text-[#F3E5AB]',
    badge: 'Check-In & Briefing',
    points: [
      'Join the game using the QR code or room code.',
      'Introduce yourself using your chosen detective codename.',
      'Explore the live participant lobby as all 14 detectives appear.',
      'Get ready for the opening countdown to launch the mystery.',
    ],
  },
  {
    number: 2,
    code: 'ROUND 02',
    title: 'THE ANONYMOUS WITNESS',
    icon: Eye,
    accent: 'text-amber-300',
    badge: 'Suspect Deduction',
    points: [
      'Read anonymous facts shared by participants.',
      'Study the clues and available participant photographs.',
      'Guess which colleague the fact belongs to.',
      'Submit your answer before the round timer ends.',
    ],
  },
  {
    number: 3,
    code: 'ROUND 03',
    title: 'DECODE THE CHRISTMAS CLUES',
    icon: Puzzle,
    accent: 'text-emerald-300',
    badge: 'Holiday Ciphers',
    points: [
      'Solve Christmas-themed riddles, emoji puzzles, number codes, missing-letter challenges, and word scrambles.',
      'Watch for optional hints if the host releases one.',
      'Submit your decoded answers within the given time.',
      'Correct answers earn points on the live scoreboard.',
    ],
  },
  {
    number: 4,
    code: 'ROUND 04',
    title: 'THE SUSPECT BOARD',
    icon: Compass,
    accent: 'text-red-300',
    badge: 'Main Investigation',
    points: [
      'Predict who is whose Secret Santa across the team.',
      'Examine the available suspects on the evidence board.',
      'Submit and update your predictions before the timer locks.',
      'Keep your theories ready—true pairs remain classified until the final reveal!',
    ],
  },
  {
    number: 5,
    code: 'ROUND 05',
    title: 'THE RED ENVELOPE',
    icon: MailOpen,
    accent: 'text-[#F3E5AB]',
    badge: 'Spotlight Challenge',
    points: [
      'Watch as the host breaks the wax seal on a mystery envelope.',
      'Complete the funny, musical, or creative task if selected.',
      'The host may award bonus points for participation and performance.',
    ],
  },
  {
    number: 6,
    code: 'ROUND 06',
    title: 'THE FINAL VERDICT',
    icon: Gift,
    accent: 'text-emerald-300',
    badge: 'Grand Finale',
    points: [
      'Check the final leaderboard standings.',
      'Discover and celebrate the top detectives.',
      'Witness the dramatic one-by-one Secret Santa reveal.',
      'Find out who was secretly assigned to whom!',
    ],
  },
];

const GAME_RULES = [
  'Every participant must use their own registered name.',
  'Do not share answers or clues with other players unless the host allows it.',
  'Submit answers before the round timer expires.',
  'One participant should use one device/session wherever possible.',
  'Respect everyone. No inappropriate or offensive challenges.',
  "Follow the host's instructions throughout the game.",
  'Most importantly, have fun and enjoy the mystery!',
];

const REMINDERS = [
  'Keep your phone charged throughout the event.',
  'Maintain a stable internet connection (Wi-Fi or mobile data).',
  'Do not refresh or leave the game unnecessarily during an active round.',
  'If you face a technical issue or need to switch devices, inform the host.',
  'Keep your Secret Santa identity confidential until the official reveal.',
  'Pay attention—every detail could be a clue!',
];

export function PlayerGuide() {
  const router = useRouter();
  const [activeRound, setActiveRound] = useState(1);
  const [expandedSections, setExpandedSections] = useState({
    join: true,
    rules: true,
    points: true,
    reminders: true,
  });
  const [roomCode, setRoomCode] = useState('');

  const toggleSection = (key) => {
    setExpandedSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectedRoundData = GUIDE_ROUNDS.find((r) => r.number === activeRound) || GUIDE_ROUNDS[0];

  const handleReadyPlay = (e) => {
    e?.preventDefault();
    const cleaned = roomCode.trim().toUpperCase();
    router.push(cleaned ? `/play/${cleaned}` : '/play');
  };

  return (
    <div className="bg-mystery-radial relative min-h-screen text-[#F4EFE6] flex flex-col">
      <SnowfallOverlay density={22} />

      {/* Sticky Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[#D4AF37]/20 bg-[#050807]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-3.5">
          <div className="flex items-center gap-3">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#0A2018] px-3 py-1.5 text-xs font-medium text-[#F3E5AB] hover:border-[#D4AF37] transition"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              <span>Back to Home</span>
            </Link>
            <div className="hidden sm:block">
              <p className="font-display text-xs font-bold tracking-[0.2em] text-[#F3E5AB]">
                PLAYER GUIDE • MISSION BRIEFING
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <SoundToggle />
            <Link
              href="/play"
              className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#991B1B] to-[#B91C1C] px-4 py-1.5 text-xs font-bold text-[#F4EFE6] shadow-md hover:brightness-110 transition"
            >
              <span>Let&apos;s Play</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10 mx-auto w-full max-w-5xl flex-1 px-4 py-8 md:py-10 space-y-8">
        {/* SECTION 1: WELCOME, DETECTIVE! */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45 }}
          className="dossier-card relative overflow-hidden rounded-3xl p-6 md:p-10 border-[#D4AF37]/40"
        >
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-3 max-w-2xl">
              <div className="flex flex-wrap items-center gap-2.5">
                <ClassifiedStamp text="CLASSIFIED BRIEFING" />
                <span className="rounded-full border border-[#D4AF37]/40 bg-[#0C241B] px-3 py-0.5 font-mono text-[11px] font-bold text-[#F3E5AB]">
                  {OFFICIAL_PARTICIPANT_COUNT} DETECTIVES
                </span>
              </div>

              <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-extrabold gold-shimmer-text leading-tight">
                Welcome, Detective!
              </h1>

              <p className="font-serif italic text-lg md:text-xl text-[#F4EFE6]">
                Welcome to <strong>THE SECRET FILES 2026</strong>. Everyone has a secret. Everyone is
                a suspect.
              </p>

              <p className="text-sm md:text-base text-[#B8B0A2] leading-relaxed">
                Your mission is to investigate, solve clues, identify fellow participants, and uncover
                the mystery behind this year&apos;s Secret Santa. No special skills are required—just
                observation, creativity, and a little detective instinct.
              </p>
            </div>

            <div className="flex md:flex-col items-center justify-center gap-3 shrink-0 rounded-2xl border border-[#D4AF37]/25 bg-black/35 p-5 text-center">
              <WaxSealBadge label="26" size="lg" />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-[#D4AF37]">
                  Case File #1225
                </p>
                <p className="text-xs text-[#B8B0A2] mt-0.5">6 Rounds • ~45–60 Min</p>
              </div>
            </div>
          </div>
        </motion.section>

        {/* SECTION 2: HOW TO JOIN */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.08 }}
          className="dossier-card rounded-3xl overflow-hidden"
        >
          <button
            type="button"
            onClick={() => toggleSection('join')}
            className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left hover:bg-white/[0.02] transition cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F3E5AB]">
                <Smartphone className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF37]">
                  Section 02 • Check-In Protocol
                </p>
                <h2 className="font-display text-xl md:text-2xl font-bold text-[#F3E5AB]">
                  How to Join the Investigation
                </h2>
              </div>
            </div>
            <ChevronDown
              className={`h-5 w-5 text-[#D4AF37] transition-transform ${
                expandedSections.join ? 'rotate-180' : ''
              }`}
            />
          </button>

          <AnimatePresence initial={false}>
            {expandedSections.join && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="border-t border-[#D4AF37]/15 px-6 pb-6 pt-5 space-y-4"
              >
                <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
                  {JOIN_STEPS.map((item) => (
                    <div
                      key={item.step}
                      className="rounded-2xl border border-[#D4AF37]/20 bg-black/35 p-4 flex flex-col justify-between"
                    >
                      <div>
                        <span className="font-mono text-xs font-bold text-[#D4AF37]">
                          STEP {item.step}
                        </span>
                        <h3 className="mt-1.5 font-display text-sm font-bold text-[#F4EFE6]">
                          {item.title}
                        </h3>
                        <p className="mt-1.5 text-xs text-[#B8B0A2] leading-relaxed">{item.desc}</p>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="rounded-2xl border border-[#B91C1C]/50 bg-[#3B0B0B]/45 px-4 py-3 flex items-start gap-3">
                  <ShieldAlert className="h-5 w-5 text-[#F3E5AB] shrink-0 mt-0.5" />
                  <p className="text-xs md:text-sm text-[#F4EFE6]">
                    <strong className="text-[#F3E5AB]">Important:</strong> Each participant must join
                    using their own official name. Do not join on behalf of another participant.
                  </p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </motion.section>

        {/* SECTION 3: THE SIX GAME ROUNDS (INTERACTIVE EXPLORER + PROGRESS INDICATOR) */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.14 }}
          className="dossier-card rounded-3xl p-6 md:p-8 space-y-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF37]">
                Section 03 • Interactive Mission Timeline
              </p>
              <h2 className="font-display text-2xl md:text-3xl font-bold text-[#F3E5AB]">
                The Six Game Rounds
              </h2>
            </div>
            <span className="rounded-full border border-[#D4AF37]/35 bg-black/40 px-3.5 py-1 font-mono text-xs text-[#F3E5AB]">
              Round {activeRound} of {GUIDE_ROUNDS.length}
            </span>
          </div>

          {/* 6-Round Progress Indicator */}
          <div className="space-y-2">
            <div className="h-2 w-full overflow-hidden rounded-full bg-black/50">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#8A6D20] via-[#D4AF37] to-[#F3E5AB] transition-all duration-300"
                style={{ width: `${(activeRound / GUIDE_ROUNDS.length) * 100}%` }}
              />
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 pt-1">
              {GUIDE_ROUNDS.map((round) => {
                const isSelected = activeRound === round.number;
                const isPassed = round.number < activeRound;
                return (
                  <button
                    key={round.number}
                    type="button"
                    onClick={() => setActiveRound(round.number)}
                    className={`rounded-xl border px-2.5 py-2 text-left transition cursor-pointer ${
                      isSelected
                        ? 'border-[#D4AF37] bg-[#0F2C21] text-[#F3E5AB] shadow-lg'
                        : isPassed
                          ? 'border-emerald-500/35 bg-emerald-950/25 text-emerald-200 hover:border-[#D4AF37]/50'
                          : 'border-white/10 bg-black/35 text-[#B8B0A2] hover:border-[#D4AF37]/40 hover:text-[#F4EFE6]'
                    }`}
                  >
                    <p className="font-mono text-[10px] font-bold">{round.code}</p>
                    <p className="truncate text-[11px] font-semibold mt-0.5">{round.badge}</p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected Round Spotlight Card */}
          <AnimatePresence mode="wait">
            <motion.div
              key={selectedRoundData.number}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.22 }}
              className="rounded-2xl border border-[#D4AF37]/35 bg-gradient-to-br from-[#0F2C21]/90 via-[#091B14]/95 to-black/80 p-5 md:p-7"
            >
              <div className="flex flex-wrap items-start justify-between gap-4 mb-4">
                <div className="flex items-center gap-3.5">
                  <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#D4AF37]/45 bg-black/45">
                    <selectedRoundData.icon className={`h-6 w-6 ${selectedRoundData.accent}`} />
                  </div>
                  <div>
                    <p className="font-mono text-xs font-bold uppercase tracking-widest text-[#D4AF37]">
                      {selectedRoundData.code} • {selectedRoundData.badge}
                    </p>
                    <h3 className="font-display text-xl md:text-2xl font-bold text-[#F4EFE6]">
                      {selectedRoundData.title}
                    </h3>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={activeRound === 1}
                    onClick={() => setActiveRound((r) => Math.max(1, r - 1))}
                    className="rounded-lg border border-white/15 bg-black/40 px-3 py-1.5 text-xs text-[#B8B0A2] hover:text-[#F3E5AB] disabled:opacity-35 cursor-pointer"
                  >
                    Prev
                  </button>
                  <button
                    type="button"
                    disabled={activeRound === GUIDE_ROUNDS.length}
                    onClick={() => setActiveRound((r) => Math.min(GUIDE_ROUNDS.length, r + 1))}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#D4AF37] px-3 py-1.5 text-xs font-bold text-[#071510] disabled:opacity-35 cursor-pointer"
                  >
                    Next <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {selectedRoundData.points.map((pt, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2.5 rounded-xl border border-white/10 bg-black/35 p-3.5 text-sm text-[#F4EFE6]/90"
                  >
                    <Sparkles className="h-4 w-4 text-[#D4AF37] shrink-0 mt-0.5" />
                    <span>{pt}</span>
                  </li>
                ))}
              </ul>
            </motion.div>
          </AnimatePresence>

          {/* Compact All-Rounds Overview Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-1">
            {GUIDE_ROUNDS.map((round) => {
              const Icon = round.icon;
              const active = round.number === activeRound;
              return (
                <button
                  key={round.number}
                  type="button"
                  onClick={() => setActiveRound(round.number)}
                  className={`rounded-2xl border p-4 text-left transition cursor-pointer ${
                    active
                      ? 'border-[#D4AF37]/70 bg-[#0D251C]'
                      : 'border-white/10 bg-black/30 hover:border-[#D4AF37]/40'
                  }`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <span className="font-mono text-[11px] font-bold text-[#D4AF37]">
                      {round.code}
                    </span>
                    <Icon className={`h-4 w-4 ${round.accent}`} />
                  </div>
                  <p className="font-display text-sm font-bold text-[#F3E5AB]">{round.title}</p>
                  <p className="mt-1 text-xs text-[#B8B0A2] line-clamp-2">{round.points[0]}</p>
                </button>
              );
            })}
          </div>
        </motion.section>

        {/* SECTION 4 & 5: GAME RULES + POINTS AND WINNING */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Section 4: Game Rules */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.2 }}
            className="lg:col-span-7 dossier-card rounded-3xl overflow-hidden"
          >
            <button
              type="button"
              onClick={() => toggleSection('rules')}
              className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left hover:bg-white/[0.02] transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B1A1A]/35 border border-[#B91C1C]/50 text-[#F3E5AB]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF37]">
                    Section 04 • Code of Conduct
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#F3E5AB]">Game Rules</h2>
                </div>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-[#D4AF37] transition-transform ${
                  expandedSections.rules ? 'rotate-180' : ''
                }`}
              />
            </button>

            {expandedSections.rules && (
              <div className="border-t border-[#D4AF37]/15 px-6 pb-6 pt-4 space-y-2.5">
                {GAME_RULES.map((rule, idx) => (
                  <div
                    key={idx}
                    className="flex items-start gap-3 rounded-xl border border-white/10 bg-black/35 px-3.5 py-2.5"
                  >
                    <span className="font-mono text-xs font-bold text-[#D4AF37] mt-0.5">
                      0{idx + 1}
                    </span>
                    <p className="text-sm text-[#F4EFE6]/90">{rule}</p>
                  </div>
                ))}
              </div>
            )}
          </motion.section>

          {/* Section 5: Points and Winning */}
          <motion.section
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45, delay: 0.25 }}
            className="lg:col-span-5 dossier-card rounded-3xl overflow-hidden flex flex-col"
          >
            <button
              type="button"
              onClick={() => toggleSection('points')}
              className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left hover:bg-white/[0.02] transition cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F3E5AB]">
                  <Trophy className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF37]">
                    Section 05 • Scoring
                  </p>
                  <h2 className="font-display text-xl font-bold text-[#F3E5AB]">
                    Points &amp; Winning
                  </h2>
                </div>
              </div>
              <ChevronDown
                className={`h-5 w-5 text-[#D4AF37] transition-transform ${
                  expandedSections.points ? 'rotate-180' : ''
                }`}
              />
            </button>

            {expandedSections.points && (
              <div className="border-t border-[#D4AF37]/15 px-6 pb-6 pt-4 space-y-3 flex-1">
                {[
                  'Correct answers across rounds earn points configured by the host.',
                  'Faster correct answers may receive bonus points if enabled by the host.',
                  'Red Envelope challenges may award bonus points for creativity and participation.',
                  'The live leaderboard reflects accumulated scores across the entire event.',
                  'The highest-scoring detectives receive top honors during The Final Verdict.',
                ].map((line, i) => (
                  <div
                    key={i}
                    className="flex items-start gap-2.5 rounded-xl border border-[#D4AF37]/15 bg-black/35 p-3 text-sm text-[#F4EFE6]/90"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                    <span>{line}</span>
                  </div>
                ))}
              </div>
            )}
          </motion.section>
        </div>

        {/* SECTION 6: IMPORTANT REMINDERS */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.3 }}
          className="dossier-card rounded-3xl overflow-hidden"
        >
          <button
            type="button"
            onClick={() => toggleSection('reminders')}
            className="w-full flex items-center justify-between gap-4 px-6 py-5 text-left hover:bg-white/[0.02] transition cursor-pointer"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-900/40 border border-emerald-400/40 text-emerald-200">
                <HelpCircle className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF37]">
                  Section 06 • Field Checklist
                </p>
                <h2 className="font-display text-xl font-bold text-[#F3E5AB]">
                  Important Reminders
                </h2>
              </div>
            </div>
            <ChevronDown
              className={`h-5 w-5 text-[#D4AF37] transition-transform ${
                expandedSections.reminders ? 'rotate-180' : ''
              }`}
            />
          </button>

          {expandedSections.reminders && (
            <div className="border-t border-[#D4AF37]/15 px-6 pb-6 pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {REMINDERS.map((rem, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-white/10 bg-black/35 p-3.5 flex items-start gap-2.5 text-xs md:text-sm text-[#B8B0A2]"
                >
                  <Lock className="h-4 w-4 text-[#B91C1C] shrink-0 mt-0.5" />
                  <span className="text-[#F4EFE6]/90">{rem}</span>
                </div>
              ))}
            </div>
          )}
        </motion.section>

        {/* FINAL READY CTA */}
        <motion.section
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.35 }}
          className="rounded-3xl border-2 border-[#D4AF37]/50 bg-gradient-to-r from-[#3B0B0B]/80 via-[#0C241B]/95 to-[#071510] p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-2xl"
        >
          <div className="text-center md:text-left">
            <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#D4AF37]">
              Briefing Complete
            </p>
            <h2 className="mt-1 font-display text-2xl md:text-3xl font-bold text-[#F3E5AB]">
              Ready to Enter the Investigation?
            </h2>
            <p className="mt-1 text-sm text-[#B8B0A2] flex items-center justify-center md:justify-start gap-2">
              <Users className="h-4 w-4 text-[#D4AF37]" />
              <span>Select your profile from the {OFFICIAL_PARTICIPANT_COUNT} official detectives.</span>
            </p>
          </div>

          <form
            onSubmit={handleReadyPlay}
            className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 w-full md:w-auto"
          >
            <input
              type="text"
              value={roomCode}
              onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
              placeholder="ROOM CODE (OPTIONAL)"
              maxLength={8}
              className="rounded-xl border border-[#D4AF37]/35 bg-black/50 px-4 py-3.5 text-center font-mono text-xs font-bold uppercase tracking-widest text-[#F3E5AB] placeholder:text-[#B8B0A2]/50 focus:border-[#D4AF37] focus:outline-none"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B88F24] to-[#D4AF37] px-6 py-3.5 text-sm font-bold text-[#071510] shadow-lg hover:brightness-110 transition cursor-pointer whitespace-nowrap"
            >
              <span>I&apos;m Ready, Let&apos;s Play</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <Link
              href="/"
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-white/20 bg-black/35 px-4 py-3.5 text-xs font-semibold text-[#F4EFE6] hover:border-[#D4AF37]/50 transition text-center"
            >
              Back to Home
            </Link>
          </form>
        </motion.section>
      </main>
    </div>
  );
}
