'use client';

import { useRef, useState } from 'react';
import { Upload, Camera, Edit3, Check, X, ImagePlus, RotateCcw, ShieldCheck } from 'lucide-react';
import { api } from '../../utils/api';
import { ParticipantAvatar } from '../common/ParticipantAvatar';
import { OFFICIAL_PARTICIPANT_COUNT, resolveParticipantImage } from '../../data/participants';

export function ParticipantManager({ roomCode, hostToken, participants = [], onStateUpdate }) {
  const bulkInputRef = useRef(null);
  const [editingId, setEditingId] = useState(null);
  const [editDraft, setEditDraft] = useState({ codename: '', department: '', score: 0 });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleBulkUpload = async (files) => {
    if (!files?.length) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const fd = new FormData();
      Array.from(files).forEach((f) => fd.append('photos', f));
      const { state, uploadedCount } = await api.bulkUploadPhotos(roomCode, hostToken, fd);
      onStateUpdate(state);
      setMessage(`Matched & updated ${uploadedCount} official detective photo(s).`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
      if (bulkInputRef.current) bulkInputRef.current.value = '';
    }
  };

  const handleReplacePhoto = async (id, file) => {
    if (!file) return;
    setBusy(true);
    setError('');
    setMessage('');
    try {
      const fd = new FormData();
      fd.append('photo', file);
      const { state } = await api.replaceParticipantPhoto(roomCode, hostToken, id, fd);
      onStateUpdate(state);
      setMessage('Participant photograph updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const startEdit = (p) => {
    setEditingId(p._id);
    setEditDraft({
      codename: p.codename || '',
      department: p.department || '',
      score: p.score || 0,
    });
  };

  const saveEdit = async (id) => {
    setBusy(true);
    setError('');
    try {
      const { state } = await api.updateParticipant(roomCode, hostToken, id, {
        codename: editDraft.codename,
        department: editDraft.department,
        score: Number(editDraft.score) || 0,
      });
      onStateUpdate(state);
      setEditingId(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const handleResetCheckin = async (p) => {
    if (!window.confirm(`Unlock device check-in for ${p.realName} so they can re-join on a new device?`)) {
      return;
    }
    setBusy(true);
    setError('');
    try {
      const { state } = await api.resetCheckin(roomCode, hostToken, p._id);
      onStateUpdate(state);
      setMessage(`Check-in unlocked for ${p.realName}.`);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  const photosReadyCount = participants.filter((p) => Boolean(resolveParticipantImage(p))).length;

  return (
    <div className="space-y-6">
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

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Official Roster Summary */}
        <div className="dossier-card rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-lg font-bold text-[#F3E5AB] flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#D4AF37]" />
              Official Case Roster
            </h3>
            <span className="rounded-full bg-[#D4AF37]/20 border border-[#D4AF37]/40 px-3 py-0.5 font-mono text-xs font-bold text-[#F3E5AB]">
              {OFFICIAL_PARTICIPANT_COUNT} DETECTIVES
            </span>
          </div>
          <p className="text-xs text-[#B8B0A2] leading-relaxed">
            This case is strictly locked to the 14 confirmed detectives. Arbitrary names and
            duplicate check-ins are blocked automatically. Use <strong>Unlock Check-In</strong> on
            any card if a detective needs to switch phones.
          </p>
          <div className="grid grid-cols-2 gap-3 pt-1">
            <div className="rounded-xl border border-white/10 bg-black/35 p-3">
              <p className="text-[10px] font-mono uppercase text-[#B8B0A2]">Photos Matched</p>
              <p className="font-mono text-xl font-bold text-[#F3E5AB]">
                {photosReadyCount} / {OFFICIAL_PARTICIPANT_COUNT}
              </p>
            </div>
            <div className="rounded-xl border border-white/10 bg-black/35 p-3">
              <p className="text-[10px] font-mono uppercase text-[#B8B0A2]">Checked In</p>
              <p className="font-mono text-xl font-bold text-emerald-300">
                {participants.filter((p) => p.joined).length} / {OFFICIAL_PARTICIPANT_COUNT}
              </p>
            </div>
          </div>
        </div>

        {/* Bulk Photo Uploader */}
        <div className="dossier-card rounded-2xl p-5">
          <div className="flex items-center justify-between mb-2">
            <h3 className="font-display text-lg font-bold text-[#F3E5AB] flex items-center gap-2">
              <ImagePlus className="h-5 w-5 text-[#D4AF37]" />
              Photo Override Studio
            </h3>
            <span className="font-mono text-xs text-[#B8B0A2]">
              {photosReadyCount}/{OFFICIAL_PARTICIPANT_COUNT} ready
            </span>
          </div>
          <p className="text-xs text-[#B8B0A2] mb-4">
            13 real photos are pre-loaded from <code className="text-[#F3E5AB]">src/assets</code>.
            Upload a missing photo (e.g. <code className="text-[#F3E5AB]">Kumkum.jpg</code>) here
            or directly on Kumkum’s card below.
          </p>

          <label
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleBulkUpload(e.dataTransfer.files);
            }}
            className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[#D4AF37]/40 bg-black/35 p-5 text-center hover:border-[#D4AF37] transition cursor-pointer"
          >
            <Upload className="h-7 w-7 text-[#D4AF37] mb-1.5" />
            <span className="text-sm font-semibold text-[#F4EFE6]">
              Drop or select photo(s) matching detective name
            </span>
            <span className="mt-1 text-xs text-[#B8B0A2]">PNG, JPG, WebP up to 10MB</span>
            <input
              ref={bulkInputRef}
              type="file"
              accept="image/*"
              multiple
              disabled={busy}
              onChange={(e) => handleBulkUpload(e.target.files)}
              className="hidden"
            />
          </label>
        </div>
      </div>

      {/* Official 14 Detectives Photo Gallery */}
      <div className="dossier-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
          <h3 className="font-display text-lg font-bold text-[#F3E5AB]">
            {OFFICIAL_PARTICIPANT_COUNT} DETECTIVES — Photo & Identity Gallery
          </h3>
          <p className="text-xs text-[#B8B0A2]">
            Official identities preserved across all games, leaderboard & final reveal.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {participants.map((p) => {
            const isEditing = editingId === p._id;
            const hasPhoto = Boolean(resolveParticipantImage(p));

            return (
              <div
                key={p._id}
                className="rounded-2xl border border-[#D4AF37]/20 bg-black/40 p-3.5 flex flex-col gap-3"
              >
                <div className="flex items-start gap-3">
                  <div className="relative group shrink-0">
                    <ParticipantAvatar participant={p} size="lg" showOnline />
                    <label
                      title="Upload / Replace Photo"
                      className="absolute inset-0 flex items-center justify-center rounded-full bg-black/65 opacity-0 group-hover:opacity-100 transition cursor-pointer"
                    >
                      <Camera className="h-5 w-5 text-[#F3E5AB]" />
                      <input
                        type="file"
                        accept="image/*"
                        onChange={(e) => handleReplacePhoto(p._id, e.target.files?.[0])}
                        className="hidden"
                      />
                    </label>
                  </div>

                  <div className="min-w-0 flex-1">
                    {isEditing ? (
                      <div className="space-y-1.5">
                        <p className="text-xs font-bold text-[#F3E5AB]">
                          #{p.officialId} {p.realName}
                        </p>
                        <input
                          type="text"
                          value={editDraft.codename}
                          onChange={(e) => setEditDraft({ ...editDraft, codename: e.target.value })}
                          className="w-full rounded border border-[#D4AF37]/40 bg-black/60 px-2 py-1 text-xs text-[#F4EFE6]"
                          placeholder="Codename"
                        />
                        <input
                          type="number"
                          value={editDraft.score}
                          onChange={(e) => setEditDraft({ ...editDraft, score: e.target.value })}
                          className="w-full rounded border border-[#D4AF37]/40 bg-black/60 px-2 py-1 text-xs text-[#F4EFE6]"
                          placeholder="Score"
                        />
                      </div>
                    ) : (
                      <>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono text-[10px] text-[#D4AF37]">
                            #{String(p.officialId || '').padStart(2, '0')}
                          </span>
                          <p className="truncate font-semibold text-sm text-[#F4EFE6]">{p.realName}</p>
                        </div>
                        <p className="truncate text-xs font-mono text-[#D4AF37]">
                          {p.codename || 'Codename pending'}
                        </p>
                        <p className="mt-1 text-[11px] text-[#B8B0A2]">
                          Score: <span className="font-mono text-[#F3E5AB]">{p.score}</span> •{' '}
                          {p.joined ? (
                            <span className="text-emerald-300">Checked In</span>
                          ) : (
                            'Waiting'
                          )}
                        </p>
                        {!hasPhoto && (
                          <span className="mt-1 inline-block rounded bg-amber-900/50 border border-amber-500/30 px-1.5 py-0.5 text-[10px] text-amber-200">
                            Photo Missing (Initials Active)
                          </span>
                        )}
                      </>
                    )}
                  </div>
                </div>

                <div className="flex items-center justify-between gap-2 border-t border-white/10 pt-2">
                  <label className="inline-flex items-center gap-1 text-[11px] text-[#D4AF37] hover:underline cursor-pointer">
                    <Camera className="h-3.5 w-3.5" />
                    {hasPhoto ? 'Replace Photo' : 'Upload Photo'}
                    <input
                      type="file"
                      accept="image/*"
                      onChange={(e) => handleReplacePhoto(p._id, e.target.files?.[0])}
                      className="hidden"
                    />
                  </label>

                  <div className="flex items-center gap-1.5">
                    {isEditing ? (
                      <>
                        <button
                          type="button"
                          onClick={() => saveEdit(p._id)}
                          className="rounded p-1 bg-emerald-700/60 text-emerald-100 hover:bg-emerald-600 cursor-pointer"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded p-1 bg-zinc-700 text-zinc-200 hover:bg-zinc-600 cursor-pointer"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </>
                    ) : (
                      <>
                        {p.joined && (
                          <button
                            type="button"
                            onClick={() => handleResetCheckin(p)}
                            title="Unlock check-in (allow switching device)"
                            className="rounded p-1 text-amber-300/80 hover:bg-amber-950/60 hover:text-amber-200 cursor-pointer"
                          >
                            <RotateCcw className="h-3.5 w-3.5" />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => startEdit(p)}
                          className="rounded p-1 text-[#B8B0A2] hover:bg-white/10 hover:text-[#F3E5AB] cursor-pointer"
                          title="Edit codename or score"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
