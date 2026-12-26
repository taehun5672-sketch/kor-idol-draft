import React, { useMemo, useState } from 'react';
import {
  Gamepad2,
  Users,
  ArrowLeft,
  ArrowRight,
  Sparkles,
  BookOpen,
  BookMarked,
  X,
  Copy,
  Check,
  Bot,
  Globe,
  Shuffle,
  Gavel,
  RefreshCw,
  Dices,
  Plus,
  Play,
  Crown
} from 'lucide-react';
import { IDOLS, IDOL_MAP, SHOWCASE_IDS } from '../data/idols';
import { AGENCIES, AgencyLogo } from '../data/agencyLogos';
import {
  AGENCY_BUDGET_TIERS,
  AI_DIFFICULTIES,
  DRAFT_MODES,
  getAgencyTierConfig,
  getAiDifficultyConfig,
  resolveAiAgencyTier
} from '../utils/draftLogic';
import PhotoCard from '../components/PhotoCard';

const DEFAULT_AI_PRESETS = [
  { name: '광야 유나이티드', agency: 'SM' },
  { name: '성내동 드림즈', agency: 'JYP' },
  { name: '합정 블랙스', agency: 'YG' },
  { name: '청담 스타쉽스', agency: '스타쉽' },
  { name: '용산 쏘스FC', agency: '쏘스뮤직' },
  { name: '한강 어도어스', agency: '어도어' },
  { name: '성수 빌리프', agency: '빌리프랩' },
  { name: '네온 A2O 클럽', agency: 'A2O' }
];

export default function LobbyFlow({
  liveMaster,
  onInspect,
  onOpenDex,
  onOpenGuide,
  onOpenHallOfFame,
  onStartLocalDraft,
  onCreateOnlineRoom,
  onJoinOnlineRoom,
  onlineRoom,
  currentUid,
  onStartOnlineDraft,
  onAddAiToOnlineRoom,
  onLeaveOnlineRoom,
  onlineError
}) {
  // 3-step flow: 1 = Title Main, 2 = Mode Selection, 3 = Rules & Club Setup
  const [step, setStep] = useState(1);
  const [step3MobileTab, setStep3MobileTab] = useState('rules'); // 'rules' | 'club' (keeps mobile Step 3 compact!)
  const [showJoinModal, setShowJoinModal] = useState(false);

  // Step 2: Environment + Draft Mode
  const [playType, setPlayType] = useState('local'); // 'local' | 'online'
  const [draftMode, setDraftMode] = useState('snake'); // 'snake' | 'reverse3' | 'auction' | 'random'
  const [auctionSubMode, setAuctionSubMode] = useState('nomination'); // 'random' | 'nomination'
  const [blindAuction, setBlindAuction] = useState(false); // 1-4: Blind Sealed Auction toggle (hidden bids)
  const [mysteryIdolAuction, setMysteryIdolAuction] = useState(false); // Mystery Idol Auction (hidden idol, 3 fuzzy clues!)

  // Step 3: Rules & Club Setup
  const [selectedGens, setSelectedGens] = useState([2, 3, 4, 5]);
  const [rounds, setRounds] = useState(5);
  const [teamCount, setTeamCount] = useState(4);
  const [pickTimer, setPickTimer] = useState(30); // seconds, 0 = unlimited
  const [maxSameGroup, setMaxSameGroup] = useState(2); // 0 = unlimited
  const [rouletteEnabled, setRouletteEnabled] = useState(true);
  const [missionsEnabled, setMissionsEnabled] = useState(true); // 2-2: Toggleable Secret Mission Cards!
  const [aiDifficulty, setAiDifficulty] = useState('normal'); // Independent AI intelligence: 'easy' | 'normal' | 'hard'
  const [userAgencyTier, setUserAgencyTier] = useState('mid'); // Independent Auction budget tier: 'small'(800) | 'mid'(1000) | 'major'(1300)
  const [aiAgencyTier, setAiAgencyTier] = useState('mid'); // 'small' | 'mid' | 'major' | 'mixed'
  const [clubName, setClubName] = useState('KOR 올스타즈');
  const [clubAgency, setClubAgency] = useState('스타쉽');

  // Join Modal state
  const [joinCode, setJoinCode] = useState('');
  const [joinClubName, setJoinClubName] = useState('드림 엔터');
  const [joinAgency, setJoinAgency] = useState('SM');
  const [joining, setJoining] = useState(false);
  const [creatingRoom, setCreatingRoom] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);

  const showcaseIdols = useMemo(
    () => SHOWCASE_IDS.map((id) => IDOL_MAP[id]).filter(Boolean),
    []
  );

  const eligibleCount = useMemo(
    () => IDOLS.filter((i) => selectedGens.includes(i.gen)).length,
    [selectedGens]
  );

  const toggleGen = (g) => {
    setSelectedGens((prev) => {
      if (prev.includes(g)) {
        if (prev.length === 1) return prev; // Keep at least 1 generation
        return prev.filter((x) => x !== g);
      }
      return [...prev, g].sort();
    });
  };

  const handleLaunchGame = async () => {
    const cleanName = clubName.trim() || 'KOR 올스타즈';
    const diffCfg = getAiDifficultyConfig(aiDifficulty);
    const userTierCfg = getAgencyTierConfig(userAgencyTier);
    const settings = {
      playType,
      draftMode,
      auctionSubMode: mysteryIdolAuction ? 'random' : auctionSubMode,
      blindAuction: draftMode === 'auction' ? blindAuction : false,
      mysteryIdolAuction: draftMode === 'auction' ? mysteryIdolAuction : false,
      selectedGens,
      rounds,
      pickTimer,
      maxSameGroup,
      rouletteEnabled,
      missionsEnabled,
      aiDifficulty: diffCfg.id,
      userAgencyTier: userTierCfg.id,
      aiAgencyTier,
      initialBudget: userTierCfg.budget
    };

    if (playType === 'local') {
      const usedAgencies = new Set([clubAgency]);
      const aiPool = DEFAULT_AI_PRESETS.filter((p) => !usedAgencies.has(p.agency));
      const fallbackAgencies = AGENCIES.filter((a) => !usedAgencies.has(a.id));

      const teams = [
        {
          id: 'team_user',
          name: cleanName,
          agency: clubAgency,
          agencyTier: draftMode === 'auction' ? userTierCfg.id : null,
          isAi: false,
          ownerUid: currentUid || 'local_user',
          roster: [],
          budget: userTierCfg.budget
        }
      ];

      for (let i = 1; i < teamCount; i += 1) {
        const preset = aiPool[i - 1] || {
          name: `AI 구단 ${i}`,
          agency: fallbackAgencies[(i - 1) % fallbackAgencies.length]?.id || 'SM'
        };
        const resolvedTierId = resolveAiAgencyTier(aiAgencyTier, preset.agency, i - 1);
        const aiTierCfg = getAgencyTierConfig(resolvedTierId);
        teams.push({
          id: `team_ai_${i}`,
          name: preset.name,
          agency: preset.agency,
          agencyTier: draftMode === 'auction' ? aiTierCfg.id : null,
          isAi: true,
          ownerUid: `ai_${i}`,
          roster: [],
          budget: aiTierCfg.budget
        });
      }

      onStartLocalDraft({ settings, teams });
    } else {
      setCreatingRoom(true);
      try {
        await onCreateOnlineRoom({
          settings,
          hostClub: {
            name: cleanName,
            agency: clubAgency
          }
        });
      } finally {
        setCreatingRoom(false);
      }
    }
  };

  const handleJoinSubmit = async (e) => {
    e.preventDefault();
    const code = joinCode.trim().toUpperCase();
    if (!code) return;
    setJoining(true);
    try {
      const ok = await onJoinOnlineRoom(code, {
        name: joinClubName.trim() || '참가 구단',
        agency: joinAgency
      });
      if (ok) {
        setShowJoinModal(false);
      }
    } finally {
      setJoining(false);
    }
  };

  const handleCopyRoomCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(true);
      setTimeout(() => setCopiedCode(false), 2000);
    } catch {
      // ignore
    }
  };

  // =========================================================================
  // ONLINE WAITING ROOM VIEW (after creating or joining a room)
  // =========================================================================
  if (onlineRoom && onlineRoom.phase === 'waiting') {
    const isHost = onlineRoom.hostUid === currentUid;
    const roomTeams = onlineRoom.teams || [];
    const modeInfo = DRAFT_MODES[onlineRoom.settings?.draftMode] || DRAFT_MODES.snake;

    return (
      <div className="mx-auto max-w-4xl px-4 py-8">
        <div className="rounded-3xl border border-cyan-500/40 bg-[#121727]/95 p-6 shadow-[0_20px_60px_rgba(0,0,0,0.65)] sm:p-8">
          <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-700/80 pb-5">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/50 bg-cyan-500/15 px-3 py-1 text-xs font-black text-cyan-300">
                <Globe className="h-3.5 w-3.5" />
                <span>KOR 2026 온라인 실시간 대기실</span>
              </div>
              <h2 className="mt-2 text-2xl font-black text-white">
                참가 구단 대기 중 ({roomTeams.length}/8)
              </h2>
            </div>

            <div className="flex items-center gap-2 rounded-2xl border border-amber-400/50 bg-amber-500/10 px-4 py-2.5">
              <div>
                <div className="text-[10px] font-extrabold uppercase tracking-wider text-amber-200/80">
                  ROOM CODE
                </div>
                <div className="font-mono text-2xl font-black tracking-[0.22em] text-amber-300">
                  {onlineRoom.roomCode}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleCopyRoomCode(onlineRoom.roomCode)}
                className="ml-2 rounded-xl border border-amber-400/40 bg-amber-500/20 p-2 text-amber-200 hover:bg-amber-500/35"
                title="방 코드 복사"
              >
                {copiedCode ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {/* Room Rule Summary */}
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-slate-700/80 bg-[#182036] p-3">
              <div className="text-[11px] font-bold text-slate-400">드래프트 방식</div>
              <div className="mt-0.5 text-sm font-black text-cyan-300">{modeInfo.short}</div>
            </div>
            <div className="rounded-xl border border-slate-700/80 bg-[#182036] p-3">
              <div className="text-[11px] font-bold text-slate-400">라운드 / 타이머</div>
              <div className="mt-0.5 text-sm font-black text-white">
                {onlineRoom.settings?.rounds}R ·{' '}
                {onlineRoom.settings?.pickTimer ? `${onlineRoom.settings.pickTimer}초` : '무제한'}
              </div>
            </div>
            <div className="rounded-xl border border-slate-700/80 bg-[#182036] p-3">
              <div className="text-[11px] font-bold text-slate-400">세대 필터</div>
              <div className="mt-0.5 text-sm font-black text-white">
                {(onlineRoom.settings?.selectedGens || []).map((g) => `${g}G`).join(', ')}
              </div>
            </div>
            <div className="rounded-xl border border-slate-700/80 bg-[#182036] p-3">
              <div className="text-[11px] font-bold text-slate-400">AI 난이도 / 순번</div>
              <div className="mt-0.5 text-sm font-black text-amber-300">
                {getAiDifficultyConfig(onlineRoom.settings?.aiDifficulty).shortBadge} ·{' '}
                {onlineRoom.settings?.rouletteEnabled ? '룰렛 ON' : '입장순'}
              </div>
            </div>
          </div>

          {/* Joined Teams */}
          <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {roomTeams.map((t, idx) => (
              <div
                key={t.id}
                className="flex items-center justify-between rounded-2xl border border-slate-700/90 bg-[#19223a] px-4 py-3"
              >
                <div className="flex items-center gap-3">
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-800 text-xs font-black text-slate-300">
                    {idx + 1}
                  </span>
                  <AgencyLogo agency={t.agency} size={38} />
                  <div>
                    <div className="flex items-center gap-1.5 text-sm font-black text-white">
                      <span>{t.name}</span>
                      {t.ownerUid === onlineRoom.hostUid && (
                        <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-black text-amber-300">
                          방장
                        </span>
                      )}
                      {t.isAi && (
                        <span className="rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-black text-violet-300">
                          AI
                        </span>
                      )}
                    </div>
                    <div className="text-xs font-semibold text-slate-400">{t.agency}</div>
                  </div>
                </div>
                <span className="rounded-full bg-emerald-500/20 px-2.5 py-0.5 text-xs font-extrabold text-emerald-300">
                  READY
                </span>
              </div>
            ))}
          </div>

          {/* Actions */}
          <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-slate-700/80 pt-5">
            <button
              type="button"
              onClick={onLeaveOnlineRoom}
              className="rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-sm font-bold text-slate-300 hover:border-rose-400 hover:text-white"
            >
              방 나가기
            </button>

            <div className="flex flex-wrap items-center gap-2.5">
              {isHost && roomTeams.length < 8 && (
                <button
                  type="button"
                  onClick={onAddAiToOnlineRoom}
                  className="flex items-center gap-1.5 rounded-xl border border-violet-400/60 bg-violet-500/20 px-4 py-2.5 text-sm font-extrabold text-violet-200 hover:bg-violet-500/30"
                >
                  <Plus className="h-4 w-4" />
                  <span>AI 구단 추가</span>
                </button>
              )}

              {isHost ? (
                <button
                  type="button"
                  disabled={roomTeams.length < 2}
                  onClick={onStartOnlineDraft}
                  className="flex items-center gap-2 rounded-xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-2.5 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>드래프트 시작 ({roomTeams.length}팀)</span>
                </button>
              ) : (
                <div className="rounded-xl border border-slate-700 bg-slate-900 px-4 py-2.5 text-xs font-bold text-slate-300">
                  방장이 드래프트를 시작할 때까지 잠시 기다려 주세요...
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // =========================================================================
  // 3-STEP START FLOW
  // =========================================================================
  return (
    <div className="mx-auto max-w-6xl px-3 py-4 sm:px-4 sm:py-10">
      {/* STEP 1: CLEAN TITLE MAIN (Fits cleanly in 1 mobile screen!) */}
      {step === 1 && (
        <div className="flex flex-col items-center">
          {/* Official KOR 2026 Title Block */}
          <div className="text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-cyan-400/45 bg-cyan-500/10 px-3 py-1 text-[10px] font-black tracking-[0.16em] text-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.18)] sm:px-4 sm:py-1.5 sm:text-xs">
              <Sparkles className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              <span>KOR 2026 · OFFICIAL DRAFT GAME</span>
            </div>

            <h1 className="mt-2.5 bg-gradient-to-b from-white via-cyan-100 to-cyan-400 bg-clip-text font-display text-4xl tracking-wide text-transparent drop-shadow-[0_6px_24px_rgba(34,211,238,0.3)] sm:mt-4 sm:text-7xl">
              IDOL DRAFT ARENA
            </h1>

            <p className="mx-auto mt-2 max-w-2xl break-keep text-xs font-semibold text-slate-300 sm:mt-3 sm:text-base">
              2~5세대 K-POP 걸그룹 <strong className="text-cyan-300">{IDOLS.length}명</strong>과{' '}
              <strong className="text-pink-300">{AGENCIES.length}개 공식 소속사</strong>로 완성하는
              최강 드림 걸그룹 로스터
            </p>
          </div>

          {/* Primary & Secondary Action Buttons — Side by side on mobile! */}
          <div className="mt-5 grid w-full max-w-md grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:w-auto sm:max-w-none sm:items-center sm:justify-center sm:gap-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="group flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-pink-400 px-4 py-3 text-sm font-black text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.4)] transition hover:scale-[1.03] hover:brightness-110 active:scale-[0.99] sm:gap-3 sm:px-9 sm:py-4 sm:text-lg"
            >
              <Gamepad2 className="h-4 w-4 shrink-0 sm:h-6 sm:w-6" />
              <span>게임 시작</span>
              <ArrowRight className="hidden h-5 w-5 transition-transform group-hover:translate-x-1 sm:block" />
            </button>

            <button
              type="button"
              onClick={() => setShowJoinModal(true)}
              className="flex items-center justify-center gap-2 whitespace-nowrap rounded-2xl border-2 border-slate-600/90 bg-[#151d33] px-4 py-3 text-sm font-black text-white shadow-lg transition hover:border-cyan-400 hover:bg-[#1c2745] sm:gap-2.5 sm:px-7 sm:py-4 sm:text-base"
            >
              <Users className="h-4 w-4 shrink-0 text-cyan-300 sm:h-5 sm:w-5" />
              <span className="sm:hidden">방 코드 참가</span>
              <span className="hidden sm:inline">방 코드로 바로 참가</span>
            </button>
          </div>

          {/* Compact Tutorial, Encyclopedia & Rulebook Triggers */}
          <div className="mt-3 flex flex-wrap items-center justify-center gap-2.5 sm:mt-4 sm:gap-3.5">
            {onOpenGuide && (
              <button
                type="button"
                onClick={() => onOpenGuide('tutorial')}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-amber-400/40 bg-amber-500/10 px-2.5 py-1 text-[11px] font-extrabold text-amber-300 transition hover:text-amber-200 sm:border-0 sm:bg-transparent sm:p-0 sm:text-xs"
              >
                <BookOpen className="h-3.5 w-3.5" />
                <span>5단계 튜토리얼</span>
              </button>
            )}
            {onOpenDex && (
              <button
                type="button"
                onClick={onOpenDex}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-pink-400/40 bg-pink-500/10 px-2.5 py-1 text-[11px] font-extrabold text-pink-300 transition hover:text-pink-200 sm:border-0 sm:bg-transparent sm:p-0 sm:text-xs"
              >
                <BookMarked className="h-3.5 w-3.5" />
                <span>걸그룹 도감 ({IDOLS.length})</span>
              </button>
            )}
            {onOpenGuide && (
              <button
                type="button"
                onClick={() => onOpenGuide('formula')}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-cyan-400/35 bg-cyan-500/10 px-2.5 py-1 text-[11px] font-bold text-cyan-200 transition hover:text-cyan-300 sm:border-0 sm:bg-transparent sm:p-0 sm:text-xs"
              >
                <Sparkles className="h-3.5 w-3.5 text-cyan-400" />
                <span>시너지·음방 공식</span>
              </button>
            )}
            {onOpenHallOfFame && (
              <button
                type="button"
                onClick={onOpenHallOfFame}
                className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-yellow-400/45 bg-yellow-500/15 px-2.5 py-1 text-[11px] font-black text-yellow-200 transition hover:text-yellow-100 sm:border-0 sm:bg-transparent sm:p-0 sm:text-xs"
              >
                <Crown className="h-3.5 w-3.5 text-yellow-300" />
                <span>명예의 전당 · 왕중왕전</span>
              </button>
            )}
          </div>

          {/* 4 Representative PhotoCards Showcase — 2x2 on mobile so all 4 fit cleanly! */}
          <div className="mt-5 w-full sm:mt-10">
            <div className="mb-2 flex items-center justify-between px-1 sm:mb-3">
              <span className="text-[10px] font-black uppercase tracking-[0.14em] text-slate-400 sm:text-xs">
                2ND ~ 5TH GEN · SHOWCASE
              </span>
              <span className="text-[10px] font-semibold text-slate-500 sm:text-xs">
                🔍 탭하여 능력치 확인
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-4 lg:grid-cols-4">
              {showcaseIdols.map((idol) => (
                <PhotoCard
                  key={idol.id}
                  idol={idol}
                  liveMaster={liveMaster}
                  onInspect={onInspect}
                  onClick={onInspect}
                  compact
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: MODE SELECTION (Compact 2-col grids on mobile!) */}
      {step === 2 && (
        <div className="mx-auto max-w-4xl">
          <div className="mb-3 flex items-center justify-between gap-2 sm:mb-6">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-slate-700 bg-[#151c30] px-3 py-1.5 text-xs font-extrabold text-slate-300 hover:border-cyan-400 hover:text-white sm:px-3.5 sm:py-2"
            >
              <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>타이틀로</span>
            </button>
            <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-400 sm:gap-2 sm:text-xs">
              <span className="whitespace-nowrap rounded-full bg-cyan-400 px-2 py-0.5 text-slate-950 sm:px-2.5">
                STEP 2 / 3
              </span>
              <span className="truncate text-white">모드 & 드래프트 방식</span>
            </div>
          </div>

          <div className="space-y-4 rounded-3xl border border-slate-700/80 bg-[#121727]/95 p-4 shadow-2xl sm:space-y-6 sm:p-8">
            {/* Play Environment — 2 columns even on mobile! */}
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-cyan-300 sm:text-sm">
                1. 대전 환경 선택
              </h2>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:mt-3 sm:gap-3">
                <button
                  type="button"
                  onClick={() => setPlayType('local')}
                  className={`flex flex-col items-start gap-2 rounded-2xl border-2 p-3 text-left transition sm:flex-row sm:gap-3.5 sm:p-4 ${
                    playType === 'local'
                      ? 'border-cyan-400 bg-cyan-500/12 shadow-[0_0_24px_rgba(34,211,238,0.2)]'
                      : 'border-slate-700/90 bg-[#181f33] hover:border-slate-500'
                  }`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300 sm:h-11 sm:w-11">
                    <Bot className="h-4 w-4 sm:h-6 sm:w-6" />
                  </div>
                  <div>
                    <div className="text-xs font-black text-white sm:text-base">로컬 / AI 대전</div>
                    <p className="mt-0.5 text-[10px] font-medium leading-snug text-slate-300 sm:mt-1 sm:text-xs">
                      혼자서 즉시 2~8개 구단 AI와 드래프트 & 경매 대결
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPlayType('online')}
                  className={`flex flex-col items-start gap-2 rounded-2xl border-2 p-3 text-left transition sm:flex-row sm:gap-3.5 sm:p-4 ${
                    playType === 'online'
                      ? 'border-pink-400 bg-pink-500/12 shadow-[0_0_24px_rgba(244,114,182,0.2)]'
                      : 'border-slate-700/90 bg-[#181f33] hover:border-slate-500'
                  }`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-pink-500/20 text-pink-300 sm:h-11 sm:w-11">
                    <Globe className="h-4 w-4 sm:h-6 sm:w-6" />
                  </div>
                  <div>
                    <div className="text-xs font-black text-white sm:text-base">온라인 멀티</div>
                    <p className="mt-0.5 text-[10px] font-medium leading-snug text-slate-300 sm:mt-1 sm:text-xs">
                      방 코드로 친구들과 실시간 드래프트·채팅·투표
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* 4 Draft Modes — 2x2 Grid even on mobile! */}
            <div>
              <h2 className="text-xs font-black uppercase tracking-wider text-cyan-300 sm:text-sm">
                2. 드래프트 방식 선택 (A~D)
              </h2>
              <div className="mt-2 grid grid-cols-2 gap-2 sm:mt-3 sm:gap-3">
                {[
                  { id: 'snake', icon: RefreshCw, badge: 'A' },
                  { id: 'reverse3', icon: Shuffle, badge: 'B' },
                  { id: 'auction', icon: Gavel, badge: 'C' },
                  { id: 'random', icon: Dices, badge: 'D' }
                ].map(({ id, icon: Icon, badge }) => {
                  const info = DRAFT_MODES[id];
                  const active = draftMode === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setDraftMode(id)}
                      className={`flex flex-col justify-between rounded-2xl border-2 p-3 text-left transition sm:p-4 ${
                        active
                          ? 'border-cyan-400 bg-[#1b2744] shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                          : 'border-slate-700/90 bg-[#181f33] hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-1">
                        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
                          <span
                            className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md text-[10px] font-black sm:h-6 sm:w-6 sm:text-xs ${
                              active ? 'bg-cyan-400 text-slate-950' : 'bg-slate-700 text-slate-200'
                            }`}
                          >
                            {badge}
                          </span>
                          <span className="truncate text-xs font-black text-white sm:text-base">
                            {info.short || info.name}
                          </span>
                        </div>
                        <Icon
                          className={`hidden h-5 w-5 shrink-0 sm:block ${active ? 'text-cyan-300' : 'text-slate-400'}`}
                        />
                      </div>
                      <p className="mt-1.5 line-clamp-2 break-keep text-[10px] font-medium leading-snug text-slate-300 sm:mt-2 sm:line-clamp-none sm:text-xs sm:leading-relaxed">
                        {info.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Point Auction Sub-Option */}
              {draftMode === 'auction' && (
                <div className="mt-3 rounded-2xl border border-amber-400/45 bg-amber-500/10 p-3 sm:mt-4 sm:p-4">
                  <div className="text-[11px] font-black text-amber-300 sm:text-xs">
                    📢 포인트 경매 출품 방식 (팀당 1,000P)
                  </div>
                  <div className="mt-2 grid grid-cols-2 gap-2 sm:mt-2.5 sm:gap-2.5">
                    <button
                      type="button"
                      disabled={mysteryIdolAuction}
                      onClick={() => setAuctionSubMode('nomination')}
                      className={`rounded-xl border px-2.5 py-2 text-left transition disabled:cursor-not-allowed disabled:opacity-40 sm:px-3.5 sm:py-2.5 ${
                        auctionSubMode === 'nomination' && !mysteryIdolAuction
                          ? 'border-amber-300 bg-amber-400/20 text-white'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-[11px] font-black sm:text-xs">📢 직접 호명</div>
                      <div className="mt-0.5 break-keep text-[10px] leading-snug text-slate-300 sm:text-[11px]">
                        {mysteryIdolAuction
                          ? '미스터리 경매에서는 랜덤 고정'
                          : '순번 구단이 원하는 멤버를 직접 지목 (시작가 10P)'}
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuctionSubMode('random')}
                      className={`rounded-xl border px-2.5 py-2 text-left transition sm:px-3.5 sm:py-2.5 ${
                        auctionSubMode === 'random' || mysteryIdolAuction
                          ? 'border-amber-300 bg-amber-400/20 text-white'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-[11px] font-black sm:text-xs">🎲 랜덤 등장</div>
                      <div className="mt-0.5 break-keep text-[10px] leading-snug text-slate-300 sm:text-[11px]">
                        무작위 멤버가 매물로 등장해 실시간 경쟁
                      </div>
                    </button>
                  </div>

                  {/* Mystery Idol Blind Auction (Hidden Identity · 3 Fuzzy Real-Fact Clues!) */}
                  <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-fuchsia-400/50 bg-fuchsia-950/40 px-3 py-2 sm:mt-3 sm:px-3.5 sm:py-2.5">
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-fuchsia-200 sm:text-xs">
                        ❓ 아이돌 블라인드 경매 (미스터리 단서)
                      </div>
                      <div className="break-keep text-[10px] text-slate-300 sm:text-[11px]">
                        사진·이름·그룹 비공개! 실제 정보 기반 모호한 단서 3개만 보고 추리 입찰 (낙찰 시 정체 공개)
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setMysteryIdolAuction((prev) => {
                          const next = !prev;
                          if (next) setAuctionSubMode('random');
                          return next;
                        });
                      }}
                      className={`relative h-6 w-11 shrink-0 rounded-full p-0.5 transition ${
                        mysteryIdolAuction ? 'bg-fuchsia-400' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 rounded-full bg-slate-950 shadow transition-transform ${
                          mysteryIdolAuction ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>

                  {/* 1-4: Blind Sealed Auction Option */}
                  <div className="mt-2 flex items-center justify-between gap-2 rounded-xl border border-violet-400/45 bg-violet-950/40 px-3 py-2 sm:px-3.5 sm:py-2.5">
                    <div className="min-w-0">
                      <div className="text-[11px] font-black text-violet-200 sm:text-xs">
                        🕵️ 비밀 입찰 모드 (금액 비공개)
                      </div>
                      <div className="break-keep text-[10px] text-slate-300 sm:text-[11px]">
                        비공개 금액 제출 후 동시 오픈 · 최고가 낙찰
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBlindAuction((v) => !v)}
                      className={`relative h-6 w-11 shrink-0 rounded-full p-0.5 transition ${
                        blindAuction ? 'bg-violet-400' : 'bg-slate-700'
                      }`}
                    >
                      <span
                        className={`block h-5 w-5 rounded-full bg-slate-950 shadow transition-transform ${
                          blindAuction ? 'translate-x-5' : 'translate-x-0'
                        }`}
                      />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-6 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 sm:w-auto sm:px-7"
              >
                <span>다음: 세부 룰 & 구단 설정</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: DETAILED RULES & CLUB SETUP (Clean 2-tab mobile view so zero excessive scrolling!) */}
      {step === 3 && (
        <div className="mx-auto max-w-5xl">
          <div className="mb-3 flex items-center justify-between sm:mb-6">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-[#151c30] px-2.5 py-1.5 text-[11px] font-extrabold text-slate-300 hover:border-cyan-400 hover:text-white sm:gap-1.5 sm:px-3.5 sm:py-2 sm:text-xs"
            >
              <ArrowLeft className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
              <span>모드 선택</span>
            </button>
            <div className="flex items-center gap-1.5 text-[11px] font-black text-slate-400 sm:gap-2 sm:text-xs">
              <span className="rounded-full bg-cyan-400 px-2 py-0.5 text-slate-950 sm:px-2.5">STEP 3/3</span>
              <span className="text-white">룰 & 구단 설정</span>
            </div>
          </div>

          {/* Mobile-Only 2-Tab Switcher (keeps Step 3 compact & 1-screen friendly!) */}
          <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-2xl border border-slate-700/80 bg-[#0e1424] p-1 lg:hidden">
            <button
              type="button"
              onClick={() => setStep3MobileTab('rules')}
              className={`rounded-xl py-2 text-xs font-black transition ${
                step3MobileTab === 'rules'
                  ? 'bg-cyan-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              ⚙️ 1. 드래프트 룰
            </button>
            <button
              type="button"
              onClick={() => setStep3MobileTab('club')}
              className={`rounded-xl py-2 text-xs font-black transition ${
                step3MobileTab === 'club'
                  ? 'bg-pink-400 text-slate-950 shadow'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              🏢 2. 내 구단 ({clubAgency})
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-12 lg:gap-6">
            {/* Left: Draft Rules */}
            <div
              className={`space-y-3.5 rounded-3xl border border-slate-700/80 bg-[#121727]/95 p-4 sm:space-y-5 sm:p-6 lg:col-span-6 ${
                step3MobileTab === 'club' ? 'hidden lg:block' : 'block'
              }`}
            >
              <h2 className="text-xs font-black uppercase tracking-wider text-cyan-300 sm:text-sm">
                드래프트 세부 룰
              </h2>

              {/* Generation Filter */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                  <span>세대 필터 (복수 선택)</span>
                  <span className="text-cyan-300">후보 풀: {eligibleCount}명</span>
                </div>
                <div className="mt-1.5 grid grid-cols-4 gap-1.5 sm:mt-2 sm:gap-2">
                  {[2, 3, 4, 5].map((g) => {
                    const on = selectedGens.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleGen(g)}
                        className={`rounded-xl border-2 py-2 text-xs font-black transition sm:py-2.5 ${
                          on
                            ? 'border-cyan-400 bg-cyan-500/20 text-white'
                            : 'border-slate-700 bg-[#181f33] text-slate-400 hover:border-slate-500'
                        }`}
                      >
                        {g}세대
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Rounds & Club Count */}
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 sm:text-xs">
                    라운드 수 (인원)
                  </label>
                  <select
                    value={rounds}
                    onChange={(e) => setRounds(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-[#181f33] px-2.5 py-2 text-xs font-extrabold text-white outline-none focus:border-cyan-400 sm:mt-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
                  >
                    {[4, 5, 6, 7, 9].map((r) => (
                      <option key={r} value={r}>
                        {r}R ({r}인조){r === 5 ? ' · 기본' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {playType === 'local' ? (
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 sm:text-xs">참가 구단 수</label>
                    <select
                      value={teamCount}
                      onChange={(e) => setTeamCount(Number(e.target.value))}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-[#181f33] px-2.5 py-2 text-xs font-extrabold text-white outline-none focus:border-cyan-400 sm:mt-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
                    >
                      {[2, 3, 4, 5, 6, 8].map((n) => (
                        <option key={n} value={n}>
                          {n}구단 (AI {n - 1})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="text-[11px] font-bold text-slate-300 sm:text-xs">온라인 방 인원</label>
                    <div className="mt-1 rounded-xl border border-slate-700 bg-[#181f33] px-2.5 py-2 text-xs font-extrabold text-pink-300 sm:mt-1.5 sm:px-3 sm:py-2.5 sm:text-sm">
                      최대 8개 구단
                    </div>
                  </div>
                )}
              </div>

              {/* Pick Timer & Same-Group Cap */}
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div>
                  <label className="text-[11px] font-bold text-slate-300 sm:text-xs">픽 제한 타이머</label>
                  <select
                    value={pickTimer}
                    onChange={(e) => setPickTimer(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-[#181f33] px-2.5 py-2 text-xs font-extrabold text-white outline-none focus:border-cyan-400 sm:mt-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
                  >
                    <option value={15}>15초 (스피드)</option>
                    <option value={30}>30초 (표준)</option>
                    <option value={45}>45초</option>
                    <option value={60}>60초 (여유)</option>
                    <option value={0}>무제한</option>
                  </select>
                </div>

                <div>
                  <label className="text-[11px] font-bold text-slate-300 sm:text-xs">동일 그룹 제한</label>
                  <select
                    value={maxSameGroup}
                    onChange={(e) => setMaxSameGroup(Number(e.target.value))}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-[#181f33] px-2.5 py-2 text-xs font-extrabold text-white outline-none focus:border-cyan-400 sm:mt-1.5 sm:px-3 sm:py-2.5 sm:text-sm"
                  >
                    <option value={0}>제한 없음</option>
                    <option value={1}>최대 1명</option>
                    <option value={2}>최대 2명 (추천)</option>
                    <option value={3}>최대 3명</option>
                  </select>
                </div>
              </div>

              {/* 1) Independent AI Difficulty (Applies to ALL 4 Draft Modes!) */}
              <div className="rounded-2xl border border-slate-700/90 bg-[#181f33] p-3 sm:p-3.5">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-xs font-black text-cyan-200">
                    🤖 AI 난이도 (전 모드 공통)
                  </span>
                  <span
                    className={`shrink-0 whitespace-nowrap rounded-full border px-2 py-0.5 text-[10px] font-black ${getAiDifficultyConfig(aiDifficulty).badgeClass}`}
                  >
                    {getAiDifficultyConfig(aiDifficulty).badge}
                  </span>
                </div>

                <div className="mt-2 grid grid-cols-3 gap-1.5 sm:mt-2.5 sm:gap-2">
                  {Object.values(AI_DIFFICULTIES).map((tier) => {
                    const active = aiDifficulty === tier.id;
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => setAiDifficulty(tier.id)}
                        className={`whitespace-nowrap rounded-xl border-2 px-1.5 py-2 text-center text-[11px] font-black transition sm:px-2 sm:py-2.5 sm:text-xs ${
                          active
                            ? tier.cardActive
                            : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        {tier.badge}
                      </button>
                    );
                  })}
                </div>

                <p className="mt-1.5 break-keep text-[10.5px] font-medium leading-snug text-slate-300 sm:mt-2 sm:text-[11px] sm:leading-relaxed">
                  {getAiDifficultyConfig(aiDifficulty).desc}
                </p>
              </div>

              {/* 2) Independent 3-Tier Agency Budget Setting (Auction Mode C Only!) */}
              {draftMode === 'auction' && (
                <div className="space-y-2.5 rounded-2xl border border-amber-500/45 bg-[#191e32] p-3 sm:space-y-3 sm:p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-1.5">
                    <span className="text-xs font-black text-amber-200">
                      🏢 경매 소속사 자본 (난이도 별개)
                    </span>
                    <span className="whitespace-nowrap rounded-full bg-slate-900 px-2 py-0.5 text-[10px] font-black text-amber-300">
                      나 {getAgencyTierConfig(userAgencyTier).budget.toLocaleString()}P · AI{' '}
                      {aiAgencyTier === 'mixed'
                        ? '혼합'
                        : `${getAgencyTierConfig(aiAgencyTier).budget.toLocaleString()}P`}
                    </span>
                  </div>

                  {/* My Agency Budget Tier */}
                  <div>
                    <div className="mb-1 text-[10.5px] font-bold text-slate-300 sm:text-[11px]">
                      내 소속사 규모
                    </div>
                    <div className="grid grid-cols-3 gap-1.5">
                      {Object.values(AGENCY_BUDGET_TIERS).map((tier) => {
                        const active = userAgencyTier === tier.id;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => setUserAgencyTier(tier.id)}
                            className={`flex flex-col items-center rounded-xl border-2 px-1 py-1.5 text-center transition sm:px-1.5 sm:py-2 ${
                              active
                                ? tier.cardActive
                                : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            <span className="whitespace-nowrap text-[11px] font-black sm:hidden">
                              {tier.shortBadge}
                            </span>
                            <span className="hidden whitespace-nowrap text-[11px] font-black sm:inline">
                              {tier.badge}
                            </span>
                            <span className="mt-0.5 font-mono text-[10px] font-extrabold opacity-85">
                              {tier.budget.toLocaleString()}P
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Rival AI Agency Budget Tier (2x2 on mobile -> 4 cols on sm+ for generous tap targets!) */}
                  <div>
                    <div className="mb-1 text-[10.5px] font-bold text-slate-300 sm:text-[11px]">
                      상대 AI 소속사 규모
                    </div>
                    <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                      {Object.values(AGENCY_BUDGET_TIERS).map((tier) => {
                        const active = aiAgencyTier === tier.id;
                        return (
                          <button
                            key={tier.id}
                            type="button"
                            onClick={() => setAiAgencyTier(tier.id)}
                            className={`flex items-center justify-between rounded-xl border-2 px-2.5 py-2 text-center transition sm:flex-col sm:justify-center sm:px-1 ${
                              active
                                ? tier.cardActive
                                : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                            }`}
                          >
                            <span className="whitespace-nowrap text-[11px] font-black">
                              {tier.shortBadge}
                            </span>
                            <span className="font-mono text-[10px] font-extrabold opacity-85 sm:mt-0.5">
                              {tier.budget.toLocaleString()}P
                            </span>
                          </button>
                        );
                      })}
                      <button
                        type="button"
                        onClick={() => setAiAgencyTier('mixed')}
                        className={`flex items-center justify-between rounded-xl border-2 px-2.5 py-2 text-center transition sm:flex-col sm:justify-center sm:px-1 ${
                          aiAgencyTier === 'mixed'
                            ? 'border-fuchsia-400 bg-fuchsia-500/20 text-white shadow-[0_0_14px_rgba(232,121,249,0.25)]'
                            : 'border-slate-700/80 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                        }`}
                      >
                        <span className="whitespace-nowrap text-[11px] font-black">🎲 혼합</span>
                        <span className="text-[10px] font-extrabold opacity-85 sm:mt-0.5">
                          소속사별
                        </span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              {/* 1R Order Roulette Toggle (fixed w-11 shrink-0 switch!) */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-[#181f33] px-3.5 py-2.5 sm:px-4 sm:py-3">
                <div className="min-w-0">
                  <div className="text-xs font-black text-white sm:text-sm">🎲 1라운드 순번 추첨 룰렛</div>
                  <div className="break-keep text-[10.5px] font-medium text-slate-400 sm:text-xs">
                    시작 시 룰렛으로 1R 지명·호명 순번을 공정 추첨합니다.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRouletteEnabled((v) => !v)}
                  className={`relative h-6 w-11 shrink-0 rounded-full p-0.5 transition ${
                    rouletteEnabled ? 'bg-cyan-400' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-slate-950 shadow transition-transform ${
                      rouletteEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* 2-2: Toggleable Secret Mission Cards ON/OFF (fixed w-11 shrink-0 switch!) */}
              <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-500/35 bg-[#181f33] px-3.5 py-2.5 sm:px-4 sm:py-3">
                <div className="min-w-0">
                  <div className="text-xs font-black text-amber-200 sm:text-sm">🎯 구단별 비밀 미션 카드</div>
                  <div className="break-keep text-[10.5px] font-medium text-slate-400 sm:text-xs">
                    히든 목표 달성 시 음방 보너스(+300~380점)를 지급합니다.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setMissionsEnabled((v) => !v)}
                  className={`relative h-6 w-11 shrink-0 rounded-full p-0.5 transition ${
                    missionsEnabled ? 'bg-amber-400' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-slate-950 shadow transition-transform ${
                      missionsEnabled ? 'translate-x-5' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>

              {/* Mobile Quick Next Button to Club Tab or Launch directly */}
              <div className="flex gap-2 pt-1 lg:hidden">
                <button
                  type="button"
                  onClick={() => setStep3MobileTab('club')}
                  className="flex-1 rounded-xl border border-pink-400/60 bg-pink-500/15 py-2.5 text-xs font-black text-pink-200"
                >
                  🏢 내 구단 변경 ({clubAgency})
                </button>
                <button
                  type="button"
                  disabled={
                    creatingRoom ||
                    eligibleCount < (playType === 'local' ? teamCount : 2) * rounds
                  }
                  onClick={handleLaunchGame}
                  className="flex-1 rounded-xl bg-gradient-to-r from-cyan-400 to-pink-400 py-2.5 text-xs font-black text-slate-950 shadow disabled:opacity-40"
                >
                  🚀 바로 입장하기
                </button>
              </div>
            </div>

            {/* Right: Club Name & 25 Agency SVG Emblems */}
            <div
              className={`flex flex-col justify-between space-y-4 rounded-3xl border border-slate-700/80 bg-[#121727]/95 p-4 sm:space-y-5 sm:p-6 lg:col-span-6 ${
                step3MobileTab === 'rules' ? 'hidden lg:flex' : 'flex'
              }`}
            >
              <div className="space-y-4">
                <h2 className="text-sm font-black uppercase tracking-wider text-pink-300">
                  내 구단 & 공식 소속사 엠블럼 선택
                </h2>

                <div className="flex items-center gap-3 rounded-2xl border border-slate-700 bg-[#181f33] p-3">
                  <AgencyLogo agency={clubAgency} size={48} />
                  <div className="flex-1">
                    <label className="text-[11px] font-bold text-slate-400">구단명 입력</label>
                    <input
                      type="text"
                      maxLength={18}
                      value={clubName}
                      onChange={(e) => setClubName(e.target.value)}
                      placeholder="예: KOR 올스타즈"
                      className="mt-0.5 w-full bg-transparent text-base font-black text-white placeholder-slate-500 outline-none"
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-2 text-xs font-bold text-slate-400">
                    소속사 엠블럼 ({AGENCIES.length}개 공식 SVG)
                  </div>
                  <div className="grid max-h-56 grid-cols-4 gap-2 overflow-y-auto pr-1 sm:grid-cols-5">
                    {AGENCIES.map((ag) => {
                      const active = clubAgency === ag.id;
                      return (
                        <button
                          key={ag.id}
                          type="button"
                          onClick={() => setClubAgency(ag.id)}
                          className={`flex flex-col items-center gap-1 rounded-xl border p-2 transition ${
                            active
                              ? 'border-cyan-400 bg-cyan-500/20 shadow-[0_0_14px_rgba(34,211,238,0.3)]'
                              : 'border-slate-700/80 bg-[#181f33] hover:border-slate-500'
                          }`}
                        >
                          <AgencyLogo agency={ag.id} size={30} />
                          <span className="max-w-full truncate text-[10px] font-extrabold text-slate-200">
                            {ag.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {eligibleCount < (playType === 'local' ? teamCount : 2) * rounds && (
                <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
                  선택한 세대 후보({eligibleCount}명)가 총 필요 인원(
                  {(playType === 'local' ? teamCount : 2) * rounds}명)보다 적습니다. 세대를 추가하거나 라운드를 줄여 주세요.
                </div>
              )}

              {onlineError && (
                <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
                  {onlineError}
                </div>
              )}

              <button
                type="button"
                disabled={
                  creatingRoom ||
                  eligibleCount < (playType === 'local' ? teamCount : 2) * rounds
                }
                onClick={handleLaunchGame}
                className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-pink-400 py-4 text-base font-black text-slate-950 shadow-[0_0_28px_rgba(34,211,238,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Gamepad2 className="h-5 w-5" />
                <span>
                  {playType === 'local'
                    ? '🚀 KOR 2026 드래프트 입장하기'
                    : creatingRoom
                      ? '온라인 방 생성 중...'
                      : '🌐 온라인 멀티 방 생성하기'}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* JOIN ONLINE ROOM MODAL */}
      {showJoinModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setShowJoinModal(false)}
        >
          <form
            onSubmit={handleJoinSubmit}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md space-y-4 rounded-3xl border border-cyan-500/40 bg-[#121727] p-6 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-black text-white">👥 방 코드로 바로 참가</h3>
              <button
                type="button"
                onClick={() => setShowJoinModal(false)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300">6자리 방 코드</label>
              <input
                type="text"
                maxLength={8}
                required
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="예: K7X2Q9"
                className="mt-1 w-full rounded-xl border border-slate-600 bg-slate-900 px-4 py-3 font-mono text-lg font-black tracking-[0.2em] text-cyan-300 uppercase outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300">내 구단명</label>
              <input
                type="text"
                maxLength={18}
                required
                value={joinClubName}
                onChange={(e) => setJoinClubName(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-600 bg-slate-900 px-3.5 py-2.5 text-sm font-bold text-white outline-none focus:border-cyan-400"
              />
            </div>

            <div>
              <label className="text-xs font-bold text-slate-300">소속사 엠블럼</label>
              <div className="mt-1.5 grid max-h-36 grid-cols-5 gap-1.5 overflow-y-auto pr-1">
                {AGENCIES.map((ag) => (
                  <button
                    key={ag.id}
                    type="button"
                    onClick={() => setJoinAgency(ag.id)}
                    className={`flex flex-col items-center rounded-lg border p-1.5 ${
                      joinAgency === ag.id
                        ? 'border-cyan-400 bg-cyan-500/20'
                        : 'border-slate-700 bg-slate-900'
                    }`}
                  >
                    <AgencyLogo agency={ag.id} size={24} />
                    <span className="mt-0.5 max-w-full truncate text-[9px] font-bold text-slate-300">
                      {ag.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {onlineError && (
              <div className="rounded-xl border border-rose-500/50 bg-rose-500/15 px-3 py-2 text-xs font-bold text-rose-200">
                {onlineError}
              </div>
            )}

            <button
              type="submit"
              disabled={joining || !joinCode.trim()}
              className="w-full rounded-xl bg-gradient-to-r from-cyan-400 to-pink-400 py-3 text-sm font-black text-slate-950 transition hover:brightness-110 disabled:opacity-50"
            >
              {joining ? '참가 확인 중...' : '방 입장하기'}
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
