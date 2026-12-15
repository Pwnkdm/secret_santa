'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { Lock, FileSpreadsheet, Save, ArrowRight, Eye, EyeOff, RotateCcw } from 'lucide-react';
import { api } from '../../utils/api';
import { ParticipantAvatar } from '../common/ParticipantAvatar';
import { OFFICIAL_PARTICIPANT_COUNT } from '../../data/participants';

function buildPairsMapFromAssignments(assignments) {
  const next = {};
  assignments.forEach((a) => {
    next[a.recipientParticipantId] = a.santaParticipantId;
  });
  return next;
}

function getAssignmentsSignature(assignments) {
  return assignments
    .map((a) => `${a.recipientParticipantId}:${a.santaParticipantId}`)
    .sort()
    .join('|');
}

export function SecretAssignmentsManager({
  roomCode,
  hostToken,
  participants = [],
  assignments = [],
  onStateUpdate,
}) {
  const draftKey = roomCode ? `sf26_host_assign_draft_${roomCode}` : null;
  const [csvText, setCsvText] = useState('');
  const [pairsMap, setPairsMap] = useState(() => buildPairsMapFromAssignments(assignments));
  const [isDirty, setIsDirty] = useState(false);
  const [hideVault, setHideVault] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const lastSyncedSignatureRef = useRef(getAssignmentsSignature(assignments));
  const serverSignature = useMemo(() => getAssignmentsSignature(assignments), [assignments]);

  // Restore unsaved draft if host switched tabs before saving
  useEffect(() => {
    if (!draftKey) return;
    try {
      const raw = sessionStorage.getItem(draftKey);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object' && Object.keys(parsed).length > 0) {
          setPairsMap(parsed);
          setIsDirty(true);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [draftKey]);

  // Only sync local editor from server when there are no unsaved host edits AND server data actually changed
  useEffect(() => {
    if (!isDirty && serverSignature !== lastSyncedSignatureRef.current) {
      setPairsMap(buildPairsMapFromAssignments(assignments));
      lastSyncedSignatureRef.current = serverSignature;
    }
  }, [assignments, isDirty, serverSignature]);

  const participantNameById = useMemo(
    () => new Map(participants.map((p) => [p._id, p.realName])),
    [participants]
  );

  // Track which Santa is currently assigned to which recipient for 1-to-1 enforcement
  const assignedRecipientBySanta = useMemo(() => {
    const map = new Map();
    Object.entries(pairsMap).forEach(([recipientId, santaId]) => {
      if (santaId) map.set(santaId, recipientId);
    });
    return map;
  }, [pairsMap]);

  const handleSelectSanta = (recipientId, santaId) => {
    setError('');
    setMessage('');
    setIsDirty(true);
    setPairsMap((prev) => {
      const next = { ...prev };
      if (!santaId) {
        delete next[recipientId];
      } else {
        next[recipientId] = santaId;
      }
      if (draftKey) {
        try {
          sessionStorage.setItem(draftKey, JSON.stringify(next));
        } catch {
          // ignore storage errors
        }
      }
      return next;
    });
  };

  const clearDraft = () => {
    if (draftKey) {
      try {
        sessionStorage.removeItem(draftKey);
      } catch {
        // ignore storage errors
      }
    }
  };

  const handleDiscardEdits = () => {
    clearDraft();
    setPairsMap(buildPairsMapFromAssignments(assignments));
    lastSyncedSignatureRef.current = serverSignature;
    setIsDirty(false);
    setError('');
    setMessage('Reverted unsaved edits to last saved assignments.');
  };

  const handleImportCsv = async (e) => {
    e.preventDefault();
    if (!csvText.trim()) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { state, importedCount } = await api.importAssignmentsCsv(roomCode, hostToken, csvText);
      const nextAssignments = state?.assignments || [];
      lastSyncedSignatureRef.current = getAssignmentsSignature(nextAssignments);
      clearDraft();
      setPairsMap(buildPairsMapFromAssignments(nextAssignments));
      setIsDirty(false);
      onStateUpdate(state);
      setMessage(`Imported ${importedCount} confidential Secret Santa pairs.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleCsvFile = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setCsvText(String(reader.result || ''));
    reader.readAsText(file);
  };

  const handleSaveManual = async () => {
    const pairs = Object.entries(pairsMap)
      .filter(([, santaId]) => Boolean(santaId))
      .map(([recipientParticipantId, santaParticipantId]) => ({
        santaParticipantId,
        recipientParticipantId,
      }));

    if (!pairs.length) {
      setError('Assign at least one Secret Santa pair first.');
      return;
    }

    // Client-side pre-check for 1-to-1 integrity
    const seenSantas = new Set();
    for (const pair of pairs) {
      if (pair.santaParticipantId === pair.recipientParticipantId) {
        setError('A participant cannot be assigned as their own Secret Santa.');
        return;
      }
      if (seenSantas.has(pair.santaParticipantId)) {
        const name = participantNameById.get(pair.santaParticipantId) || 'A participant';
        setError(`${name} is assigned as Secret Santa to more than one recipient.`);
        return;
      }
      seenSantas.add(pair.santaParticipantId);
    }

    setBusy(true);
    setError('');
    setMessage('');
    try {
      const { state } = await api.saveAssignments(roomCode, hostToken, pairs);
      const nextAssignments = state?.assignments || [];
      lastSyncedSignatureRef.current = getAssignmentsSignature(nextAssignments);
      clearDraft();
      setPairsMap(buildPairsMapFromAssignments(nextAssignments));
      setIsDirty(false);
      onStateUpdate(state);
      setMessage(`Saved ${pairs.length} confidential Secret Santa assignments.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const selectedCount = Object.values(pairsMap).filter(Boolean).length;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#B91C1C]/50 bg-[#3B0B0B]/40 p-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Lock className="h-5 w-5 text-[#F3E5AB] shrink-0" />
          <div>
            <p className="font-display text-sm font-bold text-[#F3E5AB]">
              Confidential Host Vault — Never Exposed to Players or Projector
            </p>
            <p className="text-xs text-[#B8B0A2]">
              Assignments stay strictly server-side until you trigger the reveal in Game 6 (or
              explicitly authorize Game 4 reveal).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setHideVault(!hideVault)}
          className="inline-flex items-center gap-1.5 rounded-lg border border-[#D4AF37]/30 bg-black/40 px-3 py-1.5 text-xs text-[#F3E5AB] cursor-pointer"
        >
          {hideVault ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
          {hideVault ? 'Show Vault Assignments' : 'Hide Screen (Privacy)'}
        </button>
      </div>

      {(error || message) && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            error
              ? 'border-red-500/50 bg-red-950/50 text-red-200'
              : 'border-emerald-500/40 bg-emerald-950/40 text-emerald-200'
          }`}
        >
          {error || message}
        </div>
      )}

      {hideVault ? (
        <div className="dossier-card rounded-2xl p-12 text-center">
          <Lock className="h-10 w-10 text-[#D4AF37] mx-auto mb-3" />
          <p className="font-display text-lg text-[#F3E5AB]">Vault Screen Hidden for Host Privacy</p>
          <p className="text-xs text-[#B8B0A2] mt-1">
            Click “Show Vault Assignments” when nobody is looking over your shoulder.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* CSV Import */}
          <form onSubmit={handleImportCsv} className="dossier-card rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-lg font-bold text-[#F3E5AB] flex items-center gap-2">
                <FileSpreadsheet className="h-5 w-5 text-[#D4AF37]" />
                Import Assignments via CSV
              </h3>
              <label className="rounded-lg border border-[#D4AF37]/35 bg-[#0A2018] px-3 py-1 text-xs text-[#F3E5AB] cursor-pointer">
                Upload .csv
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={(e) => handleCsvFile(e.target.files?.[0])}
                  className="hidden"
                />
              </label>
            </div>
            <p className="text-xs text-[#B8B0A2]">
              Format: <code className="text-[#F3E5AB]">santa,recipient</code> using exact participant
              real names from your roster.
            </p>
            <textarea
              rows={6}
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              placeholder={`santa,recipient\nDivya,Dhanu\nDhanu,Karishma\n(Enter your real Secret Santa pairs here)`}
              className="w-full rounded-xl border border-[#D4AF37]/25 bg-black/50 p-3 font-mono text-xs text-[#F4EFE6] focus:border-[#D4AF37] focus:outline-none"
            />
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={busy}
                className="w-full rounded-xl bg-gradient-to-r from-[#B88F24] to-[#D4AF37] px-4 py-2.5 text-sm font-bold text-[#071510] hover:brightness-110 disabled:opacity-50 cursor-pointer"
              >
                {busy ? 'Importing...' : 'Import Confirmed CSV Pairs'}
              </button>
            </div>
          </form>

          {/* Manual Pair Builder */}
          <div className="dossier-card rounded-2xl p-5 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div>
                <h3 className="font-display text-lg font-bold text-[#F3E5AB]">
                  Manual Pair Assignments ({selectedCount}/{OFFICIAL_PARTICIPANT_COUNT})
                </h3>
                {isDirty && (
                  <p className="text-[11px] font-mono text-amber-300">
                    Unsaved changes — click Save Pairs when ready
                  </p>
                )}
              </div>

              <div className="flex items-center gap-2">
                {isDirty && (
                  <button
                    type="button"
                    onClick={handleDiscardEdits}
                    disabled={busy}
                    className="inline-flex items-center gap-1 rounded-xl border border-white/20 bg-black/40 px-3 py-2 text-xs text-[#B8B0A2] hover:text-[#F4EFE6] disabled:opacity-50 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    Discard
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleSaveManual}
                  disabled={busy || participants.length < 2}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#991B1B] px-3.5 py-2 text-xs font-semibold text-[#F4EFE6] hover:bg-[#B91C1C] disabled:opacity-50 cursor-pointer"
                >
                  <Save className="h-3.5 w-3.5" />
                  {busy ? 'Saving...' : 'Save Pairs'}
                </button>
              </div>
            </div>

            {participants.length < 2 ? (
              <p className="text-sm text-[#B8B0A2] py-6">
                Add at least 2 participants in the Suspects &amp; Photos tab first.
              </p>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {participants.map((recipient) => (
                  <div
                    key={recipient._id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-white/10 bg-black/35 px-3 py-2"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      <ParticipantAvatar participant={recipient} size="xs" />
                      <span className="truncate text-xs font-medium text-[#F4EFE6]">
                        {recipient.realName}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <ArrowRight className="h-3.5 w-3.5 text-[#B91C1C]" />
                      <select
                        value={pairsMap[recipient._id] || ''}
                        onChange={(e) => handleSelectSanta(recipient._id, e.target.value)}
                        className="w-44 rounded-lg border border-[#D4AF37]/30 bg-[#071510] px-2.5 py-1.5 text-xs text-[#F3E5AB] focus:border-[#D4AF37] focus:outline-none"
                      >
                        <option value="">Select Santa...</option>
                        {participants
                          .filter((s) => s._id !== recipient._id)
                          .map((santa) => {
                            const assignedToId = assignedRecipientBySanta.get(santa._id);
                            const assignedElsewhere =
                              Boolean(assignedToId) && assignedToId !== recipient._id;
                            const assignedToName = assignedElsewhere
                              ? participantNameById.get(assignedToId)
                              : null;

                            return (
                              <option
                                key={santa._id}
                                value={santa._id}
                                disabled={assignedElsewhere}
                              >
                                {assignedElsewhere
                                  ? `${santa.realName} (→ ${assignedToName})`
                                  : `Santa: ${santa.realName}`}
                              </option>
                            );
                          })}
                      </select>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
