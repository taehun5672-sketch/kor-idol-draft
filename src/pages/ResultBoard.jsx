import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Download,
  Copy,
  Check,
  Trophy,
  Heart,
  ArrowLeftRight,
  BarChart3,
  LayoutGrid,
  RotateCcw,
  Sparkles,
  Tv,
  Palette,
  Wand2,
  Lock,
  Rocket,
  Volume2,
  Square
} from 'lucide-react';
import { IDOL_MAP, STAT_META } from '../data/idols';
import { AgencyLogo } from '../data/agencyLogos';
import PhotoCard from '../components/PhotoCard';
import RadarChart from '../components/RadarChart';
import DraftBoardModal from '../components/DraftBoardModal';
import MusicShowStage from '../components/MusicShowStage';
import AwardsCeremony from '../components/AwardsCeremony';
import PixelIdolSprite from '../components/PixelIdolSprite';
import {
  CONCEPT_PRESETS,
  assignTeamPositions,
  computeAwards,
  computeTeamStats,
  computeTeamSynergies,
  evaluateGroupBranding,
  formatRosterText,
  generateAiGroupName
} from '../utils/draftLogic';
import { sound, selectGroupTrack } from '../utils/sound';

const POSTER_THEMES = {
  neon: {
    id: 'neon',
    label: '🌌 네온 스테이지',
    exportBg: '#0b0e17',
    cardClass:
      'border-cyan-400/50 bg-gradient-to-br from-[#0e1424] via-[#131b31] to-[#1d142c] text-white',
    eyebrow: 'text-cyan-300',
    subText: 'text-slate-400',
    divider: 'border-slate-700/80',
    statBox: 'border-slate-700/80 bg-slate-950/70',
    ovrBox: 'border-amber-400/60 bg-amber-500/15 text-amber-300',
    ovrLabel: 'text-amber-200',
    pillBg: 'border-slate-700 bg-slate-950/80 text-white',
    footerText: 'text-slate-500 border-slate-800'
  },
  magazine: {
    id: 'magazine',
    label: '📰 매거진 화이트',
    exportBg: '#f8fafc',
    cardClass:
      'border-slate-300 bg-gradient-to-br from-[#ffffff] via-[#f8fafc] to-[#eef2ff] text-slate-950',
    eyebrow: 'text-rose-600',
    subText: 'text-slate-500',
    divider: 'border-slate-200',
    statBox: 'border-slate-200 bg-white/90 shadow-sm',
    ovrBox: 'border-slate-900 bg-slate-950 text-amber-300',
    ovrLabel: 'text-slate-300',
    pillBg: 'border-slate-200 bg-white text-slate-900 shadow-sm',
    footerText: 'text-slate-400 border-slate-200'
  },
  gold: {
    id: 'gold',
    label: '🏆 골드 어워즈',
    exportBg: '#0c0a07',
    cardClass:
      'border-amber-400/70 bg-gradient-to-br from-[#141009] via-[#1f170b] to-[#0f0c08] text-amber-50',
    eyebrow: 'text-amber-300',
    subText: 'text-amber-200/70',
    divider: 'border-amber-500/30',
    statBox: 'border-amber-500/35 bg-black/55',
    ovrBox: 'border-amber-300 bg-gradient-to-b from-amber-400/25 to-amber-600/20 text-amber-200',
    ovrLabel: 'text-amber-100',
    pillBg: 'border-amber-500/40 bg-black/65 text-amber-50',
    footerText: 'text-amber-400/60 border-amber-500/25'
  }
};

export default function ResultBoard({
  gameState,
  liveMaster,
  currentUid,
  onSyncState,
  onInspect,
  onRestart
}) {
  const { teams = [], picks = [], settings = {}, votes = {}, tradeHistory = [] } = gameState;
  const isOnline = settings.playType === 'online';

  // Find current user's owned team
  const myOwnedTeam = useMemo(
    () =>
      teams.find((t) => !t.isAi && (!isOnline || t.ownerUid === currentUid)) ||
      teams.find((t) => !t.isAi) ||
      teams[0],
    [teams, isOnline, currentUid]
  );

  // Flow gate: must confirm Team Debut first before entering Music Show Battle & Official Awards!
  const [debutConfirmed, setDebutConfirmed] = useState(Boolean(gameState.debutConfirmed));
  const [activeTab, setActiveTab] = useState('debut'); // 'debut' | 'battle' | 'awards' | 'radar' | 'trade'
  const [selectedTeamId, setSelectedTeamId] = useState(myOwnedTeam?.id || teams[0]?.id || '');

  // Per-club Poster Theme & Dream Group Branding (only editable on user's OWN team!)
  const [posterThemeMap, setPosterThemeMap] = useState(() => {
    const m = {};
    teams.forEach((t) => {
      m[t.id] = 'neon';
    });
    return m;
  });

  const [brandingMap, setBrandingMap] = useState(() => {
    const init = {};
    const usedNames = new Set();
    teams.forEach((t) => {
      const st = computeTeamStats(t.roster || []);
      const topKey = [...STAT_META].sort((a, b) => st.stats[b.key] - st.stats[a.key])[0]?.key;
      const defaultConcept =
        topKey === 'vocal'
          ? 'vocaldiva'
          : topKey === 'perf' || topKey === 'dance'
            ? 'girlcrush'
            : topKey === 'variety'
              ? 'kitschpop'
              : 'highteen';
      const chosenConcept = t.groupConceptId || defaultConcept;
      const chosenName =
        t.groupBrandName || generateAiGroupName(t, chosenConcept, usedNames);
      usedNames.add(chosenName);
      init[t.id] = {
        groupName: chosenName,
        conceptId: chosenConcept
      };
    });
    return init;
  });

  // 4 Music Shows results tracker: { musicbank, musiccore, inkigayo, mcountdown }
  const [showResultsMap, setShowResultsMap] = useState({});
  const [awardsCompleted, setAwardsCompleted] = useState(false);
  const [previewPlayingId, setPreviewPlayingId] = useState(null);

  // Assign every team its own distinct concept-matched debut title track (no two teams share a song!)
  const teamTracksMap = useMemo(() => {
    const usedIds = new Set();
    const map = {};
    teams.forEach((t) => {
      const br = brandingMap[t.id] || { groupName: t.name, conceptId: 'highteen' };
      const key = `${t.id}_${br.groupName || t.name}_${(t.roster || []).join(',')}`;
      map[t.id] = selectGroupTrack(br.conceptId || 'highteen', key, usedIds);
    });
    return map;
  }, [teams, brandingMap]);

  // If user switches concept/group while previewing, immediately switch to the new track!
  useEffect(() => {
    if (!previewPlayingId) return;
    if (activeTab !== 'debut') {
      sound.stopStageBgm();
      setPreviewPlayingId(null);
      return;
    }
    const br = brandingMap[previewPlayingId];
    const track = teamTracksMap[previewPlayingId];
    if (br && track) {
      sound.startStageBgm(br.conceptId, track);
    }
  }, [activeTab, previewPlayingId, brandingMap, teamTracksMap]);

  useEffect(() => {
    return () => {
      sound.stopStageBgm();
    };
  }, []);

  const toggleDebutSongPreview = (teamId, conceptId) => {
    if (previewPlayingId === teamId) {
      sound.stopStageBgm();
      setPreviewPlayingId(null);
      return;
    }
    const track = teamTracksMap[teamId];
    sound.startStageBgm(conceptId, track);
    setPreviewPlayingId(teamId);
  };

  const [compareA, setCompareA] = useState(teams[0]?.id || '');
  const [compareB, setCompareB] = useState(teams[1]?.id || teams[0]?.id || '');

  // 1:1 Trade state
  const [tradeTeamA, setTradeTeamA] = useState(myOwnedTeam?.id || teams[0]?.id || '');
  const [tradeTeamB, setTradeTeamB] = useState(
    teams.find((t) => t.id !== myOwnedTeam?.id)?.id || teams[0]?.id || ''
  );
  const [tradeMemberA, setTradeMemberA] = useState('');
  const [tradeMemberB, setTradeMemberB] = useState('');
  const [tradeNotice, setTradeNotice] = useState('');

  const [exportingPng, setExportingPng] = useState(false);
  const [copiedText, setCopiedText] = useState(false);
  const [showBoard, setShowBoard] = useState(false);

  const posterRef = useRef(null);

  const selectedTeam = useMemo(
    () => teams.find((t) => t.id === selectedTeamId) || teams[0],
    [teams, selectedTeamId]
  );

  // Strict Ownership Check: user can ONLY edit their own team (never AI or other players' clubs!)
  const canEditSelectedTeam = Boolean(
    selectedTeam && !selectedTeam.isAi && (!isOnline || selectedTeam.ownerUid === currentUid)
  );

  const selectedStats = useMemo(
    () => computeTeamStats(selectedTeam?.roster || []),
    [selectedTeam]
  );

  const selectedSynergies = useMemo(
    () => computeTeamSynergies(selectedTeam?.roster || []),
    [selectedTeam]
  );

  const selectedRoles = useMemo(
    () => assignTeamPositions(selectedTeam?.roster || []),
    [selectedTeam]
  );

  const selectedBranding = brandingMap[selectedTeam?.id] || {
    groupName: selectedTeam?.name || '',
    conceptId: 'highteen'
  };

  const selectedBrandEval = useMemo(
    () =>
      evaluateGroupBranding(
        selectedBranding.groupName,
        selectedBranding.conceptId,
        selectedStats
      ),
    [selectedBranding, selectedStats]
  );

  const selectedEffectiveOvr = +(
    selectedStats.ovr +
    selectedSynergies.totalBonus * 0.4 +
    selectedBrandEval.bonus * 0.5
  ).toFixed(1);

  const posterTheme = posterThemeMap[selectedTeam?.id] || 'neon';
  const theme = POSTER_THEMES[posterTheme] || POSTER_THEMES.neon;

  const updateTeamBranding = (teamId, patch) => {
    if (!canEditSelectedTeam || teamId !== selectedTeam?.id) return;
    setBrandingMap((prev) => ({
      ...prev,
      [teamId]: {
        ...(prev[teamId] || { groupName: '', conceptId: 'highteen' }),
        ...patch
      }
    }));
  };

  const handleConfirmDebut = () => {
    setDebutConfirmed(true);
    sound.playRouletteWin();
    onSyncState({
      ...gameState,
      debutConfirmed: true
    });
    setActiveTab('battle');
  };

  const handleShowComplete = (showId, resultObj) => {
    setShowResultsMap((prev) => ({ ...prev, [showId]: resultObj }));
  };

  const teamAObj = teams.find((t) => t.id === compareA) || teams[0];
  const teamBObj = teams.find((t) => t.id === compareB) || teams[1] || teams[0];
  const statsA = useMemo(() => computeTeamStats(teamAObj?.roster || []), [teamAObj]);
  const statsB = useMemo(() => computeTeamStats(teamBObj?.roster || []), [teamBObj]);

  // 7 Official KOR Awards (4 Individual + 2 Team + 1 Grand Prize MAMA Daesang)
  const awards = useMemo(
    () => computeAwards(teams, picks, settings.draftMode, brandingMap, showResultsMap),
    [teams, picks, settings.draftMode, brandingMap, showResultsMap]
  );

  // Vote tallies
  const voteCounts = useMemo(() => {
    const counts = {};
    teams.forEach((t) => {
      counts[t.id] = 0;
    });
    Object.values(votes || {}).forEach((tid) => {
      if (counts[tid] !== undefined) counts[tid] += 1;
    });
    return counts;
  }, [teams, votes]);

  const totalVotes = Object.values(voteCounts).reduce((a, b) => a + b, 0);
  const myVoteTeamId = votes?.[currentUid || 'local_user'] || null;

  const handleDownloadPoster = async () => {
    if (!posterRef.current || !selectedTeam) return;
    setExportingPng(true);
    try {
      const { toPng } = await import('html-to-image');
      const dataUrl = await toPng(posterRef.current, {
        cacheBust: true,
        pixelRatio: 2,
        backgroundColor: theme.exportBg
      });
      const fileLabel = (selectedBranding.groupName || selectedTeam.name).replace(/\s+/g, '_');
      const a = document.createElement('a');
      a.download = `KOR_2026_DEBUT_${fileLabel}.png`;
      a.href = dataUrl;
      a.click();
    } catch (err) {
      console.error('[KOR Poster PNG] export error:', err);
      alert('일부 외부 이미지 CORS 제한으로 PNG 캡처에 실패했습니다. 텍스트 복사를 이용해 주세요.');
    } finally {
      setExportingPng(false);
    }
  };

  const handleCopyRosterText = async () => {
    if (!selectedTeam) return;
    try {
      await navigator.clipboard.writeText(formatRosterText(selectedTeam, selectedBranding));
      setCopiedText(true);
      setTimeout(() => setCopiedText(false), 2000);
    } catch {
      // ignore
    }
  };

  const handleVote = (teamId) => {
    const voterKey = currentUid || 'local_user';
    onSyncState({
      ...gameState,
      votes: {
        ...(votes || {}),
        [voterKey]: teamId
      }
    });
  };

  const handleExecuteTrade = () => {
    if (!tradeTeamA || !tradeTeamB || tradeTeamA === tradeTeamB) return;
    if (!tradeMemberA || !tradeMemberB) return;

    const tA = teams.find((t) => t.id === tradeTeamA);
    const tB = teams.find((t) => t.id === tradeTeamB);
    if (!tA || !tB) return;

    const nextTeams = teams.map((t) => {
      if (t.id === tradeTeamA) {
        return {
          ...t,
          roster: t.roster.map((id) => (id === tradeMemberA ? tradeMemberB : id))
        };
      }
      if (t.id === tradeTeamB) {
        return {
          ...t,
          roster: t.roster.map((id) => (id === tradeMemberB ? tradeMemberA : id))
        };
      }
      return t;
    });

    const mA = IDOL_MAP[tradeMemberA];
    const mB = IDOL_MAP[tradeMemberB];
    const logItem = {
      id: `tr_${Date.now()}`,
      text: `${tA.name}(${mA?.name}) ⇄ ${tB.name}(${mB?.name}) 1:1 트레이드 성사`,
      time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
    };

    sound.playTrade();
    onSyncState({
      ...gameState,
      teams: nextTeams,
      tradeHistory: [logItem, ...(tradeHistory || [])]
    });

    setTradeMemberA('');
    setTradeMemberB('');
    setShowResultsMap({});
    setTradeNotice(
      `🤝 트레이드 완료! ${logItem.text} — 로스터·시너지·레이더 차트·시상식이 즉시 재계산되었습니다.`
    );
    setTimeout(() => setTradeNotice(''), 4000);
  };

  const tradeTeamAObj = teams.find((t) => t.id === tradeTeamA);
  const tradeTeamBObj = teams.find((t) => t.id === tradeTeamB);

  return (
    <div className="mx-auto max-w-7xl px-2.5 py-3 sm:px-4 sm:py-6">
      {/* Header Banner — Compact on mobile */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-cyan-500/40 bg-[#121727]/95 px-3.5 py-3 shadow-2xl sm:mb-6 sm:gap-4 sm:rounded-3xl sm:px-6 sm:py-5">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-1 rounded-full border border-amber-400/50 bg-amber-500/15 px-2.5 py-0.5 text-[10px] font-black text-amber-300 sm:gap-1.5 sm:px-3 sm:py-1 sm:text-xs">
            <Trophy className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
            <span>KOR 2026 · DEBUT & AWARDS</span>
          </div>
          <h1 className="mt-1.5 text-lg font-black text-white sm:mt-2 sm:text-3xl">
            {debutConfirmed
              ? '🔥 데뷔 완료! 4대 음방 & 공식 시상식'
              : '🚀 팀 데뷔 준비 — 그룹명·콘셉트 확정'}
          </h1>
        </div>

        <div className="flex w-full items-center gap-2 sm:w-auto">
          <button
            type="button"
            onClick={() => setShowBoard(true)}
            className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-600 bg-[#182036] px-3 py-2 text-xs font-extrabold text-slate-200 hover:border-cyan-400 sm:flex-initial sm:px-4 sm:py-2.5"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-cyan-300 sm:h-4 sm:w-4" />
            <span>전체 보드</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-cyan-400 to-pink-400 px-3 py-2 text-xs font-black text-slate-950 hover:brightness-110 sm:flex-initial sm:px-5 sm:py-2.5"
          >
            <RotateCcw className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            <span>새 드래프트</span>
          </button>
        </div>
      </div>

      {/* Navigation Tabs — Single horizontal strip on mobile (zero vertical stacking!) */}
      <div className="no-scrollbar mb-3.5 flex flex-nowrap gap-1.5 overflow-x-auto pb-1 sm:mb-6 sm:flex-wrap sm:gap-2 sm:pb-0">
        {[
          { id: 'debut', short: '🚀 팀 데뷔', label: '🚀 팀 데뷔 (로스터 포스터)', locked: false },
          {
            id: 'battle',
            short: debutConfirmed ? '📺 4대 음방' : '🔒 4대 음방',
            label: debutConfirmed ? '📺 4대 음방 배틀' : '🔒 4대 음방 배틀 (데뷔 후)',
            locked: !debutConfirmed
          },
          {
            id: 'awards',
            short: debutConfirmed ? '🏆 시상식' : '🔒 시상식',
            label: debutConfirmed ? '🏆 공식 시상식 & 우승 투표' : '🔒 공식 시상식 (데뷔 후)',
            locked: !debutConfirmed
          },
          { id: 'radar', short: '📊 레이더', label: '📊 구단 5각 레이더 비교', locked: false },
          { id: 'trade', short: '🤝 트레이드', label: '🤝 사후 1:1 트레이드', locked: false }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            disabled={tab.locked}
            onClick={() => !tab.locked && setActiveTab(tab.id)}
            className={`shrink-0 whitespace-nowrap rounded-xl border-2 px-3 py-2 text-xs font-black transition sm:rounded-2xl sm:px-4 sm:py-2.5 sm:text-sm ${
              activeTab === tab.id
                ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                : tab.locked
                  ? 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                  : 'border-slate-700/80 bg-[#141b2e] text-slate-300 hover:border-slate-500'
            }`}
          >
            <span className="sm:hidden">{tab.short}</span>
            <span className="hidden sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ===================================================================
          TAB 1: 🚀 팀 데뷔 (ROSTER POSTER + OWN-TEAM LOCK + DEBUT LAUNCH)
         =================================================================== */}
      {activeTab === 'debut' && selectedTeam && (
        <div className="space-y-3.5 sm:space-y-5">
          {/* Debut Launch Banner */}
          {!debutConfirmed && (
            <div className="flex flex-col gap-3 rounded-2xl border-2 border-pink-400/70 bg-gradient-to-r from-pink-500/20 via-violet-500/15 to-cyan-500/15 px-3.5 py-3 shadow-[0_0_30px_rgba(244,114,182,0.22)] sm:flex-row sm:items-center sm:justify-between sm:gap-4 sm:px-5 sm:py-4">
              <div className="flex items-center gap-2.5 sm:gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-pink-500 to-amber-400 text-slate-950 shadow sm:h-11 sm:w-11 sm:rounded-2xl">
                  <Rocket className="h-5 w-5 sm:h-6 sm:w-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs font-black text-white sm:text-sm">
                    내 팀({myOwnedTeam?.name}) 그룹명·콘셉트를 정하고 시즌 개막!
                  </div>
                  <div className="text-[11px] font-semibold text-slate-300 sm:text-xs">
                    데뷔 확정 시 4대 음악방송 배틀과 공식 시상식이 열립니다.
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleConfirmDebut}
                className="animate-pulse-glow flex w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-400 px-5 py-2.5 text-xs font-black text-slate-950 shadow-xl transition hover:scale-[1.02] sm:w-auto sm:rounded-2xl sm:px-6 sm:py-3 sm:text-sm"
              >
                <Rocket className="h-4 w-4" />
                <span>🎉 팀 데뷔 확정 & 시즌 개막!</span>
              </button>
            </div>
          )}

          {/* Club Selector + Export Actions — Horizontal scrollable chips on mobile */}
          <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3">
            <div className="no-scrollbar flex flex-nowrap items-center gap-1.5 overflow-x-auto pb-0.5 sm:flex-wrap sm:gap-2 sm:pb-0">
              {teams.map((t) => {
                const st = computeTeamStats(t.roster || []);
                const syn = computeTeamSynergies(t.roster || []);
                const active = t.id === selectedTeam.id;
                const isMine = !t.isAi && (!isOnline || t.ownerUid === currentUid);
                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setSelectedTeamId(t.id)}
                    className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border-2 px-3 py-1.5 transition sm:gap-2 sm:px-3.5 sm:py-2 ${
                      active
                        ? 'border-cyan-400 bg-[#1c2848] text-white'
                        : 'border-slate-700 bg-[#141b2e] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <AgencyLogo agency={t.agency} size={22} />
                    <span className="text-xs font-black">
                      {t.name}
                      {isMine ? ' (내 팀)' : ''}
                    </span>
                    {!isMine && <Lock className="h-3 w-3 shrink-0 text-slate-400" />}
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                      {st.ovr}
                      {syn.totalBonus > 0 ? `+${syn.totalBonus}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center">
              <button
                type="button"
                disabled={exportingPng}
                onClick={handleDownloadPoster}
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 px-3 py-2 text-xs font-black text-slate-950 shadow-lg hover:brightness-110 disabled:opacity-50 sm:gap-2 sm:px-5 sm:py-2.5"
              >
                <Download className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                <span className="sm:hidden">{exportingPng ? '저장 중...' : 'PNG 저장'}</span>
                <span className="hidden sm:inline">
                  {exportingPng ? 'PNG 렌더링 중...' : '고화질 PNG 1장 저장'}
                </span>
              </button>
              <button
                type="button"
                onClick={handleCopyRosterText}
                className="flex items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-600 bg-[#182036] px-3 py-2 text-xs font-extrabold text-slate-200 hover:border-cyan-400 sm:px-4 sm:py-2.5"
              >
                {copiedText ? (
                  <Check className="h-4 w-4 text-emerald-400" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
                <span>{copiedText ? '복사 완료!' : '텍스트 복사'}</span>
              </button>
            </div>
          </div>

          {/* OWN-TEAM DEBUT BRANDING & POSTER THEME STUDIO (LOCKED FOR OTHER CLUBS!) */}
          <div className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-700/80 bg-[#121727]/95 p-4 lg:grid-cols-12">
            <div className="space-y-3 lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-black text-pink-300">
                  <Wand2 className="h-4 w-4" />
                  <span>데뷔 걸그룹명 & 무대 콘셉트 (4대 음방 무대 연출·점수에 즉시 반영!)</span>
                </div>
                {!canEditSelectedTeam && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-slate-600 bg-slate-800 px-2.5 py-0.5 text-[11px] font-black text-slate-300">
                    <Lock className="h-3 w-3 text-amber-300" />
                    타 구단 (열람 전용)
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2.5">
                <input
                  type="text"
                  maxLength={22}
                  disabled={!canEditSelectedTeam}
                  value={selectedBranding.groupName}
                  onChange={(e) =>
                    updateTeamBranding(selectedTeam.id, { groupName: e.target.value })
                  }
                  placeholder="데뷔 그룹명 입력 (예: NEON NOVA)"
                  className="min-w-[200px] flex-1 rounded-xl border border-slate-600 bg-slate-900 px-3.5 py-2 text-sm font-black text-white outline-none focus:border-pink-400 disabled:cursor-not-allowed disabled:opacity-55"
                />
                <select
                  disabled={!canEditSelectedTeam}
                  value={selectedBranding.conceptId}
                  onChange={(e) =>
                    updateTeamBranding(selectedTeam.id, { conceptId: e.target.value })
                  }
                  className="rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-black text-cyan-200 outline-none focus:border-cyan-400 disabled:cursor-not-allowed disabled:opacity-55"
                >
                  {CONCEPT_PRESETS.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[11px]">
                <span className="rounded-lg border border-pink-400/50 bg-pink-500/15 px-2.5 py-1 font-black text-pink-200">
                  브랜딩 케미 +{selectedBrandEval.bonus}
                </span>
                {selectedBrandEval.reasons.map((r, i) => (
                  <span key={i} className="font-semibold text-slate-300">
                    · {r}
                  </span>
                ))}
              </div>
            </div>

            {/* 3 Poster Theme Buttons (also locked for non-owned clubs) */}
            <div className="flex flex-col justify-between space-y-2 border-t border-slate-800 pt-3 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
              <div className="flex items-center gap-1.5 text-xs font-black text-cyan-300">
                <Palette className="h-4 w-4" />
                <span>포스터 디자인 테마 (3종)</span>
              </div>
              <div className="grid grid-cols-3 gap-2">
                {Object.values(POSTER_THEMES).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!canEditSelectedTeam}
                    onClick={() =>
                      canEditSelectedTeam &&
                      setPosterThemeMap((prev) => ({ ...prev, [selectedTeam.id]: t.id }))
                    }
                    className={`rounded-xl border-2 px-2 py-2.5 text-xs font-black transition disabled:cursor-not-allowed disabled:opacity-50 ${
                      posterTheme === t.id
                        ? 'border-cyan-400 bg-cyan-500/20 text-white'
                        : 'border-slate-700 bg-slate-900 text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* LIVE PIXEL SQUAD DEBUT PREVIEW BAR */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-cyan-500/35 bg-[#12182b] px-5 py-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs font-black text-cyan-300">
                <span>👾 데뷔 도트 캐릭터 라인업 미리보기 ({selectedBrandEval.concept.label})</span>
                {teamTracksMap[selectedTeam.id] && (
                  <span className="rounded-full border border-pink-400/50 bg-pink-500/15 px-2.5 py-0.5 text-[10px] text-pink-200">
                    ♪ 데뷔곡: {teamTracksMap[selectedTeam.id].title} ({teamTracksMap[selectedTeam.id].bpm} BPM)
                  </span>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2.5 text-[11px] font-medium text-slate-400">
                <span>그룹명과 콘셉트에 따라 각 팀만의 고유 데뷔곡과 도트 무대 의상이 결정됩니다!</span>
                <button
                  type="button"
                  onClick={() =>
                    toggleDebutSongPreview(selectedTeam.id, selectedBranding.conceptId)
                  }
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-black transition ${
                    previewPlayingId === selectedTeam.id
                      ? 'border-pink-400 bg-pink-500/25 text-pink-100'
                      : 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                  }`}
                >
                  {previewPlayingId === selectedTeam.id ? (
                    <>
                      <Square className="h-3 w-3 fill-current" />
                      <span>데뷔곡 정지</span>
                    </>
                  ) : (
                    <>
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>데뷔곡 미리듣기</span>
                    </>
                  )}
                </button>
              </div>
            </div>
            <div className="flex flex-wrap items-end gap-3">
              {(selectedTeam.roster || []).map((id) => {
                const idol = IDOL_MAP[id];
                return idol ? (
                  <PixelIdolSprite
                    key={id}
                    idol={idol}
                    liveMaster={liveMaster}
                    conceptId={selectedBranding.conceptId}
                    mode="dance"
                    size="sm"
                  />
                ) : null;
              })}
            </div>
          </div>

          {/* EXPORTABLE KOR 2026 OFFICIAL DEBUT POSTER */}
          <div
            ref={posterRef}
            className={`overflow-hidden rounded-3xl border-2 p-6 shadow-[0_24px_70px_rgba(0,0,0,0.8)] sm:p-8 ${theme.cardClass}`}
          >
            <div
              className={`flex flex-wrap items-center justify-between gap-4 border-b pb-5 ${theme.divider}`}
            >
              <div className="flex items-center gap-4">
                <AgencyLogo agency={selectedTeam.agency} size={64} />
                <div>
                  <div className={`text-xs font-black tracking-[0.2em] ${theme.eyebrow}`}>
                    IDOL DRAFT ARENA · KOR 2026 OFFICIAL DEBUT ROSTER
                  </div>
                  <div className="mt-1 flex flex-wrap items-baseline gap-2.5">
                    <h2 className="text-3xl font-black sm:text-4xl">
                      {selectedBranding.groupName?.trim() || selectedTeam.name}
                    </h2>
                    <span
                      className={`rounded-lg border px-2 py-0.5 text-xs font-extrabold ${theme.pillBg}`}
                    >
                      {selectedBrandEval.concept.label}
                    </span>
                  </div>
                  <div className={`mt-1 text-xs font-bold ${theme.subText}`}>
                    구단: {selectedTeam.name} ({selectedTeam.agency}) · 최종{' '}
                    {selectedTeam.roster?.length || 0}인조 데뷔 라인업
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-4">
                <div className="hidden grid-cols-5 gap-2 md:grid">
                  {STAT_META.map((s) => (
                    <div
                      key={s.key}
                      className={`rounded-xl border px-3 py-2 text-center ${theme.statBox}`}
                    >
                      <div className={`text-[10px] font-bold ${theme.subText}`}>{s.short}</div>
                      <div className="text-sm font-black" style={{ color: s.color }}>
                        {selectedStats.stats[s.key]}
                      </div>
                    </div>
                  ))}
                </div>

                <div className={`rounded-2xl border-2 px-5 py-2.5 text-center ${theme.ovrBox}`}>
                  <div className={`text-[10px] font-black tracking-wider ${theme.ovrLabel}`}>
                    TOTAL RATING
                  </div>
                  <div className="text-3xl font-black leading-none">{selectedEffectiveOvr}</div>
                  <div className="mt-0.5 text-[10px] font-bold opacity-80">
                    기본 {selectedStats.ovr}
                  </div>
                </div>
              </div>
            </div>

            {/* Active Synergies + Auto-Assigned Positions */}
            <div className="mt-4 space-y-2">
              {(selectedSynergies.active.length > 0 || selectedBrandEval.bonus > 0) && (
                <div className="flex flex-wrap gap-1.5">
                  <span className="rounded-full bg-gradient-to-r from-pink-500 to-rose-500 px-2.5 py-1 text-[11px] font-black text-white shadow">
                    ✨ 그룹명·콘셉트 케미 +{selectedBrandEval.bonus}
                  </span>
                  {selectedSynergies.active.map((syn) => (
                    <span
                      key={syn.id}
                      className="rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 px-2.5 py-1 text-[11px] font-black text-white shadow"
                    >
                      {syn.icon} {syn.title} +{syn.bonus}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {Object.entries(selectedRoles).map(([idolId, roleObj]) => {
                  const m = IDOL_MAP[idolId];
                  if (!m) return null;
                  return (
                    <div
                      key={idolId}
                      className={`flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs ${theme.pillBg}`}
                    >
                      <span
                        className={`rounded-full bg-gradient-to-r ${roleObj.color} px-2 py-0.5 text-[10px] font-black text-white`}
                      >
                        {roleObj.role}
                      </span>
                      <span className="font-black">{m.name}</span>
                      <span className={`text-[11px] font-semibold ${theme.subText}`}>
                        ({m.group})
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Optimized Roster PhotoCard Grid (4, 5, 6, 7, 9 members) */}
            <div
              className={`mt-5 grid gap-3 ${
                (selectedTeam.roster?.length || 0) === 4 || (selectedTeam.roster?.length || 0) === 7
                  ? 'grid-cols-2 sm:grid-cols-4'
                  : (selectedTeam.roster?.length || 0) === 6 ||
                      (selectedTeam.roster?.length || 0) === 9
                    ? 'grid-cols-2 sm:grid-cols-3'
                    : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-5'
              }`}
            >
              {(selectedTeam.roster || []).map((id) => {
                const idol = IDOL_MAP[id];
                if (!idol) return null;
                return (
                  <PhotoCard
                    key={id}
                    idol={idol}
                    liveMaster={liveMaster}
                    onInspect={onInspect}
                    roleBadge={selectedRoles[id] || null}
                    compact
                  />
                );
              })}
            </div>

            <div
              className={`mt-6 flex items-center justify-between border-t pt-3 text-[11px] font-extrabold tracking-widest ${theme.footerText}`}
            >
              <span>KOR 2026 · OFFICIAL DRAFT ARENA</span>
              <span>
                {selectedBranding.groupName?.trim() || selectedTeam.name} ·{' '}
                {theme.label.replace(/^[^\s]+\s/, '')} EDITION
              </span>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 2: 📺 4대 음악방송 픽셀 라이브 배틀 (뮤뱅 · 음중 · 인가 · 엠카)
         =================================================================== */}
      {activeTab === 'battle' && debutConfirmed && (
        <MusicShowStage
          teams={teams}
          brandingMap={brandingMap}
          teamTracksMap={teamTracksMap}
          votes={votes}
          liveMaster={liveMaster}
          showResultsMap={showResultsMap}
          onSaveShowResult={handleShowComplete}
        />
      )}

      {/* ===================================================================
          TAB 3: 🏆 MAMA-STYLE 공식 시상식 & 참가자 우승 투표
         =================================================================== */}
      {activeTab === 'awards' && debutConfirmed && (
        <div className="space-y-6">
          <AwardsCeremony
            awards={awards}
            liveMaster={liveMaster}
            brandingMap={brandingMap}
            initialCompleted={awardsCompleted}
            onComplete={() => setAwardsCompleted(true)}
          />

          {/* Championship Vote */}
          <div className="rounded-3xl border border-pink-500/40 bg-[#121727]/95 p-6 shadow-2xl">
            <h2 className="text-xl font-black text-white">❤️ 참가자 최종 우승 구단 투표</h2>
            <p className="text-xs font-medium text-slate-400">
              가장 완벽한 데뷔 걸그룹을 완성한 구단에 투표하세요 (총 {totalVotes}표 집계 · 4대 음방
              투표 점수에도 반영!)
            </p>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {teams.map((t) => {
                const count = voteCounts[t.id] || 0;
                const pct = totalVotes > 0 ? Math.round((count / totalVotes) * 100) : 0;
                const isMyVote = myVoteTeamId === t.id;
                const st = computeTeamStats(t.roster || []);
                const gName = brandingMap[t.id]?.groupName || t.name;

                return (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => handleVote(t.id)}
                    className={`flex flex-col gap-2 rounded-2xl border-2 p-4 text-left transition ${
                      isMyVote
                        ? 'border-pink-400 bg-pink-500/15 shadow-[0_0_20px_rgba(244,114,182,0.25)]'
                        : 'border-slate-700 bg-[#181f33] hover:border-pink-400/60'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <AgencyLogo agency={t.agency} size={34} />
                        <div>
                          <div className="text-sm font-black text-white">
                            {gName}{' '}
                            <span className="text-xs font-semibold text-slate-400">({t.name})</span>
                          </div>
                          <div className="text-[11px] font-bold text-slate-400">
                            팀 OVR {st.ovr}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 text-sm font-black text-pink-300">
                        <Heart className={`h-4 w-4 ${isMyVote ? 'fill-pink-400 text-pink-400' : ''}`} />
                        <span>
                          {count}표 ({pct}%)
                        </span>
                      </div>
                    </div>

                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-pink-500 to-amber-400 transition-all duration-500"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 4: 📊 구단 5각 레이더 차트 비교
         =================================================================== */}
      {activeTab === 'radar' && (
        <div className="rounded-3xl border border-slate-700/80 bg-[#121727]/95 p-6 shadow-2xl">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-black text-white">📊 구단 간 5각 레이더 차트 전력 비교</h2>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={compareA}
                onChange={(e) => setCompareA(e.target.value)}
                className="rounded-xl border-2 border-cyan-400/70 bg-slate-900 px-3.5 py-2 text-xs font-black text-cyan-200 outline-none"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    [A] {t.name}
                  </option>
                ))}
              </select>
              <span className="text-xs font-black text-slate-400">VS</span>
              <select
                value={compareB}
                onChange={(e) => setCompareB(e.target.value)}
                className="rounded-xl border-2 border-pink-400/70 bg-slate-900 px-3.5 py-2 text-xs font-black text-pink-200 outline-none"
              >
                {teams.map((t) => (
                  <option key={t.id} value={t.id}>
                    [B] {t.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
            <div className="flex justify-center lg:col-span-5">
              <RadarChart
                teamA={teamAObj}
                teamB={teamBObj}
                statsA={statsA.stats}
                statsB={statsB.stats}
                size={320}
              />
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="grid grid-cols-2 gap-3">
                <div className="flex items-center justify-between rounded-2xl border border-cyan-400/40 bg-cyan-500/10 p-4">
                  <div className="flex items-center gap-2.5">
                    <AgencyLogo agency={teamAObj?.agency} size={38} />
                    <div>
                      <div className="text-xs font-bold text-cyan-300">CLUB A</div>
                      <div className="text-base font-black text-white">{teamAObj?.name}</div>
                    </div>
                  </div>
                  <div className="text-3xl font-black text-cyan-300">{statsA.ovr}</div>
                </div>

                <div className="flex items-center justify-between rounded-2xl border border-pink-400/40 bg-pink-500/10 p-4">
                  <div className="flex items-center gap-2.5">
                    <AgencyLogo agency={teamBObj?.agency} size={38} />
                    <div>
                      <div className="text-xs font-bold text-pink-300">CLUB B</div>
                      <div className="text-base font-black text-white">{teamBObj?.name}</div>
                    </div>
                  </div>
                  <div className="text-3xl font-black text-pink-300">{statsB.ovr}</div>
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-slate-700/80 bg-[#171f34] p-4">
                {STAT_META.map((s) => {
                  const vA = statsA.stats[s.key] || 0;
                  const vB = statsB.stats[s.key] || 0;
                  const diff = +(vA - vB).toFixed(1);
                  return (
                    <div key={s.key} className="space-y-1">
                      <div className="flex items-center justify-between text-xs font-black">
                        <span className="text-cyan-300">{vA}</span>
                        <span className="text-slate-200">
                          {s.label}{' '}
                          <span className="text-[11px] font-bold text-slate-400">
                            ({diff > 0 ? `+${diff}` : diff})
                          </span>
                        </span>
                        <span className="text-pink-300">{vB}</span>
                      </div>
                      <div className="grid grid-cols-2 gap-1.5">
                        <div className="flex h-2.5 justify-end overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-cyan-400 transition-all duration-500"
                            style={{ width: `${Math.max(5, Math.min(100, vA))}%` }}
                          />
                        </div>
                        <div className="h-2.5 overflow-hidden rounded-full bg-slate-800">
                          <div
                            className="h-full rounded-full bg-pink-400 transition-all duration-500"
                            style={{ width: `${Math.max(5, Math.min(100, vB))}%` }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          TAB 5: 🤝 사후 1:1 트레이드
         =================================================================== */}
      {activeTab === 'trade' && (
        <div className="rounded-3xl border border-slate-700/80 bg-[#121727]/95 p-6 shadow-2xl">
          <div className="mb-5">
            <h2 className="text-xl font-black text-white">🤝 드래프트 종료 후 1:1 트레이드 센터</h2>
            <p className="mt-1 text-xs font-medium text-slate-400">
              두 구단의 멤버를 1:1로 교환하면 데뷔 포스터, 시너지, 자동 포지션, 레이더 차트, 시상식이 즉시 재계산됩니다.
            </p>
          </div>

          {tradeNotice && (
            <div className="mb-4 rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-4 py-3 text-xs font-black text-emerald-200">
              {tradeNotice}
            </div>
          )}

          <div className="grid grid-cols-1 gap-5 lg:grid-cols-11">
            <div className="space-y-3 rounded-2xl border border-cyan-500/40 bg-[#171f34] p-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-cyan-300">구단 A 선택</span>
                <select
                  value={tradeTeamA}
                  onChange={(e) => {
                    setTradeTeamA(e.target.value);
                    setTradeMemberA('');
                  }}
                  className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-black text-white outline-none"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1">
                {(tradeTeamAObj?.roster || []).map((id) => {
                  const m = IDOL_MAP[id];
                  if (!m) return null;
                  const active = tradeMemberA === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTradeMemberA(id)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-xs font-black">{m.name}</div>
                      <div className="text-[10px] font-semibold text-slate-400">
                        {m.group} · OVR {m.ovr}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-col items-center justify-center gap-3 lg:col-span-1">
              <button
                type="button"
                disabled={
                  !tradeMemberA || !tradeMemberB || !tradeTeamA || !tradeTeamB || tradeTeamA === tradeTeamB
                }
                onClick={handleExecuteTrade}
                className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-r from-cyan-400 to-pink-400 text-slate-950 shadow-lg transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-35"
                title="1:1 트레이드 실행"
              >
                <ArrowLeftRight className="h-6 w-6" />
              </button>
              <span className="text-[11px] font-black text-slate-400">SWAP</span>
            </div>

            <div className="space-y-3 rounded-2xl border border-pink-500/40 bg-[#171f34] p-4 lg:col-span-5">
              <div className="flex items-center justify-between">
                <span className="text-xs font-black text-pink-300">구단 B 선택</span>
                <select
                  value={tradeTeamB}
                  onChange={(e) => {
                    setTradeTeamB(e.target.value);
                    setTradeMemberB('');
                  }}
                  className="rounded-lg border border-slate-600 bg-slate-900 px-3 py-1.5 text-xs font-black text-white outline-none"
                >
                  {teams.map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid max-h-72 grid-cols-2 gap-2 overflow-y-auto pr-1">
                {(tradeTeamBObj?.roster || []).map((id) => {
                  const m = IDOL_MAP[id];
                  if (!m) return null;
                  const active = tradeMemberB === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setTradeMemberB(id)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-pink-400 bg-pink-500/20 text-white'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-xs font-black">{m.name}</div>
                      <div className="text-[10px] font-semibold text-slate-400">
                        {m.group} · OVR {m.ovr}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="mt-5 flex justify-center">
            <button
              type="button"
              disabled={
                !tradeMemberA || !tradeMemberB || !tradeTeamA || !tradeTeamB || tradeTeamA === tradeTeamB
              }
              onClick={handleExecuteTrade}
              className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-pink-400 px-8 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <ArrowLeftRight className="h-4 w-4" />
              <span>1:1 트레이드 확정하기</span>
            </button>
          </div>

          {tradeHistory.length > 0 && (
            <div className="mt-6 border-t border-slate-700/80 pt-4">
              <div className="mb-2 text-xs font-black text-slate-400">트레이드 성사 기록</div>
              <div className="space-y-1.5">
                {tradeHistory.map((item) => (
                  <div
                    key={item.id}
                    className="flex items-center justify-between rounded-xl bg-[#182036] px-3.5 py-2 text-xs font-bold text-slate-200"
                  >
                    <span>🤝 {item.text}</span>
                    <span className="text-slate-500">{item.time}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Full Draft Board Modal */}
      <DraftBoardModal
        open={showBoard}
        onClose={() => setShowBoard(false)}
        teams={teams}
        picks={picks}
        rounds={settings.rounds || 5}
        draftMode={settings.draftMode || 'snake'}
        onInspect={onInspect}
      />
    </div>
  );
}
