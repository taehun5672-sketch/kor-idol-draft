import React from 'react';
import { X, Music, Sparkles } from 'lucide-react';
import PhotoCard from './PhotoCard';
import { AgencyLogo } from '../data/agencyLogos';
import { GEN_LABELS, STAT_META } from '../data/idols';

/**
 * Draft-Safe Read-Only Inspect Modal (🔍)
 * Strictly displays ONLY the enlarged PhotoCard, 5 stats, OVR, and profile metadata.
 * NEVER exposes photo or text editing UI during gameplay.
 */
export default function InspectModal({ idol, liveMaster, onClose }) {
  if (!idol) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-lg overflow-hidden rounded-2xl border border-slate-600/80 bg-[#121727] shadow-[0_20px_60px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between border-b border-slate-700/80 bg-[#181f33] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <AgencyLogo agency={idol.agency} size={32} />
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-lg font-black text-white">{idol.name}</h3>
                <span className="rounded bg-slate-800 px-2 py-0.5 text-xs font-bold text-cyan-300">
                  {idol.group}
                </span>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-slate-400">
                <span>{GEN_LABELS[idol.gen]}</span>
                <span>·</span>
                <span>{idol.agency}</span>
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-600/80 bg-slate-800/90 p-1.5 text-slate-300 transition hover:border-cyan-400 hover:text-white"
            aria-label="닫기"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 p-5">
          {/* Enlarged 16:9 PhotoCard (read-only, no nested inspect button) */}
          <PhotoCard idol={idol} liveMaster={liveMaster} showOvr={false} />

          {/* Representative Song & OVR Banner */}
          <div className="flex items-center justify-between rounded-xl border border-slate-700/80 bg-[#181f33] px-4 py-3">
            <div className="flex items-center gap-2.5">
              <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-300">
                <Music className="h-4 w-4" />
              </div>
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                  대표 활동곡
                </div>
                <div className="text-sm font-extrabold text-white">&apos;{idol.song}&apos;</div>
              </div>
            </div>

            <div className="flex items-center gap-2 rounded-xl border border-amber-400/40 bg-amber-500/10 px-3.5 py-1.5">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <div className="text-right">
                <div className="text-[10px] font-bold text-amber-200/80">종합 OVR</div>
                <div className="text-xl font-black leading-none text-amber-300">{idol.ovr}</div>
              </div>
            </div>
          </div>

          {/* 5 Core Stat Bars */}
          <div className="space-y-2.5 rounded-xl border border-slate-700/80 bg-[#151c2e] p-4">
            <div className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
              KOR 2026 5대 능력치 프로필
            </div>
            {STAT_META.map((stat) => {
              const val = idol.stats[stat.key];
              const pct = Math.max(0, Math.min(100, val));
              return (
                <div key={stat.key} className="space-y-1">
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span className="text-slate-200">{stat.label}</span>
                    <span style={{ color: stat.color }} className="font-black">
                      {val}
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all duration-500"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: stat.color
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
