'use client';

import { useState } from 'react';
import { Plus, Trash2, HelpCircle, Puzzle, Mail } from 'lucide-react';
import { api } from '../../utils/api';
import { CLUE_TYPE_LABELS, ENVELOPE_TYPE_LABELS } from '../games/GameMetadata';
import { ParticipantAvatar } from '../common/ParticipantAvatar';

export function GameDecksManager({
  roomCode,
  hostToken,
  participants = [],
  facts = [],
  clues = [],
  envelopes = [],
  onStateUpdate,
}) {
  const [factText, setFactText] = useState('');
  const [factTargetId, setFactTargetId] = useState('');
  const [factPoints, setFactPoints] = useState(100);
  const [factTime, setFactTime] = useState(30);

  const [clueForm, setClueForm] = useState({
    type: 'emoji',
    title: '',
    prompt: '',
    hint: '',
    answer: '',
    acceptableAnswers: '',
    points: 150,
    timeLimitSec: 40,
  });

  const [envForm, setEnvForm] = useState({
    label: '',
    challengeType: 'office_incident',
    title: '',
    prompt: '',
    bonusPoints: 100,
  });

  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const handleAddFact = async (e) => {
    e.preventDefault();
    if (!factText.trim() || !factTargetId) return;
    setBusy(true);
    setError('');
    try {
      const { state } = await api.addFact(roomCode, hostToken, {
        factText,
        participantId: factTargetId,
        points: Number(factPoints),
        timeLimitSec: Number(factTime),
      });
      onStateUpdate(state);
      setFactText('');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddClue = async (e) => {
    e.preventDefault();
    if (!clueForm.prompt.trim() || !clueForm.answer.trim()) return;
    setBusy(true);
    setError('');
    try {
      const { state } = await api.addClue(roomCode, hostToken, clueForm);
      onStateUpdate(state);
      setClueForm({
        type: 'emoji',
        title: '',
        prompt: '',
        hint: '',
        answer: '',
        acceptableAnswers: '',
        points: 150,
        timeLimitSec: 40,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleAddEnvelope = async (e) => {
    e.preventDefault();
    if (!envForm.title.trim() || !envForm.prompt.trim()) return;
    setBusy(true);
    setError('');
    try {
      const { state } = await api.addEnvelope(roomCode, hostToken, envForm);
      onStateUpdate(state);
      setEnvForm({
        label: '',
        challengeType: 'office_incident',
        title: '',
        prompt: '',
        bonusPoints: 100,
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const participantById = new Map(participants.map((p) => [p._id, p]));

  return (
    <div className="space-y-8">
      {error && (
        <div className="rounded-xl border border-red-500/50 bg-red-950/50 px-4 py-3 text-sm text-red-200">
          {error}
        </div>
      )}

      {/* Game 2: Anonymous Facts */}
      <section className="dossier-card rounded-2xl p-5 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#F3E5AB] flex items-center gap-2">
          <HelpCircle className="h-5 w-5 text-[#D4AF37]" />
          Game 2 Deck — Anonymous Witness Facts ({facts.length})
        </h3>

        <form onSubmit={handleAddFact} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <input
            type="text"
            value={factText}
            onChange={(e) => setFactText(e.target.value)}
            placeholder='e.g. "I once travelled 500 km just to attend a concert."'
            className="md:col-span-5 rounded-xl border border-[#D4AF37]/25 bg-black/45 px-3.5 py-2.5 text-sm text-[#F4EFE6]"
            required
          />
          <select
            value={factTargetId}
            onChange={(e) => setFactTargetId(e.target.value)}
            className="md:col-span-3 rounded-xl border border-[#D4AF37]/25 bg-[#071510] px-3 py-2.5 text-sm text-[#F3E5AB]"
            required
          >
            <option value="">Belongs to...</option>
            {participants.map((p) => (
              <option key={p._id} value={p._id}>
                {p.realName}
              </option>
            ))}
          </select>
          <input
            type="number"
            value={factPoints}
            onChange={(e) => setFactPoints(e.target.value)}
            title="Points"
            className="md:col-span-1 rounded-xl border border-[#D4AF37]/25 bg-black/45 px-2.5 py-2.5 text-sm text-[#F4EFE6]"
          />
          <input
            type="number"
            value={factTime}
            onChange={(e) => setFactTime(e.target.value)}
            title="Seconds"
            className="md:col-span-1 rounded-xl border border-[#D4AF37]/25 bg-black/45 px-2.5 py-2.5 text-sm text-[#F4EFE6]"
          />
          <button
            type="submit"
            disabled={busy || participants.length === 0}
            className="md:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-[#D4AF37] px-3 py-2.5 text-sm font-bold text-[#071510] hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Fact
          </button>
        </form>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {facts.map((f, idx) => {
            const owner = participantById.get(f.participantId);
            return (
              <div
                key={f._id}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/35 px-3.5 py-2.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="font-mono text-xs text-[#D4AF37]">#{idx + 1}</span>
                  {owner && <ParticipantAvatar participant={owner} size="xs" />}
                  <div className="min-w-0">
                    <p className="text-sm text-[#F4EFE6] truncate">“{f.factText}”</p>
                    <p className="text-[11px] text-[#B8B0A2]">
                      Witness: <span className="text-[#F3E5AB]">{owner?.realName || f.ownerName}</span> •{' '}
                      {f.points} pts • {f.timeLimitSec}s
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => api.deleteFact(roomCode, hostToken, f._id).then((d) => onStateUpdate(d.state))}
                  className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
          {facts.length === 0 && (
            <p className="text-xs text-[#B8B0A2]">Add facts about your team members above!</p>
          )}
        </div>
      </section>

      {/* Game 3: Christmas Clues */}
      <section className="dossier-card rounded-2xl p-5 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#F3E5AB] flex items-center gap-2">
          <Puzzle className="h-5 w-5 text-[#D4AF37]" />
          Game 3 Deck — Decode the Christmas Clues ({clues.length})
        </h3>

        <form onSubmit={handleAddClue} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <select
            value={clueForm.type}
            onChange={(e) => setClueForm({ ...clueForm, type: e.target.value })}
            className="md:col-span-3 rounded-xl border border-[#D4AF37]/25 bg-[#071510] px-3 py-2.5 text-sm text-[#F3E5AB]"
          >
            {Object.entries(CLUE_TYPE_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={clueForm.prompt}
            onChange={(e) => setClueForm({ ...clueForm, prompt: e.target.value })}
            placeholder="Clue prompt / puzzle *"
            className="md:col-span-5 rounded-xl border border-[#D4AF37]/25 bg-black/45 px-3.5 py-2.5 text-sm text-[#F4EFE6]"
            required
          />
          <input
            type="text"
            value={clueForm.answer}
            onChange={(e) => setClueForm({ ...clueForm, answer: e.target.value })}
            placeholder="Exact Answer *"
            className="md:col-span-2 rounded-xl border border-[#D4AF37]/25 bg-black/45 px-3.5 py-2.5 text-sm text-[#F4EFE6]"
            required
          />
          <input
            type="text"
            value={clueForm.hint}
            onChange={(e) => setClueForm({ ...clueForm, hint: e.target.value })}
            placeholder="Hint (optional)"
            className="md:col-span-6 rounded-xl border border-[#D4AF37]/25 bg-black/45 px-3.5 py-2 text-xs text-[#F4EFE6]"
          />
          <input
            type="text"
            value={clueForm.acceptableAnswers}
            onChange={(e) => setClueForm({ ...clueForm, acceptableAnswers: e.target.value })}
            placeholder="Alternate accepted answers (comma separated)"
            className="md:col-span-4 rounded-xl border border-[#D4AF37]/25 bg-black/45 px-3.5 py-2 text-xs text-[#F4EFE6]"
          />
          <button
            type="submit"
            disabled={busy}
            className="md:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-[#D4AF37] px-3 py-2 text-sm font-bold text-[#071510] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Clue
          </button>
        </form>

        <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
          {clues.map((c, idx) => (
            <div
              key={c._id}
              className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-black/35 px-3.5 py-2.5"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs text-[#D4AF37]">#{idx + 1}</span>
                  <span className="rounded bg-[#0F2C21] px-2 py-0.5 text-[10px] font-mono uppercase text-[#F3E5AB]">
                    {CLUE_TYPE_LABELS[c.type] || c.type}
                  </span>
                  <span className="text-xs text-emerald-300 font-mono">Ans: {c.answer}</span>
                </div>
                <p className="mt-1 text-sm text-[#F4EFE6] truncate">{c.prompt}</p>
              </div>
              <button
                type="button"
                onClick={() => api.deleteClue(roomCode, hostToken, c._id).then((d) => onStateUpdate(d.state))}
                className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>

      {/* Game 5: Red Envelopes */}
      <section className="dossier-card rounded-2xl p-5 space-y-4">
        <h3 className="font-display text-lg font-bold text-[#F3E5AB] flex items-center gap-2">
          <Mail className="h-5 w-5 text-[#B91C1C]" />
          Game 5 Deck — Red Envelopes ({envelopes.length})
        </h3>

        <form onSubmit={handleAddEnvelope} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <select
            value={envForm.challengeType}
            onChange={(e) => setEnvForm({ ...envForm, challengeType: e.target.value })}
            className="md:col-span-3 rounded-xl border border-[#D4AF37]/25 bg-[#071510] px-3 py-2.5 text-sm text-[#F3E5AB]"
          >
            {Object.entries(ENVELOPE_TYPE_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>
          <input
            type="text"
            value={envForm.title}
            onChange={(e) => setEnvForm({ ...envForm, title: e.target.value })}
            placeholder="Envelope Title *"
            className="md:col-span-3 rounded-xl border border-[#D4AF37]/25 bg-black/45 px-3.5 py-2.5 text-sm text-[#F4EFE6]"
            required
          />
          <input
            type="text"
            value={envForm.prompt}
            onChange={(e) => setEnvForm({ ...envForm, prompt: e.target.value })}
            placeholder="Challenge Prompt *"
            className="md:col-span-4 rounded-xl border border-[#D4AF37]/25 bg-black/45 px-3.5 py-2.5 text-sm text-[#F4EFE6]"
            required
          />
          <button
            type="submit"
            disabled={busy}
            className="md:col-span-2 inline-flex items-center justify-center gap-1 rounded-xl bg-[#991B1B] px-3 py-2.5 text-sm font-bold text-[#F4EFE6] cursor-pointer"
          >
            <Plus className="h-4 w-4" /> Add Seal
          </button>
        </form>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-56 overflow-y-auto pr-1">
          {envelopes.map((env) => (
            <div
              key={env._id}
              className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2"
            >
              <div className="min-w-0">
                <p className="text-xs font-mono text-[#D4AF37]">
                  {env.label} • {ENVELOPE_TYPE_LABELS[env.challengeType]}
                </p>
                <p className="text-sm font-semibold text-[#F4EFE6] truncate">{env.title}</p>
              </div>
              <button
                type="button"
                onClick={() => api.deleteEnvelope(roomCode, hostToken, env._id).then((d) => onStateUpdate(d.state))}
                className="text-red-400 hover:text-red-300 p-1 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
