import React, { useMemo, useState } from 'react';
import { X, BookMarked, Search, LayoutGrid, List, Sparkles } from 'lucide-react';
import { IDOLS, GEN_LABELS } from '../data/idols';
import { AgencyLogo } from '../data/agencyLogos';
import PhotoCard from './PhotoCard';

const GEN_PILL_STYLES = {
  2: 'border-amber-400/50 bg-amber-500/15 text-amber-200',
  3: 'border-pink-400/50 bg-pink-500/15 text-pink-200',
  4: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200',
  5: 'border-violet-400/50 bg-violet-500/15 text-violet-200'
};

/**
 * KOR 2026 Read-Only Girl Group Encyclopedia (걸그룹 도감)
 * Available in BOTH Admin Mode and Play-Only Mode (?play=1) — strictly read-only.
 */
export default function IdolDexModal({ open, onClose, liveMaster, onInspect }) {
  const [genFilter, setGenFilter] = useState('all'); // 'all' | 2 | 3 | 4 | 5
  const [selectedGroup, setSelectedGroup] = useState('all');
  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState('cards'); // 'cards' | 'directory'

  // Group all idols by (gen, group) preserving curated order
  const allGroups = useMemo(() => {
    const map = new Map();
    IDOLS.forEach((idol) => {
      if (!map.has(idol.group)) {
        map.set(idol.group, {
          name: idol.group,
          gen: idol.gen,
          agency: idol.agency,
          members: []
        });
      }
      map.get(idol.group).members.push(idol);
    });

    return Array.from(map.values()).map((g) => ({
      ...g,
      avgOvr: +(
        g.members.reduce((sum, m) => sum + m.ovr, 0) / Math.max(1, g.members.length)
      ).toFixed(1)
    }));
  }, []);

  // Groups visible under current generation tab (for quick index pills)
  const genGroups = useMemo(() => {
    if (genFilter === 'all') return allGroups;
    return allGroups.filter((g) => g.gen === Number(genFilter));
  }, [allGroups, genFilter]);

  // Final filtered groups (gen + selectedGroup + search)
  const visibleGroups = useMemo(() => {
    const q = search.trim().toLowerCase();
    return genGroups
      .filter((g) => selectedGroup === 'all' || g.name === selectedGroup)
      .map((g) => {
        if (!q) return g;
        const groupMatches =
          g.name.toLowerCase().includes(q) || g.agency.toLowerCase().includes(q);
        const matchedMembers = groupMatches
          ? g.members
          : g.members.filter(
              (m) =>
                m.name.toLowerCase().includes(q) ||
                m.song.toLowerCase().includes(q) ||
                m.agency.toLowerCase().includes(q)
            );
        return { ...g, members: matchedMembers };
      })
      .filter((g) => g.members.length > 0);
  }, [genGroups, selectedGroup, search]);

  const totalVisibleMembers = useMemo(
    () => visibleGroups.reduce((sum, g) => sum + g.members.length, 0),
    [visibleGroups]
  );

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-2 sm:p-5 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-3xl border border-cyan-500/40 bg-[#101524] shadow-[0_24px_80px_rgba(0,0,0,0.92)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/80 bg-[#171f35] px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-cyan-400 to-pink-400 text-slate-950 shadow">
              <BookMarked className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-black text-white sm:text-lg">
                  📖 KOR 2026 공식 걸그룹 도감
                </h2>
                <span className="rounded-full border border-cyan-400/40 bg-cyan-500/15 px-2.5 py-0.5 text-[11px] font-black text-cyan-300">
                  {allGroups.length}개 그룹 · {IDOLS.length}명
                </span>
              </div>
              <p className="mt-0.5 text-xs font-medium text-slate-400">
                수록된 2~5세대 걸그룹과 멤버를 한눈에 확인하고 카드를 클릭해 상세 능력치를 스카우팅하세요.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Toggle */}
            <div className="flex shrink-0 rounded-xl border border-slate-700 bg-slate-900 p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('cards')}
                className={`flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-extrabold transition sm:px-2.5 sm:py-1.5 sm:text-xs ${
                  viewMode === 'cards'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <LayoutGrid className="h-3.5 w-3.5" />
                <span>포토 도감</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('directory')}
                className={`flex items-center gap-1 whitespace-nowrap rounded-lg px-2 py-1 text-[11px] font-extrabold transition sm:px-2.5 sm:py-1.5 sm:text-xs ${
                  viewMode === 'directory'
                    ? 'bg-cyan-400 text-slate-950'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                <List className="h-3.5 w-3.5" />
                <span>그룹 요약</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-600 bg-slate-800 p-2 text-slate-300 hover:border-cyan-400 hover:text-white"
              aria-label="도감 닫기"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="space-y-2.5 border-b border-slate-800 bg-[#131a2c] px-5 py-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            {/* Generation Tabs — Single horizontal row on mobile */}
            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto sm:flex-wrap">
              {[
                { id: 'all', label: `전체 (${IDOLS.length})` },
                { id: 2, label: `2세대 (${IDOLS.filter((i) => i.gen === 2).length})` },
                { id: 3, label: `3세대 (${IDOLS.filter((i) => i.gen === 3).length})` },
                { id: 4, label: `4세대 (${IDOLS.filter((i) => i.gen === 4).length})` },
                { id: 5, label: `5세대 (${IDOLS.filter((i) => i.gen === 5).length})` }
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setGenFilter(tab.id);
                    setSelectedGroup('all');
                  }}
                  className={`whitespace-nowrap rounded-xl px-3 py-1.5 text-xs font-black transition ${
                    genFilter === tab.id
                      ? 'bg-cyan-400 text-slate-950 shadow'
                      : 'bg-slate-800/90 text-slate-300 hover:bg-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Search Input */}
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5">
                <Search className="h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="그룹명·멤버명·곡·소속사 검색..."
                  className="w-44 bg-transparent text-xs font-medium text-white placeholder-slate-500 outline-none sm:w-56"
                />
                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch('')}
                    className="text-slate-400 hover:text-white"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
              <span className="hidden text-xs font-bold text-slate-400 sm:inline">
                표시 중: <strong className="text-cyan-300">{visibleGroups.length}</strong>그룹 /{' '}
                <strong className="text-white">{totalVisibleMembers}</strong>명
              </span>
            </div>
          </div>

          {/* Quick Group Index Chips */}
          <div className="flex max-h-20 flex-wrap gap-1.5 overflow-y-auto pr-1">
            <button
              type="button"
              onClick={() => setSelectedGroup('all')}
              className={`whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-black transition ${
                selectedGroup === 'all'
                  ? 'border-cyan-300 bg-cyan-400/20 text-cyan-200'
                  : 'border-slate-700 bg-slate-900/80 text-slate-400 hover:border-slate-500 hover:text-slate-200'
              }`}
            >
              전체 그룹 ({genGroups.length})
            </button>
            {genGroups.map((g) => {
              const active = selectedGroup === g.name;
              return (
                <button
                  key={g.name}
                  type="button"
                  onClick={() => setSelectedGroup(active ? 'all' : g.name)}
                  className={`whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-bold transition ${
                    active
                      ? 'border-pink-400 bg-pink-500/25 text-white shadow'
                      : 'border-slate-700/80 bg-[#182036] text-slate-300 hover:border-cyan-400/60 hover:text-white'
                  }`}
                >
                  <span className="mr-1 text-[10px] opacity-70">{g.gen}G</span>
                  {g.name} <span className="text-cyan-300">({g.members.length})</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-5">
          {visibleGroups.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 text-center">
              <Sparkles className="h-8 w-8 text-slate-600" />
              <p className="mt-2 text-sm font-bold text-slate-400">
                검색 조건에 해당하는 그룹이나 멤버가 없습니다.
              </p>
            </div>
          ) : viewMode === 'directory' ? (
            /* COMPACT DIRECTORY MATRIX VIEW */
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
              {visibleGroups.map((group) => (
                <div
                  key={group.name}
                  className="flex flex-col justify-between rounded-2xl border border-slate-700/80 bg-[#151d32] p-4 transition hover:border-cyan-400/60"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 border-b border-slate-700/70 pb-3">
                      <div className="flex items-center gap-2.5">
                        <AgencyLogo agency={group.agency} size={34} />
                        <div>
                          <div className="flex items-center gap-1.5">
                            <h3 className="text-sm font-black text-white">{group.name}</h3>
                            <span
                              className={`rounded border px-1.5 py-0.5 text-[10px] font-black ${
                                GEN_PILL_STYLES[group.gen]
                              }`}
                            >
                              {GEN_LABELS[group.gen]}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-slate-400">
                            {group.agency} · {group.members.length}명
                          </div>
                        </div>
                      </div>
                      <div className="rounded-lg bg-amber-500/15 px-2 py-1 text-right">
                        <div className="text-[9px] font-bold text-amber-200/80">AVG OVR</div>
                        <div className="text-xs font-black text-amber-300">{group.avgOvr}</div>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {group.members.map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => onInspect && onInspect(m)}
                          className="rounded-lg border border-slate-700 bg-slate-900/90 px-2.5 py-1 text-xs font-bold text-slate-200 transition hover:border-cyan-400 hover:bg-cyan-500/15 hover:text-white"
                        >
                          {m.name}{' '}
                          <span className="ml-0.5 text-[10px] font-black text-amber-300">
                            {m.ovr}
                          </span>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            /* GROUP-BY-GROUP PHOTOCARD ENCYCLOPEDIA VIEW */
            <div className="space-y-6">
              {visibleGroups.map((group) => (
                <section
                  key={group.name}
                  className="rounded-2xl border border-slate-700/80 bg-[#141b2e]/90 p-4"
                >
                  <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2 border-b border-slate-700/70 pb-3">
                    <div className="flex items-center gap-3">
                      <AgencyLogo agency={group.agency} size={36} />
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="text-base font-black text-white">{group.name}</h3>
                          <span
                            className={`rounded-md border px-2 py-0.5 text-[10px] font-black ${
                              GEN_PILL_STYLES[group.gen]
                            }`}
                          >
                            {GEN_LABELS[group.gen]}
                          </span>
                        </div>
                        <div className="text-xs font-semibold text-slate-400">
                          소속사: {group.agency} · 수록 인원 {group.members.length}명
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-amber-400/35 bg-amber-500/10 px-3 py-1 text-xs font-black text-amber-300">
                      그룹 평균 OVR {group.avgOvr}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 sm:gap-3 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                    {group.members.map((m) => (
                      <PhotoCard
                        key={m.id}
                        idol={m}
                        liveMaster={liveMaster}
                        onInspect={onInspect}
                        onClick={onInspect}
                        compact
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
