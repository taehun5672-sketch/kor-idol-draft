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
  Play
} from 'lucide-react';
import { IDOLS, IDOL_MAP, SHOWCASE_IDS } from '../data/idols';
import { AGENCIES, AgencyLogo } from '../data/agencyLogos';
import { DRAFT_MODES } from '../utils/draftLogic';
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
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [showRulebook, setShowRulebook] = useState(false);

  // Step 2: Environment + Draft Mode
  const [playType, setPlayType] = useState('local'); // 'local' | 'online'
  const [draftMode, setDraftMode] = useState('snake'); // 'snake' | 'reverse3' | 'auction' | 'random'
  const [auctionSubMode, setAuctionSubMode] = useState('nomination'); // 'random' | 'nomination'
  const [blindAuction, setBlindAuction] = useState(false); // 1-4: Blind Sealed Auction toggle

  // Step 3: Rules & Club Setup
  const [selectedGens, setSelectedGens] = useState([2, 3, 4, 5]);
  const [rounds, setRounds] = useState(5);
  const [teamCount, setTeamCount] = useState(4);
  const [pickTimer, setPickTimer] = useState(30); // seconds, 0 = unlimited
  const [maxSameGroup, setMaxSameGroup] = useState(2); // 0 = unlimited
  const [rouletteEnabled, setRouletteEnabled] = useState(true);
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
    const settings = {
      playType,
      draftMode,
      auctionSubMode,
      blindAuction: draftMode === 'auction' ? blindAuction : false,
      selectedGens,
      rounds,
      pickTimer,
      maxSameGroup,
      rouletteEnabled,
      initialBudget: 1000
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
          isAi: false,
          ownerUid: currentUid || 'local_user',
          roster: [],
          budget: 1000
        }
      ];

      for (let i = 1; i < teamCount; i += 1) {
        const preset = aiPool[i - 1] || {
          name: `AI 구단 ${i}`,
          agency: fallbackAgencies[(i - 1) % fallbackAgencies.length]?.id || 'SM'
        };
        teams.push({
          id: `team_ai_${i}`,
          name: preset.name,
          agency: preset.agency,
          isAi: true,
          ownerUid: `ai_${i}`,
          roster: [],
          budget: 1000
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
              <div className="text-[11px] font-bold text-slate-400">순번 룰렛</div>
              <div className="mt-0.5 text-sm font-black text-amber-300">
                {onlineRoom.settings?.rouletteEnabled ? 'ON (추첨 진행)' : 'OFF (입장순)'}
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
    <div className="mx-auto max-w-6xl px-4 py-6 sm:py-10">
      {/* STEP 1: CLEAN TITLE MAIN */}
      {step === 1 && (
        <div className="flex flex-col items-center">
          {/* Official KOR 2026 Title Block */}
          <div className="text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-cyan-400/45 bg-cyan-500/10 px-4 py-1.5 text-xs font-black tracking-[0.18em] text-cyan-300 shadow-[0_0_24px_rgba(34,211,238,0.18)]">
              <Sparkles className="h-3.5 w-3.5" />
              <span>KOR 2026 · OFFICIAL DRAFT GAME</span>
            </div>

            <h1 className="mt-4 bg-gradient-to-b from-white via-cyan-100 to-cyan-400 bg-clip-text font-display text-5xl tracking-wide text-transparent drop-shadow-[0_6px_24px_rgba(34,211,238,0.3)] sm:text-7xl">
              IDOL DRAFT ARENA
            </h1>

            <p className="mx-auto mt-3 max-w-2xl break-keep text-sm font-semibold text-slate-300 sm:text-base">
              2~5세대 K-POP 걸그룹 <strong className="text-cyan-300">{IDOLS.length}명</strong>과{' '}
              <strong className="text-pink-300">{AGENCIES.length}개 공식 소속사</strong>로 완성하는
              나만의 최강 드림 걸그룹 로스터
            </p>
          </div>

          {/* Primary & Secondary Action Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="group flex items-center gap-3 rounded-2xl bg-gradient-to-r from-cyan-400 via-sky-400 to-pink-400 px-9 py-4 text-lg font-black text-slate-950 shadow-[0_0_32px_rgba(34,211,238,0.45)] transition hover:scale-[1.03] hover:brightness-110 active:scale-[0.99]"
            >
              <Gamepad2 className="h-6 w-6" />
              <span>🎮 게임 시작</span>
              <ArrowRight className="h-5 w-5 transition-transform group-hover:translate-x-1" />
            </button>

            <button
              type="button"
              onClick={() => setShowJoinModal(true)}
              className="flex items-center gap-2.5 rounded-2xl border-2 border-slate-600/90 bg-[#151d33] px-7 py-4 text-base font-black text-white shadow-lg transition hover:border-cyan-400 hover:bg-[#1c2745]"
            >
              <Users className="h-5 w-5 text-cyan-300" />
              <span>👥 방 코드로 바로 참가</span>
            </button>
          </div>

          {/* Compact Encyclopedia & Rulebook Triggers */}
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4">
            {onOpenDex && (
              <button
                type="button"
                onClick={onOpenDex}
                className="inline-flex items-center gap-1.5 text-xs font-extrabold text-pink-300 transition hover:text-pink-200"
              >
                <BookMarked className="h-3.5 w-3.5" />
                <span>📖 수록 걸그룹 도감 보기 ({IDOLS.length}명)</span>
              </button>
            )}
            <span className="text-slate-700">·</span>
            <button
              type="button"
              onClick={() => setShowRulebook(true)}
              className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-400 transition hover:text-cyan-300"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>KOR 2026 공식 드래프트 룰북 보기</span>
            </button>
          </div>

          {/* 4 Representative PhotoCards Showcase */}
          <div className="mt-10 w-full">
            <div className="mb-3 flex items-center justify-between px-1">
              <span className="text-xs font-black uppercase tracking-[0.16em] text-slate-400">
                2ND ~ 5TH GEN · FEATURED SHOWCASE
              </span>
              <span className="text-xs font-semibold text-slate-500">
                🔍 돋보기를 눌러 능력치 확인
              </span>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {showcaseIdols.map((idol) => (
                <PhotoCard
                  key={idol.id}
                  idol={idol}
                  liveMaster={liveMaster}
                  onInspect={onInspect}
                  onClick={onInspect}
                />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* STEP 2: MODE SELECTION */}
      {step === 2 && (
        <div className="mx-auto max-w-4xl">
          <div className="mb-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#151c30] px-3.5 py-2 text-xs font-extrabold text-slate-300 hover:border-cyan-400 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>타이틀로</span>
            </button>
            <div className="flex items-center gap-2 text-xs font-black text-slate-400">
              <span className="rounded-full bg-cyan-400 px-2.5 py-0.5 text-slate-950">STEP 2 / 3</span>
              <span className="text-white">모드 & 드래프트 방식 선택</span>
            </div>
          </div>

          <div className="space-y-6 rounded-3xl border border-slate-700/80 bg-[#121727]/95 p-6 shadow-2xl sm:p-8">
            {/* Play Environment */}
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-cyan-300">
                1. 대전 환경 선택
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
                <button
                  type="button"
                  onClick={() => setPlayType('local')}
                  className={`flex items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition ${
                    playType === 'local'
                      ? 'border-cyan-400 bg-cyan-500/12 shadow-[0_0_24px_rgba(34,211,238,0.2)]'
                      : 'border-slate-700/90 bg-[#181f33] hover:border-slate-500'
                  }`}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/20 text-cyan-300">
                    <Bot className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-base font-black text-white">로컬 / AI 대전</div>
                    <p className="mt-1 text-xs font-medium text-slate-300">
                      혼자서 즉시 2~8개 구단 드래프트 & 경매를 플레이합니다. 지능형 AI 구단과 경쟁하세요.
                    </p>
                  </div>
                </button>

                <button
                  type="button"
                  onClick={() => setPlayType('online')}
                  className={`flex items-start gap-3.5 rounded-2xl border-2 p-4 text-left transition ${
                    playType === 'online'
                      ? 'border-pink-400 bg-pink-500/12 shadow-[0_0_24px_rgba(244,114,182,0.2)]'
                      : 'border-slate-700/90 bg-[#181f33] hover:border-slate-500'
                  }`}
                >
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pink-500/20 text-pink-300">
                    <Globe className="h-6 w-6" />
                  </div>
                  <div>
                    <div className="text-base font-black text-white">온라인 실시간 멀티</div>
                    <p className="mt-1 text-xs font-medium text-slate-300">
                      6자리 방 코드로 친구들을 초대해 실시간 턴·경매·채팅·우승 투표를 함께 즐깁니다.
                    </p>
                  </div>
                </button>
              </div>
            </div>

            {/* 4 Draft Modes */}
            <div>
              <h2 className="text-sm font-black uppercase tracking-wider text-cyan-300">
                2. 드래프트 방식 선택 (A~D)
              </h2>
              <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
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
                      className={`flex flex-col justify-between rounded-2xl border-2 p-4 text-left transition ${
                        active
                          ? 'border-cyan-400 bg-[#1b2744] shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                          : 'border-slate-700/90 bg-[#181f33] hover:border-slate-500'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className={`flex h-6 w-6 items-center justify-center rounded-md text-xs font-black ${
                              active ? 'bg-cyan-400 text-slate-950' : 'bg-slate-700 text-slate-200'
                            }`}
                          >
                            {badge}
                          </span>
                          <span className="text-base font-black text-white">{info.name}</span>
                        </div>
                        <Icon className={`h-5 w-5 ${active ? 'text-cyan-300' : 'text-slate-400'}`} />
                      </div>
                      <p className="mt-2 text-xs font-medium leading-relaxed text-slate-300">
                        {info.desc}
                      </p>
                    </button>
                  );
                })}
              </div>

              {/* Point Auction Sub-Option */}
              {draftMode === 'auction' && (
                <div className="mt-4 rounded-2xl border border-amber-400/45 bg-amber-500/10 p-4">
                  <div className="text-xs font-black text-amber-300">
                    📢 포인트 경매 출품 방식 선택 (구단별 1,000P 지급)
                  </div>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                    <button
                      type="button"
                      onClick={() => setAuctionSubMode('nomination')}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                        auctionSubMode === 'nomination'
                          ? 'border-amber-300 bg-amber-400/20 text-white'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-xs font-black">📢 구단 순번별 직접 호명 (노미네이션)</div>
                      <div className="mt-0.5 text-[11px] text-slate-300">
                        순번 구단이 원하는 멤버를 직접 지목해 시작가 10P로 경매 개시
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAuctionSubMode('random')}
                      className={`rounded-xl border px-3.5 py-2.5 text-left transition ${
                        auctionSubMode === 'random'
                          ? 'border-amber-300 bg-amber-400/20 text-white'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="text-xs font-black">🎲 랜덤 매물 등장</div>
                      <div className="mt-0.5 text-[11px] text-slate-300">
                        전체 후보 풀에서 무작위 멤버가 매물로 등장해 실시간 입찰 경쟁
                      </div>
                    </button>
                  </div>

                  {/* 1-4: Blind Sealed Auction Option */}
                  <div className="mt-3 flex items-center justify-between rounded-xl border border-violet-400/45 bg-violet-950/40 px-3.5 py-2.5">
                    <div>
                      <div className="text-xs font-black text-violet-200">
                        🕵️ 비밀 입찰 모드 (블라인드 옥션)
                      </div>
                      <div className="text-[11px] text-slate-300">
                        모든 구단이 비공개로 입찰가를 제출한 뒤 동시에 오픈하여 최고가가 낙찰!
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setBlindAuction((v) => !v)}
                      className={`relative h-6 w-11 shrink-0 rounded-full px-0.5 transition ${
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

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setStep(3)}
                className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 px-7 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110"
              >
                <span>다음: 세부 룰 & 구단 설정</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* STEP 3: DETAILED RULES & CLUB SETUP */}
      {step === 3 && (
        <div className="mx-auto max-w-5xl">
          <div className="mb-6 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-[#151c30] px-3.5 py-2 text-xs font-extrabold text-slate-300 hover:border-cyan-400 hover:text-white"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>모드 선택으로</span>
            </button>
            <div className="flex items-center gap-2 text-xs font-black text-slate-400">
              <span className="rounded-full bg-cyan-400 px-2.5 py-0.5 text-slate-950">STEP 3 / 3</span>
              <span className="text-white">세부 룰 & 내 구단 설정</span>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            {/* Left: Draft Rules */}
            <div className="space-y-5 rounded-3xl border border-slate-700/80 bg-[#121727]/95 p-6 lg:col-span-6">
              <h2 className="text-sm font-black uppercase tracking-wider text-cyan-300">
                드래프트 세부 룰
              </h2>

              {/* Generation Filter */}
              <div>
                <div className="flex items-center justify-between text-xs font-bold text-slate-300">
                  <span>세대 필터 (복수 선택)</span>
                  <span className="text-cyan-300">후보 풀: {eligibleCount}명</span>
                </div>
                <div className="mt-2 grid grid-cols-4 gap-2">
                  {[2, 3, 4, 5].map((g) => {
                    const on = selectedGens.includes(g);
                    return (
                      <button
                        key={g}
                        type="button"
                        onClick={() => toggleGen(g)}
                        className={`rounded-xl border-2 py-2.5 text-xs font-black transition ${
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
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300">
                    라운드 수 (로스터 인원)
                  </label>
                  <select
                    value={rounds}
                    onChange={(e) => setRounds(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#181f33] px-3 py-2.5 text-sm font-extrabold text-white outline-none focus:border-cyan-400"
                  >
                    {[4, 5, 6, 7, 9].map((r) => (
                      <option key={r} value={r}>
                        {r}라운드 ({r}인조 결성){r === 5 ? ' · 기본' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                {playType === 'local' ? (
                  <div>
                    <label className="text-xs font-bold text-slate-300">참가 구단 수</label>
                    <select
                      value={teamCount}
                      onChange={(e) => setTeamCount(Number(e.target.value))}
                      className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#181f33] px-3 py-2.5 text-sm font-extrabold text-white outline-none focus:border-cyan-400"
                    >
                      {[2, 3, 4, 5, 6, 8].map((n) => (
                        <option key={n} value={n}>
                          {n}개 구단 (나 + AI {n - 1})
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="text-xs font-bold text-slate-300">온라인 방 인원</label>
                    <div className="mt-1.5 rounded-xl border border-slate-700 bg-[#181f33] px-3 py-2.5 text-sm font-extrabold text-pink-300">
                      최대 8개 구단 참가 가능
                    </div>
                  </div>
                )}
              </div>

              {/* Pick Timer & Same-Group Cap */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-bold text-slate-300">픽 제한 타이머</label>
                  <select
                    value={pickTimer}
                    onChange={(e) => setPickTimer(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#181f33] px-3 py-2.5 text-sm font-extrabold text-white outline-none focus:border-cyan-400"
                  >
                    <option value={15}>15초 (스피드)</option>
                    <option value={30}>30초 (표준)</option>
                    <option value={45}>45초</option>
                    <option value={60}>60초 (여유)</option>
                    <option value={0}>무제한</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-300">동일 그룹 중복 제한</label>
                  <select
                    value={maxSameGroup}
                    onChange={(e) => setMaxSameGroup(Number(e.target.value))}
                    className="mt-1.5 w-full rounded-xl border border-slate-700 bg-[#181f33] px-3 py-2.5 text-sm font-extrabold text-white outline-none focus:border-cyan-400"
                  >
                    <option value={0}>제한 없음</option>
                    <option value={1}>그룹당 최대 1명</option>
                    <option value={2}>그룹당 최대 2명 (추천)</option>
                    <option value={3}>그룹당 최대 3명</option>
                  </select>
                </div>
              </div>

              {/* 1R Order Roulette Toggle */}
              <div className="flex items-center justify-between rounded-2xl border border-slate-700 bg-[#181f33] px-4 py-3">
                <div>
                  <div className="text-sm font-black text-white">🎲 1라운드 순번 추첨 룰렛</div>
                  <div className="text-xs font-medium text-slate-400">
                    시작 시 룰렛 연출로 1R 지명/호명 순번을 공정하게 추첨합니다.
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setRouletteEnabled((v) => !v)}
                  className={`relative h-7 w-13 rounded-full px-1 transition ${
                    rouletteEnabled ? 'bg-cyan-400' : 'bg-slate-700'
                  }`}
                >
                  <span
                    className={`block h-5 w-5 rounded-full bg-slate-950 shadow transition-transform ${
                      rouletteEnabled ? 'translate-x-6' : 'translate-x-0'
                    }`}
                  />
                </button>
              </div>
            </div>

            {/* Right: Club Name & 25 Agency SVG Emblems */}
            <div className="flex flex-col justify-between space-y-5 rounded-3xl border border-slate-700/80 bg-[#121727]/95 p-6 lg:col-span-6">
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

      {/* OFFICIAL KOR RULEBOOK MODAL */}
      {showRulebook && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          onClick={() => setShowRulebook(false)}
        >
          <div
            className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-slate-600 bg-[#121727] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-700 pb-3">
              <h3 className="text-lg font-black text-white">📖 KOR 2026 공식 드래프트 룰북</h3>
              <button
                type="button"
                onClick={() => setShowRulebook(false)}
                className="rounded-lg bg-slate-800 p-1.5 text-slate-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 space-y-3 text-xs leading-relaxed text-slate-300">
              <div className="rounded-xl border border-slate-700/80 bg-[#181f33] p-3.5">
                <div className="font-black text-cyan-300">1. 4가지 공식 드래프트 방식</div>
                <ul className="mt-1.5 list-disc space-y-1 pl-4">
                  <li><strong>A. 스네이크</strong>: 1→N 정순, 다음 라운드 N→1 역순 반복</li>
                  <li><strong>B. 3R 리버스 스네이크</strong>: 1R 정순, 2R 역순, 3R 역순 이후 4R부터 스네이크</li>
                  <li><strong>C. 포인트 경매</strong>: 팀당 1,000P 예산으로 랜덤 매물 또는 순번별 직접 호명(시작가 10P) 실시간 입찰</li>
                  <li><strong>D. 매 라운드 랜덤</strong>: 매 라운드 지명 순번을 새롭게 추첨</li>
                </ul>
              </div>
              <div className="rounded-xl border border-slate-700/80 bg-[#181f33] p-3.5">
                <div className="font-black text-pink-300">2. 포지션 자동 배정 & 공식 시상식</div>
                <p className="mt-1">
                  드래프트 종료 후 각 구단 로스터의 5대 능력치(보컬·댄스·비주얼·퍼포먼스/랩·예능/매력)를 분석해{' '}
                  <strong>센터·메인보컬·메인댄서·메인래퍼·예능 에이스·리더</strong> 6대 포지션을 자동 배정하고,
                  KOR 6개 부문 공식 시상식과 구단 간 5각 레이더 차트 비교를 제공합니다.
                </p>
              </div>
              <div className="rounded-xl border border-slate-700/80 bg-[#181f33] p-3.5">
                <div className="font-black text-amber-300">3. 사후 1:1 트레이드 & 포스터 저장</div>
                <p className="mt-1">
                  드래프트 종료 후 구단 간 1:1 트레이드를 진행하면 포스터·팀 OVR·레이더 차트·시상식 결과가
                  즉시 재계산되며, 최종 KOR 로스터 포스터를 고화질 PNG 1장으로 저장할 수 있습니다.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
