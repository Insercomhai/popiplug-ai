import React from 'react';

export interface EmptyCardProps {
  aspectClass?: string;
  showAvatar?: boolean;
  lines?: number;
}

export function SeaArtEmptyCard({ aspectClass = 'aspect-[3/4]', showAvatar = true, lines = 2 }: EmptyCardProps) {
  return (
    <article className="rounded-xl border border-slate-800 bg-[#131720] overflow-hidden flex flex-col">
      <div className={`${aspectClass} w-full bg-[#0E1118] border-b border-slate-800/80`} />
      <div className="p-3 flex flex-col gap-2">
        {showAvatar && (
          <div className="flex items-center gap-2">
            <div className="w-5 h-5 rounded-full bg-slate-800 shrink-0" />
            <div className="h-2.5 w-24 rounded bg-slate-800" />
          </div>
        )}
        {Array.from({ length: lines }).map((_, idx) => (
          <div
            key={idx}
            className={`h-2.5 rounded bg-slate-800/80 ${idx === 0 ? 'w-3/4' : 'w-1/2'}`}
          />
        ))}
      </div>
    </article>
  );
}
