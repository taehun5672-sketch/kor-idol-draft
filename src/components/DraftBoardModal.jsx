import React from 'react';
import { X, LayoutGrid } from 'lucide-react';
import { IDOL_MAP } from '../data/idols';
import { AgencyLogo } from '../data/agencyLogos';

/**
 * Full Round x Club Draft Board Modal
 */
export default function DraftBoardModal({
  open,
  onClose,
  teams = [],
  picks = [],
  rounds = 10,
  draftMode = 'snake',
  onInspect
}) {
  if (!open) return null;

  // Build lookup matrix: teamId -> array of picks in order acquired
  const teamPicksMap = teams.reduce((acc, t) => {
    acc[t.id] = [];
    return acc;
  }, {});

  picks.forEach((p) => {
    if (teamPicksMap[p.teamId]) {
      teamPicksMap[p.teamId].push(p);
    }
  });

  const roundList = Array.from({ length: rounds }, (_, i) => i + 1);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-3 sm:p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-2xl border border-slate-600/80 bg-[#121727] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-slate-700/80 bg-[#181f33] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-cyan-500/15 text-cyan-300">
              <LayoutGrid className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-black text-white sm:text-lg">
                KOR 2026 전체 드래프트 현황 보드
              </h3>
              <p className="text-xs font-medium text-slate-400">
                총 {teams.length}개 구단 × {rounds}라운드 · 현재 {picks.length}명 지명 완료
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-600 bg-slate-800 p-1.5 text-slate-300 hover:border-cyan-400 hover:text-white"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Table Container */}
        <div className="overflow-auto p-4">
          <table className="w-full min-w-[680px] border-separate border-spacing-1.5 text-left">
            <thead>
              <tr>
                <th className="w-16 rounded-lg bg-[#1c243b] px-2.5 py-2 text-center text-xs font-black text-slate-300">
                  ROUND
                </th>
                {teams.map((team, idx) => (
                  <th
                    key={team.id}
                    className="rounded-lg border border-slate-700/80 bg-[#182036] px-2.5 py-2"
                  >
                    <div className="flex items-center gap-2">
                      <AgencyLogo agency={team.agency} size={26} />
                      <div className="min-w-0">
                        <div className="truncate text-xs font-black text-white">
                          {idx + 1}. {team.name}
                        </div>
                        <div className="text-[10px] font-semibold text-slate-400">
                          {team.roster?.length || 0}/{rounds}명
                          {draftMode === 'auction' ? ` · ${team.budget ?? 0}P` : ''}
                        </div>
                      </div>
                    </div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {roundList.map((r) => (
                <tr key={r}>
                  <td className="rounded-lg bg-[#161e33] px-2 py-2.5 text-center text-xs font-black text-cyan-300">
                    {r}R
                  </td>
                  {teams.map((team) => {
                    const slotPick = teamPicksMap[team.id]?.[r - 1];
                    const idol = slotPick ? IDOL_MAP[slotPick.idolId] : null;
                    return (
                      <td
                        key={team.id}
                        className={`rounded-lg border px-2.5 py-2 align-middle transition ${
                          idol
                            ? 'border-slate-600/80 bg-[#1d2640] hover:border-cyan-400/70 cursor-pointer'
                            : 'border-slate-800/70 bg-[#101524]'
                        }`}
                        onClick={() => idol && onInspect && onInspect(idol)}
                      >
                        {idol ? (
                          <div className="flex items-center justify-between gap-1.5">
                            <div className="min-w-0">
                              <div className="truncate text-xs font-black text-white">
                                {idol.name}
                              </div>
                              <div className="truncate text-[10px] font-semibold text-slate-400">
                                {idol.group} · {idol.gen}G
                              </div>
                            </div>
                            <div className="shrink-0 text-right">
                              <div className="text-[10px] font-black text-amber-300">
                                {idol.ovr}
                              </div>
                              {draftMode === 'auction' && slotPick?.price != null && (
                                <div className="text-[9px] font-bold text-cyan-300">
                                  {slotPick.price}P
                                </div>
                              )}
                            </div>
                          </div>
                        ) : (
                          <div className="text-center text-[10px] font-medium text-slate-600">
                            —
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
