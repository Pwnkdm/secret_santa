'use client';

import { useEffect, useState } from 'react';
import { User } from 'lucide-react';
import { resolveParticipantImage } from '../../data/participants';

const SIZES = {
  xs: 'h-8 w-8 text-xs',
  sm: 'h-11 w-11 text-sm',
  md: 'h-16 w-16 text-base',
  lg: 'h-24 w-24 text-xl',
  xl: 'h-32 w-32 text-2xl',
  '2xl': 'h-44 w-44 text-3xl',
};

export function ParticipantAvatar({
  participant,
  size = 'md',
  className = '',
  showOnline = false,
  ring = 'gold',
}) {
  const photoUrl = resolveParticipantImage(participant);
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [photoUrl]);

  const name = participant?.realName || participant?.name || 'Suspect';
  const parts = name.split(' ').filter(Boolean);
  const initials =
    parts.length >= 2
      ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
      : name.slice(0, 2).toUpperCase();

  const ringClass =
    ring === 'crimson'
      ? 'ring-2 ring-[#B91C1C]/80 shadow-[0_0_20px_rgba(185,28,28,0.35)]'
      : ring === 'emerald'
        ? 'ring-2 ring-emerald-400/70'
        : 'ring-2 ring-[#D4AF37]/60 shadow-[0_0_18px_rgba(212,175,55,0.2)]';

  return (
    <div className={`relative inline-flex shrink-0 ${className}`}>
      <div
        className={`${SIZES[size] || SIZES.md} ${ringClass} relative overflow-hidden rounded-full bg-[#0A1E17] flex items-center justify-center font-display font-bold text-[#F3E5AB] select-none`}
      >
        {photoUrl && !imgError ? (
          <img
            src={photoUrl}
            alt={name}
            onError={() => setImgError(true)}
            className="h-full w-full object-cover object-top"
          />
        ) : (
          <div
            title={`${name} (Photo placeholder)`}
            className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#164232] via-[#0C241B] to-[#050807] text-[#F3E5AB] tracking-wider"
          >
            {initials ? <span>{initials}</span> : <User className="h-1/2 w-1/2 opacity-70" />}
          </div>
        )}
      </div>

      {showOnline && (
        <span
          title={participant?.online ? 'Connected' : participant?.joined ? 'Joined' : 'Pending'}
          className={`absolute bottom-0 right-0 h-3 w-3 rounded-full border-2 border-[#071912] ${
            participant?.online
              ? 'bg-emerald-400 shadow-[0_0_8px_#34d399]'
              : participant?.joined
                ? 'bg-amber-400'
                : 'bg-zinc-600'
          }`}
        />
      )}
    </div>
  );
}
