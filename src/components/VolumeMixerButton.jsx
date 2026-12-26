import React, { useEffect, useRef, useState } from 'react';
import { Sliders, Volume2, VolumeX } from 'lucide-react';
import { sound } from '../utils/sound';

/**
 * 4-2: Compact Dual Volume Mixer Popover (배경 Inst 볼륨 / 효과음 볼륨 개별 조절!)
 */
export default function VolumeMixerButton({ compact = false }) {
  const [open, setOpen] = useState(false);
  const [state, setState] = useState(() => ({
    muted: sound.muted,
    instVolume: sound.instVolume,
    sfxVolume: sound.sfxVolume
  }));
  const wrapRef = useRef(null);

  useEffect(() => sound.subscribe(setState), []);

  useEffect(() => {
    if (!open) return undefined;
    const onDocClick = (e) => {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, [open]);

  return (
    <div ref={wrapRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border px-2 py-1.5 text-[11px] font-black transition sm:px-2.5 sm:text-xs ${
          state.muted
            ? 'border-rose-400/60 bg-rose-500/20 text-rose-200'
            : open
              ? 'border-cyan-400 bg-cyan-500/25 text-white'
              : 'border-slate-600 bg-[#151d33] text-slate-200 hover:border-cyan-400'
        }`}
        title="배경 Inst / 효과음 볼륨 조절"
      >
        {state.muted ? (
          <VolumeX className="h-3.5 w-3.5 shrink-0 text-rose-300" />
        ) : (
          <Sliders className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
        )}
        {!compact && <span className="hidden sm:inline">볼륨</span>}
      </button>

      {open && (
        <div className="absolute right-0 top-10 z-50 w-60 rounded-2xl border border-cyan-400/50 bg-[#101628]/98 p-3.5 shadow-[0_18px_48px_rgba(0,0,0,0.85)] backdrop-blur-md">
          <div className="mb-3 flex items-center justify-between">
            <span className="text-xs font-black text-white">🎛️ 사운드 믹서</span>
            <button
              type="button"
              onClick={() => sound.toggleMute()}
              className={`rounded-lg border px-2 py-0.5 text-[10px] font-black ${
                state.muted
                  ? 'border-rose-400 bg-rose-500/25 text-rose-200'
                  : 'border-emerald-400/50 bg-emerald-500/15 text-emerald-200'
              }`}
            >
              {state.muted ? '음소거됨' : '소리 ON'}
            </button>
          </div>

          <div className="space-y-3">
            {/* Inst Volume Slider */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                <span className="text-pink-300">🎵 배경 Inst</span>
                <span className="font-mono text-slate-200">
                  {Math.round(state.instVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(state.instVolume * 100)}
                onChange={(e) => {
                  if (state.muted) sound.setMuted(false);
                  sound.setInstVolume(Number(e.target.value) / 100);
                }}
                className="h-1.5 w-full cursor-pointer accent-pink-400"
              />
            </div>

            {/* SFX Volume Slider */}
            <div>
              <div className="mb-1 flex items-center justify-between text-[11px] font-bold">
                <span className="text-amber-300">🔔 효과음 (띠링·팡파레)</span>
                <span className="font-mono text-slate-200">
                  {Math.round(state.sfxVolume * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={100}
                value={Math.round(state.sfxVolume * 100)}
                onChange={(e) => {
                  if (state.muted) sound.setMuted(false);
                  sound.setSfxVolume(Number(e.target.value) / 100);
                }}
                onMouseUp={() => sound.playBonusChime('normal')}
                onTouchEnd={() => sound.playBonusChime('normal')}
                className="h-1.5 w-full cursor-pointer accent-amber-400"
              />
            </div>
          </div>

          <div className="mt-2.5 flex justify-end">
            <button
              type="button"
              onClick={() => sound.playBonusChime('normal')}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-300 hover:border-amber-300 hover:text-amber-200"
            >
              <Volume2 className="h-3 w-3" />
              <span>효과음 테스트</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
