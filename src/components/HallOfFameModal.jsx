import React, { useEffect, useState } from 'react';
import { Check, Crown, Play, Sparkles, Trash2, Trophy, X } from 'lucide-react';
import { IDOL_MAP } from '../data/idols';
import { AgencyLogo } from '../data/agencyLogos';
import {
  LEGEND_ALLSTAR_PRESETS,
  deleteHallOfFameEntry,
  loadHallOfFame
} from '../data/seasonContent';
import { CONCEPT_PRESETS, computeTeamStats } from '../utils/draftLogic';
import PixelIdolSprite from './PixelIdolSprite';

/**
 * 2-3: Hall of Fame & All-Star Championship ("명예의 전당 · 역대 걸그룹 왕중왕전")
 */
export default function HallOfFameModal({ open, onClose, liveMaster, onLaunchAllStar }) {
  const [savedEntries, setSavedEntries] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);

  useEffect(() => {
    if (!open) return;
    const loaded = loadHallOfFame();
    setSavedEntries(loaded);
    const defaultPick = [...loaded, ...LEGEND_ALLSTAR_PRESETS].slice(0, 4).map((e) => e.id);
    setSelectedIds(defaultPick);
  }, [open]);

  if (!open) return null;

  const allCandidates = [...savedEntries, ...LEGEND_ALLSTAR_PRESETS];

  const toggleSelect = (id) => {
    setSelectedIds((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length >= 4) return [...prev.slice(1), id];
      return [...prev, id];
    });
  };

  const handleDelete = (id, e) => {
    e.stopPropagation();
    const next = deleteHallOfFameEntry(id);
    setSavedEntries(next);
    setSelectedIds((prev) => prev.filter((x) => x !== id));
  };

  const handleStartChampionship = () => {
    const picked = allCandidates.filter((c) => selectedIds.includes(c.id));
    if (picked.length < 2) return;
    onLaunchAllStar?.(picked);
    onClose?.();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 backdrop-blur-md sm:p-6"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-3xl border-2 border-amber-400/65 bg-[#0f1426] shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 border-b border-slate-800 bg-gradient-to-r from-[#1a152e] via-[#1b1830] to-[#121727] px-4 py-3.5 sm:px-6">
          <div className="flex items-center gap-2.5">
            <Crown className="h-6 w-6 text-amber-300" />
            <div>
              <h2 className="text-base font-black text-white sm:text-xl">
                👑 KOR 2026 명예의 전당 & 역대 걸그룹 왕중왕전
              </h2>
              <p className="text-[11px] font-semibold text-slate-300">
                2~4개 걸그룹을 선택해 꿈의 올스타 4대 음방 & 대상 왕중왕전을 바로 치르세요!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 hover:border-amber-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="mobile-scroll flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
          {/* Section 1: User's Saved Hall of Fame Groups */}
          <div>
            <div className="mb-2.5 flex items-center justify-between">
              <span className="text-xs font-black text-amber-300">
                🏆 내가 등록한 역대 걸그룹 ({savedEntries.length}팀)
              </span>
              {savedEntries.length === 0 && (
                <span className="text-[11px] font-semibold text-slate-400">
                  드래프트 후 결과 화면에서 [명예의 전당 등록]을 누르면 여기에 저장됩니다!
                </span>
              )}
            </div>

            {savedEntries.length > 0 ? (
              <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {savedEntries.map((entry) => {
                  const selected = selectedIds.includes(entry.id);
                  const st = computeTeamStats(entry.roster || []);
                  const concept =
                    CONCEPT_PRESETS.find((c) => c.id === entry.conceptId) || CONCEPT_PRESETS[0];
                  return (
                    <div
                      key={entry.id}
                      onClick={() => toggleSelect(entry.id)}
                      className={`relative cursor-pointer rounded-2xl border-2 p-3 transition ${
                        selected
                          ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_20px_rgba(251,191,36,0.2)]'
                          : 'border-slate-700/80 bg-[#141b2f] hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <AgencyLogo agency={entry.agency} size={32} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-sm font-black text-white">
                                {entry.groupName}
                              </span>
                              {entry.daesang && (
                                <span className="shrink-0 rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                                  대상
                                </span>
                              )}
                            </div>
                            <div className="text-[10px] font-bold text-slate-400">
                              {concept.label} · OVR {st.ovr} · 음방 {entry.crowns || 0}관왕
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => handleDelete(entry.id, e)}
                            className="rounded-lg border border-slate-700 bg-slate-900 p-1 text-slate-400 hover:border-rose-400 hover:text-rose-300"
                            title="삭제"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                          <div
                            className={`flex h-6 w-6 items-center justify-center rounded-full border ${
                              selected
                                ? 'border-amber-300 bg-amber-400 text-slate-950'
                                : 'border-slate-600 bg-slate-900 text-transparent'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 stroke-[3]" />
                          </div>
                        </div>
                      </div>

                      <div className="mt-2 flex flex-wrap items-end gap-1">
                        {(entry.roster || []).slice(0, 6).map((id) => {
                          const m = IDOL_MAP[id];
                          return m ? (
                            <PixelIdolSprite
                              key={id}
                              idol={m}
                              liveMaster={liveMaster}
                              conceptId={entry.conceptId}
                              mode="idle"
                              size="xs"
                            />
                          ) : null;
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="rounded-2xl border border-dashed border-slate-700 bg-slate-950/60 py-6 text-center text-xs font-bold text-slate-400">
                <Sparkles className="mx-auto mb-1.5 h-6 w-6 text-amber-400" />
                아직 저장된 내 걸그룹이 없습니다. 아래 전설의 올스타 팀들로 왕중왕전을 먼저 체험해 보세요!
              </div>
            )}
          </div>

          {/* Section 2: Curated Legend All-Star Rival Teams */}
          <div>
            <div className="mb-2.5 text-xs font-black text-cyan-300">
              ⭐ KOR 레전드 올스타 초청 팀 (왕중왕전 상대로 선택 가능)
            </div>
            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
              {LEGEND_ALLSTAR_PRESETS.map((entry) => {
                const selected = selectedIds.includes(entry.id);
                const st = computeTeamStats(entry.roster || []);
                const concept =
                  CONCEPT_PRESETS.find((c) => c.id === entry.conceptId) || CONCEPT_PRESETS[0];
                return (
                  <div
                    key={entry.id}
                    onClick={() => toggleSelect(entry.id)}
                    className={`cursor-pointer rounded-2xl border-2 p-3 transition ${
                      selected
                        ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                        : 'border-slate-700/80 bg-[#141b2f] hover:border-slate-500'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <AgencyLogo agency={entry.agency} size={28} />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-white">
                            {entry.groupName}
                          </div>
                          <div className="truncate text-[10px] font-bold text-cyan-200">
                            {concept.label} · OVR {st.ovr}
                          </div>
                        </div>
                      </div>
                      <div
                        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                          selected
                            ? 'border-cyan-300 bg-cyan-400 text-slate-950'
                            : 'border-slate-600 bg-slate-900 text-transparent'
                        }`}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap gap-1 text-[10px] font-bold text-slate-300">
                      {entry.roster.map((id) => (
                        <span key={id} className="rounded bg-slate-900/90 px-1.5 py-0.5">
                          {IDOL_MAP[id]?.name}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Footer Launch Action */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 bg-[#121727] px-4 py-3.5 sm:px-6">
          <div className="text-xs font-bold text-slate-300">
            참가 선택:{' '}
            <strong className="text-amber-300">{selectedIds.length} / 4팀</strong>{' '}
            <span className="text-slate-400">(최소 2팀 이상 선택)</span>
          </div>
          <button
            type="button"
            disabled={selectedIds.length < 2}
            onClick={handleStartChampionship}
            className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-pink-400 px-6 py-2.5 text-xs font-black text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-40 sm:text-sm"
          >
            <Trophy className="h-4 w-4" />
            <span>👑 왕중왕전 4대 음방 개막!</span>
            <Play className="h-3.5 w-3.5 fill-current" />
          </button>
        </div>
      </div>
    </div>
  );
}
