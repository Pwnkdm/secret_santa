import { Stamp } from 'lucide-react';

export function WaxSealBadge({ label = '26', size = 'md', className = '' }) {
  const dims =
    size === 'lg' ? 'h-16 w-16 text-lg' : size === 'sm' ? 'h-9 w-9 text-xs' : 'h-12 w-12 text-sm';
  return (
    <div
      className={`wax-seal ${dims} rounded-full flex items-center justify-center font-display font-extrabold text-[#F3E5AB] border border-[#FCA5A5]/30 select-none ${className}`}
    >
      {label}
    </div>
  );
}

export function ClassifiedStamp({ text = 'TOP SECRET', className = '' }) {
  return (
    <span
      className={`classified-stamp inline-flex items-center gap-1.5 rounded px-2.5 py-0.5 text-[11px] font-bold -rotate-2 ${className}`}
    >
      <Stamp className="h-3 w-3" />
      {text}
    </span>
  );
}
