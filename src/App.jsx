import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import {
  Eye,
  Camera,
  ShieldCheck,
  ArrowLeft,
  BookMarked,
  BookOpen,
  Tv,
  Trophy,
  Crown,
  Lock,
  LogOut
} from 'lucide-react';
import {
  createOnlineRoom,
  fetchOnlineRoom,
  isVerifiedAdminUser,
  publishLiveMaster,
  signInAsAdminWithGoogle,
  signOutAdminToGuest,
  subscribeAuthSession,
  subscribeLiveMaster,
  subscribeOnlineRoom,
  updateOnlineRoom
} from './firebase/config';
import { IDOLS } from './data/idols';
import { AGENCIES } from './data/agencyLogos';
import { assignSecretMissions } from './data/seasonContent';
import {
  buildDraftSchedule,
  getAgencyTierConfig,
  getAiDifficultyConfig,
  resolveAiAgencyTier,
  shuffleArray
} from './utils/draftLogic';
import LobbyFlow from './pages/LobbyFlow';
import InspectModal from './components/InspectModal';
import VolumeMixerButton from './components/VolumeMixerButton';

// 4-2: Lazy-loaded heavy routes & modals for fast initial ?play=1 load
const DraftArena = lazy(() => import('./pages/DraftArena'));
const ResultBoard = lazy(() => import('./pages/ResultBoard'));
const AdminPhotoModal = lazy(() => import('./components/AdminPhotoModal'));
const IdolDexModal = lazy(() => import('./components/IdolDexModal'));
const GuideModal = lazy(() => import('./components/GuideModal'));
const HallOfFameModal = lazy(() => import('./components/HallOfFameModal'));

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export default function App() {
  // Default URL (/) and ?play=1 are 100% Player-Only!
  // Admin controls ONLY unlock after Google Auth sign-in with the verified ADMIN_EMAIL (?admin=1 gate).
  const { isPlayParam, isAdminParam } = useMemo(() => {
    if (typeof window === 'undefined') return { isPlayParam: false, isAdminParam: false };
    const params = new URLSearchParams(window.location.search);
    const play = params.get('play') === '1';
    const admin = !play && params.get('admin') === '1';
    return { isPlayParam: play, isAdminParam: admin };
  }, []);

  const [authUser, setAuthUser] = useState(null);
  const [uid, setUid] = useState(null);
  const [authReady, setAuthReady] = useState(false);

  const isAdmin = !isPlayParam && isVerifiedAdminUser(authUser);
  const isPlayOnly = !isAdmin;

  // Admin Google Login Gate (ONLY opened when visiting ?admin=1 while not signed in as verified admin)
  const [showAdminGate, setShowAdminGate] = useState(() => isAdminParam);
  const [adminAuthLoading, setAdminAuthLoading] = useState(false);
  const [adminAuthError, setAdminAuthError] = useState('');

  // Live master photo & text-mode state (realtime synced via kor_live_master/main)
  const [liveMaster, setLiveMaster] = useState({
    photos: {},
    textModes: {},
    textThemes: {},
    songBottoms: {},
    photoPositions: {}
  });
  const [syncStatus, setSyncStatus] = useState('idle'); // 'idle' | 'saving' | 'synced' | 'error'

  // Admin UI states (never active when isPlayOnly === true)
  const [playerPreview, setPlayerPreview] = useState(false);
  const [showAdminModal, setShowAdminModal] = useState(false);

  // Read-only modals (available in BOTH Admin & Play-Only ?play=1 modes)
  const [showDexModal, setShowDexModal] = useState(false);
  const [showGuideModal, setShowGuideModal] = useState(false);
  const [showHofModal, setShowHofModal] = useState(false);
  const [guideInitialTab, setGuideInitialTab] = useState('tutorial');
  const [guideSeen, setGuideSeen] = useState(() => {
    try {
      return localStorage.getItem('kor_draft_guide_seen') === 'true';
    } catch {
      return true;
    }
  });
  const [inspectedIdol, setInspectedIdol] = useState(null);

  const openGuide = (tab = 'tutorial') => {
    setGuideInitialTab(tab);
    setShowGuideModal(true);
    setGuideSeen(true);
  };

  // Game Session State (Local OR Online)
  const [localGame, setLocalGame] = useState(null); // { phase: 'arena'|'result', settings, teams, picks, ... }
  const [onlineRoomCode, setOnlineRoomCode] = useState(null);
  const [onlineRoom, setOnlineRoom] = useState(null);
  const [onlineError, setOnlineError] = useState('');

  // 1. Firebase Auth (Verified Admin Google OR Anonymous Player) + Live Master Real-Time Subscription
  useEffect(() => {
    let unsubLive = null;
    let active = true;

    const unsubAuth = subscribeAuthSession(
      (user) => {
        if (!active) return;
        setAuthUser(user || null);
        setUid(user?.uid || `guest_${Math.random().toString(36).slice(2, 10)}`);
        setAuthReady(true);

        if (isVerifiedAdminUser(user)) {
          setShowAdminGate(false);
          setAdminAuthError('');
        }

        if (!unsubLive) {
          unsubLive = subscribeLiveMaster(
            (data) => {
              if (!active) return;
              setLiveMaster({
                photos: data?.photos || {},
                textModes: data?.textModes || {},
                textThemes: data?.textThemes || {},
                songBottoms: data?.songBottoms || {},
                photoPositions: data?.photoPositions || {}
              });
              setSyncStatus('synced');
            },
            () => {
              if (!active) return;
              setSyncStatus('error');
            }
          );
        }
      },
      (rejectMsg) => {
        if (!active) return;
        setAdminAuthError(rejectMsg);
      }
    );

    return () => {
      active = false;
      if (unsubAuth) unsubAuth();
      if (unsubLive) unsubLive();
    };
  }, []);

  // 2. Online Multiplayer Room Real-Time Subscription
  useEffect(() => {
    if (!onlineRoomCode) {
      setOnlineRoom(null);
      return undefined;
    }
    const unsub = subscribeOnlineRoom(
      onlineRoomCode,
      (data) => {
        if (!data) {
          setOnlineError('방이 종료되었거나 존재하지 않습니다.');
          setOnlineRoom(null);
          setOnlineRoomCode(null);
        } else {
          setOnlineRoom(data);
        }
      },
      (err) => {
        setOnlineError(`실시간 동기화 오류: ${err?.message || '연결 확인 필요'}`);
      }
    );
    return () => unsub();
  }, [onlineRoomCode]);

  // Admin Auth Handlers
  const handleAdminGoogleLogin = async () => {
    setAdminAuthError('');
    setAdminAuthLoading(true);
    try {
      const user = await signInAsAdminWithGoogle();
      if (user && isVerifiedAdminUser(user)) {
        setShowAdminGate(false);
      }
    } catch (err) {
      setAdminAuthError(err?.message || '관리자 로그인에 실패했습니다.');
    } finally {
      setAdminAuthLoading(false);
    }
  };

  const handleAdminLogout = async () => {
    setShowAdminModal(false);
    setPlayerPreview(false);
    await signOutAdminToGuest();
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('admin')) {
        url.searchParams.delete('admin');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
    } catch {
      // ignore
    }
  };

  const handleCloseAdminGate = () => {
    setShowAdminGate(false);
    setAdminAuthError('');
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('admin')) {
        url.searchParams.delete('admin');
        window.history.replaceState({}, '', url.pathname + url.search);
      }
    } catch {
      // ignore
    }
  };

  // Admin handler: update local state & auto-publish immediately to kor_live_master/main
  const handleUpdateLiveMaster = async (nextPayload) => {
    if (!isAdmin) return;
    setLiveMaster(nextPayload);
    setSyncStatus('saving');
    try {
      await publishLiveMaster(nextPayload, authUser?.email || uid || 'admin');
      setSyncStatus('synced');
    } catch (err) {
      console.warn('[KOR Admin] Live publish failed:', err?.message || err);
      setSyncStatus('error');
    }
  };

  // =========================================================================
  // LOCAL / AI DRAFT HANDLERS
  // =========================================================================
  const handleStartLocalDraft = ({ settings, teams }) => {
    const order = settings.rouletteEnabled
      ? shuffleArray(teams.map((t) => t.id))
      : teams.map((t) => t.id);

    const { roundOrders } = buildDraftSchedule(order, settings.rounds, settings.draftMode);
    const initialStage = settings.rouletteEnabled ? 'roulette' : 'drafting';

    const initialAuction =
      settings.draftMode === 'auction' && initialStage === 'drafting'
        ? {
            currentIdolId: null,
            currentBid: 10,
            highestBidderId: null,
            passedTeamIds: [],
            countdown: 10,
            nominatorTeamId: order[0],
            nominationCount: 0
          }
        : null;

    const missions = settings.missionsEnabled ? assignSecretMissions(teams) : {};

    setLocalGame({
      phase: 'arena',
      stage: initialStage,
      settings,
      teams,
      missions,
      draftOrder: order,
      roundOrders,
      picks: [],
      chat: [
        {
          id: `welcome_${Date.now()}`,
          system: true,
          text: `🎉 KOR 2026 IDOL DRAFT ARENA 개막! (${teams.length}개 구단 · ${settings.rounds}R · ${getAiDifficultyConfig(settings.aiDifficulty).badge}${settings.missionsEnabled ? ' · 🎯 비밀 미션 ON' : ''})`
        }
      ],
      auction: initialAuction,
      votes: {},
      tradeHistory: []
    });
  };

  // =========================================================================
  // ONLINE MULTIPLAYER HANDLERS (artifacts/kor-idol-draft-2026/public/data/fmk_draft_rooms/{roomCode})
  // =========================================================================
  const handleCreateOnlineRoom = async ({ settings, hostClub }) => {
    setOnlineError('');
    const code = generateRoomCode();
    const myUid = uid || `host_${Date.now()}`;
    const hostTierCfg = getAgencyTierConfig(settings.userAgencyTier);
    const hostTeam = {
      id: `team_${myUid.slice(0, 8)}`,
      name: hostClub.name,
      agency: hostClub.agency,
      agencyTier: settings.draftMode === 'auction' ? hostTierCfg.id : null,
      isAi: false,
      ownerUid: myUid,
      roster: [],
      budget: settings.initialBudget || hostTierCfg.budget
    };

    try {
      await createOnlineRoom(code, {
        roomCode: code,
        hostUid: myUid,
        phase: 'waiting',
        stage: 'waiting',
        settings,
        teams: [hostTeam],
        draftOrder: [],
        roundOrders: [],
        picks: [],
        chat: [
          {
            id: `room_${Date.now()}`,
            system: true,
            text: `🌐 온라인 방 [${code}]이 생성되었습니다. 친구들에게 방 코드를 공유하세요!`
          }
        ],
        auction: null,
        votes: {},
        tradeHistory: []
      });
      setOnlineRoomCode(code);
    } catch (err) {
      setOnlineError(`온라인 방 생성 실패: ${err?.message || '네트워크 또는 권한을 확인해 주세요.'}`);
    }
  };

  const handleJoinOnlineRoom = async (roomCode, club) => {
    setOnlineError('');
    const code = roomCode.trim().toUpperCase();
    try {
      const existing = await fetchOnlineRoom(code);
      if (!existing) {
        setOnlineError(`방 코드 [${code}]를 찾을 수 없습니다.`);
        return false;
      }

      const myUid = uid || `player_${Date.now()}`;
      const existingTeams = existing.teams || [];
      const alreadyIn = existingTeams.some((t) => t.ownerUid === myUid);

      if (!alreadyIn) {
        if (existing.phase !== 'waiting') {
          setOnlineError('이미 드래프트가 시작된 방입니다.');
          return false;
        }
        if (existingTeams.length >= 8) {
          setOnlineError('정원(8구단)이 가득 찬 방입니다.');
          return false;
        }

        const newTeam = {
          id: `team_${myUid.slice(0, 8)}_${existingTeams.length}`,
          name: club.name,
          agency: club.agency,
          isAi: false,
          ownerUid: myUid,
          roster: [],
          budget: existing.settings?.initialBudget || 1000
        };

        await updateOnlineRoom(code, {
          teams: [...existingTeams, newTeam],
          chat: [
            ...(existing.chat || []).slice(-50),
            {
              id: `join_${Date.now()}`,
              system: true,
              text: `👋 ${club.name}(${club.agency}) 구단이 입장했습니다!`
            }
          ]
        });
      }

      setOnlineRoomCode(code);
      return true;
    } catch (err) {
      setOnlineError(`방 참가 실패: ${err?.message || '오류가 발생했습니다.'}`);
      return false;
    }
  };

  const handleAddAiToOnlineRoom = async () => {
    if (!onlineRoom || onlineRoom.hostUid !== uid) return;
    const currentTeams = onlineRoom.teams || [];
    if (currentTeams.length >= 8) return;
    const usedAgencies = new Set(currentTeams.map((t) => t.agency));
    const nextAgency = AGENCIES.find((a) => !usedAgencies.has(a.id))?.id || 'A2O';
    const aiNum = currentTeams.filter((t) => t.isAi).length + 1;
    const resolvedTierId = resolveAiAgencyTier(
      onlineRoom.settings?.aiAgencyTier || 'mid',
      nextAgency,
      aiNum - 1
    );
    const aiTierCfg = getAgencyTierConfig(resolvedTierId);
    const aiTeam = {
      id: `team_ai_${Date.now()}_${aiNum}`,
      name: `AI 구단 ${aiNum}`,
      agency: nextAgency,
      agencyTier: onlineRoom.settings?.draftMode === 'auction' ? aiTierCfg.id : null,
      isAi: true,
      ownerUid: `ai_${aiNum}`,
      roster: [],
      budget: aiTierCfg.budget
    };
    await updateOnlineRoom(onlineRoom.roomCode, {
      teams: [...currentTeams, aiTeam]
    });
  };

  const handleStartOnlineDraft = async () => {
    if (!onlineRoom || onlineRoom.hostUid !== uid) return;
    const teams = onlineRoom.teams || [];
    const settings = onlineRoom.settings;
    const order = settings.rouletteEnabled
      ? shuffleArray(teams.map((t) => t.id))
      : teams.map((t) => t.id);

    const { roundOrders } = buildDraftSchedule(order, settings.rounds, settings.draftMode);
    const initialStage = settings.rouletteEnabled ? 'roulette' : 'drafting';

    const initialAuction =
      settings.draftMode === 'auction' && initialStage === 'drafting'
        ? {
            currentIdolId: null,
            currentBid: 10,
            highestBidderId: null,
            passedTeamIds: [],
            countdown: 10,
            nominatorTeamId: order[0],
            nominationCount: 0
          }
        : null;

    const missions = settings.missionsEnabled ? assignSecretMissions(teams) : {};

    await updateOnlineRoom(onlineRoom.roomCode, {
      phase: 'arena',
      stage: initialStage,
      missions,
      draftOrder: order,
      roundOrders,
      auction: initialAuction
    });
  };

  const handleSyncGameState = async (nextState) => {
    if (onlineRoomCode && onlineRoom) {
      try {
        await updateOnlineRoom(onlineRoomCode, {
          phase: nextState.phase || onlineRoom.phase,
          stage: nextState.stage,
          teams: nextState.teams,
          picks: nextState.picks,
          chat: nextState.chat,
          auction: nextState.auction ?? null,
          votes: nextState.votes || {},
          tradeHistory: nextState.tradeHistory || []
        });
      } catch (err) {
        console.warn('[KOR Online] Sync warning:', err?.message || err);
      }
    } else {
      setLocalGame(nextState);
    }
  };

  const handleFinishDraft = async (finalState) => {
    const next = { ...finalState, phase: 'result', stage: 'finished' };
    if (onlineRoomCode && onlineRoom) {
      await handleSyncGameState(next);
    } else {
      setLocalGame(next);
    }
  };

  const handleExitToLobby = () => {
    setLocalGame(null);
    setOnlineRoomCode(null);
    setOnlineRoom(null);
    setOnlineError('');
  };

  // Admin-only 1-click instant jump to 4대 음방배틀 or 공식 시상식 (never available in ?play=1!)
  const handleAdminQuickJump = (targetTab = 'battle') => {
    if (isPlayOnly) return;

    // If already in a finished local result session, just unlock & switch straight to the requested tab!
    if (!onlineRoom && localGame?.phase === 'result' && localGame.teams?.length >= 2) {
      setLocalGame((prev) => ({
        ...prev,
        debutConfirmed: true,
        initialTab: targetTab,
        jumpNonce: Date.now()
      }));
      return;
    }

    // Otherwise auto-generate 4 diverse 5-member K-POP test clubs from the 206-idol pool!
    const pool = shuffleArray([...IDOLS]);
    const clubConfigs = [
      { id: 'admin_t1', name: 'KOR 올스타즈', agency: 'SM', isAi: false, concept: 'girlcrush' },
      { id: 'admin_t2', name: '성내동 드림즈', agency: 'JYP', isAi: true, concept: 'highteen' },
      { id: 'admin_t3', name: '합정 블랙스', agency: 'YG', isAi: true, concept: 'vocaldiva' },
      { id: 'admin_t4', name: '스타쉽 하이틴', agency: '스타쉽', isAi: true, concept: 'kitschpop' }
    ];
    const rounds = 5;
    const teams = clubConfigs.map((c) => ({
      id: c.id,
      name: c.name,
      agency: c.agency,
      isAi: c.isAi,
      ownerUid: c.isAi ? c.id : uid || 'admin',
      groupConceptId: c.concept,
      roster: [],
      budget: 1000
    }));

    const picks = [];
    let cursor = 0;
    for (let r = 0; r < rounds; r += 1) {
      const order = r % 2 === 0 ? [0, 1, 2, 3] : [3, 2, 1, 0];
      order.forEach((tIdx) => {
        const idol = pool[cursor];
        cursor += 1;
        if (!idol) return;
        teams[tIdx].roster.push(idol.id);
        picks.push({
          pickNumber: picks.length + 1,
          round: r + 1,
          teamId: teams[tIdx].id,
          idolId: idol.id,
          price: Math.max(40, Math.round((idol.ovr - 72) * 14))
        });
      });
    }

    setOnlineRoomCode(null);
    setOnlineRoom(null);
    setLocalGame({
      phase: 'result',
      stage: 'finished',
      debutConfirmed: true,
      initialTab: targetTab,
      jumpNonce: Date.now(),
      settings: {
        playType: 'local',
        draftMode: 'snake',
        rounds,
        gens: [2, 3, 4, 5],
        pickSeconds: 20,
        maxSameGroup: 2,
        rouletteEnabled: false,
        missionsEnabled: true
      },
      teams,
      missions: assignSecretMissions(teams),
      draftOrder: teams.map((t) => t.id),
      roundOrders: [],
      picks,
      chat: [],
      auction: null,
      votes: {},
      tradeHistory: [],
      pendingTrades: []
    });
  };

  // 2-3: Launch Hall of Fame All-Star Championship ("역대 걸그룹 왕중왕전!")
  const handleLaunchAllStar = (selectedEntries = []) => {
    if (selectedEntries.length < 2) return;
    const teams = selectedEntries.map((entry, idx) => ({
      id: `hof_${idx}_${entry.id}`,
      name: entry.clubName || entry.groupName,
      agency: entry.agency || 'SM',
      isAi: idx > 0,
      ownerUid: idx === 0 ? uid || 'local_user' : `hof_ai_${idx}`,
      groupBrandName: entry.groupName,
      groupConceptId: entry.conceptId || 'highteen',
      presetSongId: entry.songId || null,
      presetParts: entry.parts || null,
      presetEncore: entry.encorePledge || null,
      roster: entry.roster || [],
      budget: 1000
    }));

    const picks = [];
    teams.forEach((t) => {
      (t.roster || []).forEach((idolId, rIdx) => {
        picks.push({
          pickNumber: picks.length + 1,
          round: rIdx + 1,
          teamId: t.id,
          idolId,
          price: 150
        });
      });
    });

    setOnlineRoomCode(null);
    setOnlineRoom(null);
    setLocalGame({
      phase: 'result',
      stage: 'finished',
      isAllStarChampionship: true,
      debutConfirmed: true,
      initialTab: 'battle',
      jumpNonce: Date.now(),
      settings: {
        playType: 'local',
        draftMode: 'snake',
        rounds: Math.max(...teams.map((t) => t.roster.length), 5),
        gens: [2, 3, 4, 5],
        missionsEnabled: false
      },
      teams,
      missions: {},
      draftOrder: teams.map((t) => t.id),
      roundOrders: [],
      picks,
      chat: [],
      auction: null,
      votes: {},
      tradeHistory: [],
      pendingTrades: []
    });
  };

  // Active Game Session (online takes precedence if connected)
  const activeSession = onlineRoom || localGame;
  const isOnline = Boolean(onlineRoom);
  const isHost = isOnline ? onlineRoom.hostUid === uid : true;
  const showAdminControls = !isPlayOnly && !playerPreview;

  return (
    <div className="stage-bg-pattern min-h-screen text-slate-100">
      {/* Top Global Bar — Zero overflow & zero truncation on mobile (390px) */}
      <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#0b0e17]/95 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1480px] items-center justify-between gap-1.5 px-2.5 py-2 sm:gap-2 sm:px-4 sm:py-2.5">
          <button
            type="button"
            onClick={handleExitToLobby}
            className="flex shrink-0 items-center gap-1.5 text-left transition hover:opacity-90 sm:gap-2.5"
          >
            <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-cyan-400 to-pink-500 text-[10px] font-black text-slate-950 shadow sm:h-8 sm:w-8 sm:rounded-xl sm:text-xs">
              KOR
            </div>
            <div>
              <div className="whitespace-nowrap text-xs font-black leading-none tracking-wide text-white sm:text-sm">
                <span className="sm:hidden">KOR DRAFT</span>
                <span className="hidden sm:inline">IDOL DRAFT ARENA</span>
              </div>
              <div className="mt-0.5 hidden text-[10px] font-extrabold tracking-[0.14em] text-cyan-300 sm:block">
                KOR 2026 · OFFICIAL DRAFT GAME
              </div>
            </div>
          </button>

          {/* Right Header Controls — Fits cleanly inside 390px on mobile! */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            {/* Live Sync Pill */}
            <div className="hidden items-center gap-1.5 rounded-full border border-slate-700/80 bg-[#121727] px-2.5 py-1 text-[11px] font-bold text-slate-300 md:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  syncStatus === 'synced'
                    ? 'bg-emerald-400'
                    : syncStatus === 'saving'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-slate-500'
                }`}
              />
              <span className="whitespace-nowrap">{authReady ? 'KOR LIVE' : '연결 중...'}</span>
            </div>

            {/* 4-2: Dual Volume Mixer (Inst / SFX) */}
            <VolumeMixerButton compact />

            {/* 2-3: Hall of Fame & All-Star Championship */}
            <button
              type="button"
              onClick={() => setShowHofModal(true)}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-yellow-400/50 bg-yellow-500/15 px-2 py-1.5 text-[11px] font-black text-yellow-200 transition hover:border-yellow-300 hover:bg-yellow-500/25 hover:text-white sm:gap-1.5 sm:px-2.5 sm:text-xs"
              title="명예의 전당 & 역대 걸그룹 왕중왕전"
            >
              <Crown className="h-3.5 w-3.5 shrink-0 text-yellow-300" />
              <span className="hidden md:inline">명예의 전당</span>
            </button>

            {/* Always-Accessible Tutorial & Guide Button */}
            <button
              type="button"
              onClick={() => openGuide('tutorial')}
              className="relative flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-amber-400/55 bg-amber-500/15 px-2 py-1.5 text-[11px] font-black text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25 hover:text-white sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              <span className="sm:hidden">가이드</span>
              <span className="hidden sm:inline">게임 가이드</span>
              {!guideSeen && (
                <span className="ml-0.5 flex h-1.5 w-1.5 rounded-full bg-amber-300 animate-ping" />
              )}
            </button>

            {/* Encyclopedia (도감) Button */}
            <button
              type="button"
              onClick={() => setShowDexModal(true)}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-pink-400/50 bg-pink-500/15 px-2 py-1.5 text-[11px] font-black text-pink-200 transition hover:border-pink-300 hover:bg-pink-500/25 hover:text-white sm:gap-1.5 sm:px-3 sm:text-xs"
            >
              <BookMarked className="h-3.5 w-3.5 shrink-0 text-pink-300" />
              <span className="sm:hidden">도감</span>
              <span className="hidden sm:inline">걸그룹 도감</span>
            </button>

            {/* Desktop Admin Controls (strictly hidden in ?play=1 locked mode) */}
            {showAdminControls && (
              <div className="hidden items-center gap-1.5 sm:flex sm:gap-2">
                <button
                  type="button"
                  onClick={() => handleAdminQuickJump('battle')}
                  className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-fuchsia-400/60 bg-fuchsia-500/20 px-2.5 py-1.5 text-xs font-black text-fuchsia-200 transition hover:bg-fuchsia-500/30"
                  title="관리자 테스트: 4대 음방 배틀 바로가기"
                >
                  <Tv className="h-3.5 w-3.5 shrink-0 text-fuchsia-300" />
                  <span className="hidden lg:inline">음방 바로보기</span>
                  <span className="lg:hidden">음방</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleAdminQuickJump('awards')}
                  className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-amber-400/60 bg-amber-500/20 px-2.5 py-1.5 text-xs font-black text-amber-200 transition hover:bg-amber-500/30"
                  title="관리자 테스트: 공식 시상식 바로가기"
                >
                  <Trophy className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                  <span className="hidden lg:inline">시상식 바로보기</span>
                  <span className="lg:hidden">시상식</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPlayerPreview(true)}
                  className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-slate-600 bg-[#151d33] px-3 py-1.5 text-xs font-extrabold text-slate-200 transition hover:border-cyan-400 hover:text-white"
                  title="플레이어용 미리보기"
                >
                  <Eye className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                  <span className="hidden xl:inline">플레이어용 미리보기</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAdminModal(true)}
                  className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-cyan-400/60 bg-cyan-500/20 px-3 py-1.5 text-xs font-black text-cyan-200 transition hover:bg-cyan-500/30"
                >
                  <Camera className="h-3.5 w-3.5 shrink-0" />
                  <span>관리 & 배포</span>
                </button>

                <button
                  type="button"
                  onClick={handleAdminLogout}
                  className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-rose-400/50 bg-rose-500/15 px-2.5 py-1.5 text-xs font-black text-rose-200 transition hover:bg-rose-500/25"
                  title="관리자 로그아웃 (일반 플레이어 모드로 전환)"
                >
                  <LogOut className="h-3.5 w-3.5 shrink-0" />
                  <span className="hidden xl:inline">로그아웃</span>
                </button>
              </div>
            )}

            {/* Admin preview return button */}
            {!isPlayOnly && playerPreview && (
              <button
                type="button"
                onClick={() => setPlayerPreview(false)}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-amber-400/60 bg-amber-500/20 px-2 py-1.5 text-[11px] font-black text-amber-200 hover:bg-amber-500/30 sm:px-3 sm:text-xs"
              >
                <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
                <span className="sm:hidden">복귀</span>
                <span className="hidden sm:inline">관리자 복귀</span>
              </button>
            )}

            {isPlayOnly && (
              <div className="hidden items-center gap-1 whitespace-nowrap rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2 py-1 text-[10px] font-black text-emerald-300 sm:flex">
                <ShieldCheck className="h-3 w-3" />
                <span>PLAYER</span>
              </div>
            )}
          </div>
        </div>

        {/* Mobile-Only Compact Admin Quick Bar (zero overflow, 100% hidden for all non-admin players!) */}
        {showAdminControls && (
          <div className="grid grid-cols-5 gap-1 border-t border-slate-800/80 bg-[#0d1221]/95 px-2 py-1.5 sm:hidden">
            <button
              type="button"
              onClick={() => handleAdminQuickJump('battle')}
              className="flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-fuchsia-400/50 bg-fuchsia-500/15 py-1 text-[10px] font-black text-fuchsia-200"
            >
              <Tv className="h-3 w-3 shrink-0 text-fuchsia-300" />
              <span>음방</span>
            </button>
            <button
              type="button"
              onClick={() => handleAdminQuickJump('awards')}
              className="flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-amber-400/50 bg-amber-500/15 py-1 text-[10px] font-black text-amber-200"
            >
              <Trophy className="h-3 w-3 shrink-0 text-amber-300" />
              <span>시상식</span>
            </button>
            <button
              type="button"
              onClick={() => setPlayerPreview(true)}
              className="flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-slate-600 bg-[#151d33] py-1 text-[10px] font-extrabold text-slate-200"
            >
              <Eye className="h-3 w-3 shrink-0 text-cyan-300" />
              <span>미리보기</span>
            </button>
            <button
              type="button"
              onClick={() => setShowAdminModal(true)}
              className="flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-cyan-400/50 bg-cyan-500/15 py-1 text-[10px] font-black text-cyan-200"
            >
              <Camera className="h-3 w-3 shrink-0" />
              <span>관리</span>
            </button>
            <button
              type="button"
              onClick={handleAdminLogout}
              className="flex items-center justify-center gap-1 whitespace-nowrap rounded-lg border border-rose-400/50 bg-rose-500/15 py-1 text-[10px] font-black text-rose-200"
            >
              <LogOut className="h-3 w-3 shrink-0" />
              <span>종료</span>
            </button>
          </div>
        )}
      </header>

      {/* Main Content Router (Extra bottom safe-area padding for mobile Safari floating bar!) */}
      <main className="pb-24 sm:pb-12">
        <Suspense
          fallback={
            <div className="flex min-h-[60vh] items-center justify-center text-sm font-black text-cyan-300">
              KOR 2026 ARENA 로딩 중...
            </div>
          }
        >
          {!activeSession || activeSession.phase === 'waiting' ? (
            <LobbyFlow
              liveMaster={liveMaster}
              onInspect={setInspectedIdol}
              onOpenDex={() => setShowDexModal(true)}
              onOpenGuide={openGuide}
              onOpenHallOfFame={() => setShowHofModal(true)}
              onStartLocalDraft={handleStartLocalDraft}
              onCreateOnlineRoom={handleCreateOnlineRoom}
              onJoinOnlineRoom={handleJoinOnlineRoom}
              onlineRoom={onlineRoom}
              currentUid={uid}
              onStartOnlineDraft={handleStartOnlineDraft}
              onAddAiToOnlineRoom={handleAddAiToOnlineRoom}
              onLeaveOnlineRoom={handleExitToLobby}
              onlineError={onlineError}
            />
          ) : activeSession.phase === 'arena' ? (
            <DraftArena
              gameState={activeSession}
              liveMaster={liveMaster}
              currentUid={uid}
              isOnline={isOnline}
              isHost={isHost}
              onSyncState={handleSyncGameState}
              onFinishDraft={handleFinishDraft}
              onInspect={setInspectedIdol}
              onExitToLobby={handleExitToLobby}
            />
          ) : (
            <ResultBoard
              gameState={activeSession}
              liveMaster={liveMaster}
              currentUid={uid}
              onSyncState={handleSyncGameState}
              onInspect={setInspectedIdol}
              onRestart={handleExitToLobby}
              onOpenHallOfFame={() => setShowHofModal(true)}
            />
          )}
        </Suspense>
      </main>

      {/* 2-3: Hall of Fame & All-Star Championship Modal */}
      {showHofModal && (
        <Suspense fallback={null}>
          <HallOfFameModal
            open={showHofModal}
            onClose={() => setShowHofModal(false)}
            liveMaster={liveMaster}
            onLaunchAllStar={handleLaunchAllStar}
          />
        </Suspense>
      )}

      {/* Always-Accessible Tutorial & Guide Modal — available in Admin & ?play=1 modes */}
      {showGuideModal && (
        <Suspense fallback={null}>
          <GuideModal
            open={showGuideModal}
            initialTab={guideInitialTab}
            onClose={() => setShowGuideModal(false)}
          />
        </Suspense>
      )}

      {/* Read-Only Girl Group Encyclopedia (도감) — available in Admin & ?play=1 modes */}
      {showDexModal && (
        <Suspense fallback={null}>
          <IdolDexModal
            open={showDexModal}
            onClose={() => setShowDexModal(false)}
            liveMaster={liveMaster}
            onInspect={setInspectedIdol}
          />
        </Suspense>
      )}

      {/* Read-Only Inspect Modal (🔍) — zero edit UI during gameplay */}
      <InspectModal
        idol={inspectedIdol}
        liveMaster={liveMaster}
        onClose={() => setInspectedIdol(null)}
      />

      {/* Admin Photo & Live Deploy Modal — NEVER mounted unless authenticated as verified Admin */}
      {isAdmin && showAdminModal && (
        <Suspense fallback={null}>
          <AdminPhotoModal
            open={showAdminModal}
            onClose={() => setShowAdminModal(false)}
            liveMaster={liveMaster}
            onUpdateLiveMaster={handleUpdateLiveMaster}
            syncStatus={syncStatus}
          />
        </Suspense>
      )}

      {/* Secret Admin Google Auth Gate — ONLY appears when explicitly visiting ?admin=1 while signed out */}
      {showAdminGate && !isAdmin && !isPlayParam && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-3xl border-2 border-cyan-400/60 bg-[#101628] p-6 text-center shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-cyan-400/50 bg-cyan-500/15 text-cyan-300">
              <Lock className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-black text-white">KOR 관리자 인증</h2>
            <p className="mt-1.5 break-keep text-xs font-semibold leading-relaxed text-slate-400">
              지정된 관리자 Google 계정으로 로그인해야 사진 관리·실시간 배포·테스트 메뉴에 접근할 수 있습니다.
            </p>

            {adminAuthError && (
              <div className="mt-3 rounded-xl border border-rose-400/60 bg-rose-500/15 px-3 py-2 text-xs font-black text-rose-200">
                {adminAuthError}
              </div>
            )}

            <button
              type="button"
              disabled={adminAuthLoading}
              onClick={handleAdminGoogleLogin}
              className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-blue-500 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 disabled:opacity-50"
            >
              <span>{adminAuthLoading ? 'Google 로그인 중...' : '🔐 Google 계정으로 관리자 로그인'}</span>
            </button>

            <button
              type="button"
              onClick={handleCloseAdminGate}
              className="mt-2.5 w-full rounded-xl border border-slate-700 bg-slate-900 py-2.5 text-xs font-bold text-slate-300 hover:border-slate-500 hover:text-white"
            >
              일반 플레이어로 돌아가기
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
