'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ShieldAlert,
  Smartphone,
  MonitorPlay,
  Sparkles,
  ArrowRight,
  Lock,
  Search,
  Gift,
  BookOpen,
} from 'lucide-react';
import { SnowfallOverlay } from './common/SnowfallOverlay';
import { SoundToggle } from './common/SoundToggle';
import { ClassifiedStamp, WaxSealBadge } from './common/WaxSealBadge';
import { ParticipantAvatar } from './common/ParticipantAvatar';
import { GAMES } from './games/GameMetadata';
import { participants as officialParticipants, OFFICIAL_PARTICIPANT_COUNT } from '../data/participants';

export function LandingPage() {
  const router = useRouter();
  const [joinCode, setJoinCode] = useState('');
  const [projectorCode, setProjectorCode] = useState('');

  const handlePlayerGo = (e) => {
    e.preventDefault();
    const cleaned = joinCode.trim().toUpperCase();
    router.push(cleaned ? `/play/${cleaned}` : '/play');
  };

  const handleProjectorGo = (e) => {
    e.preventDefault();
    const cleaned = projectorCode.trim().toUpperCase();
    router.push(cleaned ? `/projector/${cleaned}` : '/projector');
  };

  return (
    <div className="bg-mystery-radial relative min-h-screen text-[#F4EFE6] flex flex-col">
      <SnowfallOverlay density={28} />

      {/* Header */}
      <header className="relative z-10 mx-auto flex w-full max-w-7xl items-center justify-between px-5 py-5">
        <div className="flex items-center gap-3">
          <WaxSealBadge label="26" size="sm" />
          <div>
            <p className="font-display text-sm font-bold tracking-[0.2em] text-[#F3E5AB]">
              THE SECRET FILES 2026
            </p>
            <p className="text-[11px] font-mono uppercase tracking-widest text-[#B8B0A2]">
              Holiday Mystery Game Show
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Link
            href="/how-to-play"
            className="inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/45 bg-[#0C241B]/90 px-3.5 py-1.5 text-xs font-semibold text-[#F3E5AB] hover:border-[#D4AF37] hover:bg-[#13382A] transition"
          >
            <BookOpen className="h-3.5 w-3.5 text-[#D4AF37]" />
            <span>How to Play</span>
          </Link>
          <SoundToggle />
        </div>
      </header>

      {/* Hero Section */}
      <main className="relative z-10 mx-auto w-full max-w-7xl flex-1 px-5 pb-16 pt-4 md:pt-8">
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="text-center max-w-4xl mx-auto"
        >
          <div className="mb-4 flex flex-wrap items-center justify-center gap-3">
            <ClassifiedStamp text="CASE FILE #1225-26" />
            <span className="rounded-full border border-[#D4AF37]/45 bg-[#0C241B]/90 px-3.5 py-0.5 text-[11px] font-mono font-bold uppercase tracking-widest text-[#F3E5AB]">
              {OFFICIAL_PARTICIPANT_COUNT} DETECTIVES
            </span>
            <span className="rounded-full border border-[#D4AF37]/35 bg-[#0C241B]/80 px-3 py-0.5 text-[11px] font-mono uppercase tracking-widest text-[#B8B0A2]">
              45–60 Min Live Event
            </span>
          </div>

          <h1 className="font-display text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight gold-shimmer-text leading-[1.06]">
            THE SECRET FILES 2026
          </h1>

          <p className="mt-4 font-serif italic text-xl sm:text-2xl md:text-3xl text-[#F4EFE6]/90">
            “Everyone has a secret. Everyone is a suspect.”
          </p>

          <p className="mt-4 mx-auto max-w-2xl text-sm md:text-base text-[#B8B0A2] leading-relaxed">
            An interactive office Secret Santa mystery experience combining live detective puzzles,
            real team photography, suspect boards, wax-sealed challenges, and a synchronized
            cinematic finale.
          </p>

          {/* Official 14 Detectives Strip */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
            {officialParticipants.map((p) => (
              <div
                key={p.id}
                title={p.name}
                className="flex flex-col items-center gap-1"
              >
                <ParticipantAvatar participant={p} size="xs" ring="gold" />
                <span className="text-[10px] font-mono text-[#B8B0A2]">{p.name}</span>
              </div>
            ))}
          </div>

          {/* Primary Player Guide Entry Point */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/how-to-play"
              className="inline-flex items-center gap-2 rounded-full border border-[#D4AF37]/60 bg-gradient-to-r from-[#0F2C21] via-[#13382A] to-[#0F2C21] px-6 py-3 text-sm font-bold text-[#F3E5AB] shadow-[0_0_25px_rgba(212,175,55,0.18)] hover:border-[#D4AF37] hover:brightness-110 transition"
            >
              <BookOpen className="h-4 w-4 text-[#D4AF37]" />
              <span>HOW TO PLAY • PLAYER GUIDE</span>
              <ArrowRight className="h-4 w-4 text-[#D4AF37]" />
            </Link>
            <Link
              href="/play"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#B88F24] to-[#D4AF37] px-6 py-3 text-sm font-bold text-[#071510] shadow-lg hover:brightness-110 transition"
            >
              <Smartphone className="h-4 w-4" />
              <span>Join Investigation</span>
            </Link>
          </div>
        </motion.div>

        {/* Three Application Modes */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.15 }}
          className="mt-12 grid grid-cols-1 lg:grid-cols-3 gap-6"
        >
          {/* Mode 1: Host Dashboard */}
          <div className="dossier-card rounded-3xl p-6 md:p-7 flex flex-col justify-between border-[#D4AF37]/35 hover:border-[#D4AF37]/70 transition">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#8B1A1A]/30 border border-[#B91C1C]/50 text-[#F3E5AB]">
                  <ShieldAlert className="h-6 w-6" />
                </div>
                <span className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF37]">
                  Mode 01 • Control
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">Host Dashboard</h2>
              <p className="mt-2 text-sm text-[#B8B0A2] leading-relaxed">
                Create the room, upload real participant photos, import confidential Secret Santa
                assignments, control timers, and direct the live show.
              </p>
            </div>

            <button
              type="button"
              onClick={() => router.push('/host')}
              className="mt-6 w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#991B1B] to-[#B91C1C] px-5 py-3.5 text-sm font-semibold text-[#F4EFE6] shadow-lg shadow-red-950/50 hover:brightness-110 transition cursor-pointer"
            >
              <span>Open Host Command Center</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Mode 2: Player Mode */}
          <div className="dossier-card rounded-3xl p-6 md:p-7 flex flex-col justify-between border-[#D4AF37]/35 hover:border-[#D4AF37]/70 transition">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#D4AF37]/15 border border-[#D4AF37]/40 text-[#F3E5AB]">
                  <Smartphone className="h-6 w-6" />
                </div>
                <span className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF37]">
                  Mode 02 • Mobile
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">Player Mode</h2>
              <p className="mt-2 text-sm text-[#B8B0A2] leading-relaxed">
                Scan the event QR code or enter the Case Room Code to claim your profile, pick your
                codename, submit answers, and solve the Suspect Board.
              </p>
            </div>

            <form onSubmit={handlePlayerGo} className="mt-6 flex gap-2">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="ROOM CODE"
                maxLength={8}
                className="w-36 rounded-xl border border-[#D4AF37]/30 bg-black/45 px-3.5 py-3 text-center font-mono text-sm font-bold uppercase tracking-widest text-[#F3E5AB] placeholder:text-[#B8B0A2]/40 focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#B88F24] to-[#D4AF37] px-4 py-3 text-sm font-bold text-[#071510] hover:brightness-110 transition cursor-pointer"
              >
                <span>Join Case</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>

          {/* Mode 3: Projector Mode */}
          <div className="dossier-card rounded-3xl p-6 md:p-7 flex flex-col justify-between border-[#D4AF37]/35 hover:border-[#D4AF37]/70 transition">
            <div>
              <div className="flex items-center justify-between mb-4">
                <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-900/40 border border-emerald-400/40 text-emerald-200">
                  <MonitorPlay className="h-6 w-6" />
                </div>
                <span className="font-mono text-[11px] uppercase tracking-widest text-[#D4AF37]">
                  Mode 03 • Big Screen
                </span>
              </div>
              <h2 className="font-display text-2xl font-bold text-[#F3E5AB]">Projector Mode</h2>
              <p className="mt-2 text-sm text-[#B8B0A2] leading-relaxed">
                Launch the synchronized widescreen cinema view for the office TV or projector with
                suspenseful reveals, live leaderboards, and finale animations.
              </p>
            </div>

            <form onSubmit={handleProjectorGo} className="mt-6 flex gap-2">
              <input
                type="text"
                value={projectorCode}
                onChange={(e) => setProjectorCode(e.target.value.toUpperCase())}
                placeholder="ROOM CODE"
                maxLength={8}
                className="w-36 rounded-xl border border-[#D4AF37]/30 bg-black/45 px-3.5 py-3 text-center font-mono text-sm font-bold uppercase tracking-widest text-[#F3E5AB] placeholder:text-[#B8B0A2]/40 focus:border-[#D4AF37] focus:outline-none"
              />
              <button
                type="submit"
                className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-[#D4AF37]/50 bg-[#0F2C21] px-4 py-3 text-sm font-semibold text-[#F3E5AB] hover:bg-[#163D2E] transition cursor-pointer"
              >
                <span>Launch Screen</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </div>
        </motion.div>

        {/* Six-Round Event Dossier */}
        <motion.section
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.3 }}
          className="mt-14 dossier-card rounded-3xl p-6 md:p-8"
        >
          <div className="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <p className="text-xs font-mono uppercase tracking-[0.25em] text-[#D4AF37]">
                Evening Dossier • 6 Interactive Rounds
              </p>
              <h3 className="font-display text-2xl font-bold text-[#F4EFE6]">
                The Investigation Sequence
              </h3>
            </div>
            <div className="flex items-center gap-4 text-xs text-[#B8B0A2]">
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 text-[#B91C1C]" /> Assignments Confidential
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Search className="h-3.5 w-3.5 text-[#D4AF37]" /> Real Team Photos
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Gift className="h-3.5 w-3.5 text-emerald-400" /> Live Finale
              </span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {GAMES.map((g) => (
              <div
                key={g.number}
                className="rounded-2xl border border-[#D4AF37]/15 bg-black/30 p-4 hover:border-[#D4AF37]/40 transition"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-mono text-xs font-bold text-[#D4AF37]">
                    ROUND 0{g.number}
                  </span>
                  <span className="text-[11px] font-mono text-[#B8B0A2]">{g.durationHint}</span>
                </div>
                <h4 className="font-display text-base font-bold text-[#F3E5AB] flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-[#B91C1C] shrink-0" />
                  {g.title}
                </h4>
                <p className="mt-1.5 text-xs text-[#B8B0A2] leading-relaxed">{g.subtitle}</p>
              </div>
            ))}
          </div>
        </motion.section>
      </main>
    </div>
  );
}
