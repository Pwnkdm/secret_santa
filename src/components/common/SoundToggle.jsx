'use client';

import { useEffect, useState } from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { soundEngine } from '../../utils/sound';

export function SoundToggle({ className = '' }) {
  const [muted, setMuted] = useState(soundEngine.isMuted());

  useEffect(() => soundEngine.subscribe(setMuted), []);

  return (
    <button
      type="button"
      onClick={() => soundEngine.toggleMute()}
      title={muted ? 'Unmute Sound Effects' : 'Mute Sound Effects'}
      className={`inline-flex items-center gap-1.5 rounded-full border border-[#D4AF37]/30 bg-[#0A2018]/90 px-3 py-1.5 text-xs font-medium text-[#F3E5AB] hover:border-[#D4AF37] transition cursor-pointer ${className}`}
    >
      {muted ? <VolumeX className="h-3.5 w-3.5 text-red-400" /> : <Volume2 className="h-3.5 w-3.5 text-[#D4AF37]" />}
      <span className="hidden sm:inline">{muted ? 'Muted' : 'SFX On'}</span>
    </button>
  );
}
