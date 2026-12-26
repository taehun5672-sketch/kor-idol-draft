import React, { Suspense, lazy, useEffect, useMemo, useState } from 'react';
import { Eye, Camera, ShieldCheck, ArrowLeft, BookMarked, BookOpen } from 'lucide-react';
import {
  createOnlineRoom,
  ensureAnonymousAuth,
  fetchOnlineRoom,
  publishLiveMaster,
  subscribeLiveMaster,
  subscribeOnlineRoom,
  updateOnlineRoom
} from './firebase/config';
import { AGENCIES } from './data/agencyLogos';
import { buildDraftSchedule, shuffleArray } from './utils/draftLogic';
import LobbyFlow from './pages/LobbyFlow';
import InspectModal from './components/InspectModal';

// 4-2: Lazy-loaded heavy routes & modals for fast initial ?play=1 load
const DraftArena = lazy(() => import('./pages/DraftArena'));
const ResultBoard = lazy(() => import('./pages/ResultBoard'));
const AdminPhotoModal = lazy(() => import('./components/AdminPhotoModal'));
const IdolDexModal = lazy(() => import('./components/IdolDexModal'));
const GuideModal = lazy(() => import('./components/GuideModal'));

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i += 1) {
    out += chars[Math.floor(Math.random() * chars.length)];
  }
  return out;
}

export default function App() {
  // Strict ?play=1 lock: completely hides all admin buttons, preview toggles, and photo/text edit UI
  const isPlayOnly = useMemo(() => {
    if (typeof window === 'undefined') return false;
    return new URLSearchParams(window.location.search).get('play') === '1';
  }, []);

  const [uid, setUid] = useState(null);
  const [authReady, setAuthReady] = useState(false);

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

  // 1. Firebase Anonymous Auth + Live Master Real-Time Subscription
  useEffect(() => {
    let unsubLive = null;
    let active = true;

    ensureAnonymousAuth().then((user) => {
      if (!active) return;
      setUid(user?.uid || `guest_${Math.random().toString(36).slice(2, 10)}`);
      setAuthReady(true);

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
    });

    return () => {
      active = false;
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

  // Admin handler: update local state & auto-publish immediately to kor_live_master/main
  const handleUpdateLiveMaster = async (nextPayload) => {
    if (isPlayOnly) return;
    setLiveMaster(nextPayload);
    setSyncStatus('saving');
    try {
      await publishLiveMaster(nextPayload, uid || 'admin');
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

    setLocalGame({
      phase: 'arena',
      stage: initialStage,
      settings,
      teams,
      draftOrder: order,
      roundOrders,
      picks: [],
      chat: [
        {
          id: `welcome_${Date.now()}`,
          system: true,
          text: `🎉 KOR 2026 IDOL DRAFT ARENA에 오신 것을 환영합니다! (${teams.length}개 구단 · ${settings.rounds}라운드)`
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
    const hostTeam = {
      id: `team_${myUid.slice(0, 8)}`,
      name: hostClub.name,
      agency: hostClub.agency,
      isAi: false,
      ownerUid: myUid,
      roster: [],
      budget: settings.initialBudget || 1000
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
    const aiTeam = {
      id: `team_ai_${Date.now()}_${aiNum}`,
      name: `AI 구단 ${aiNum}`,
      agency: nextAgency,
      isAi: true,
      ownerUid: `ai_${aiNum}`,
      roster: [],
      budget: onlineRoom.settings?.initialBudget || 1000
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

    await updateOnlineRoom(onlineRoom.roomCode, {
      phase: 'arena',
      stage: initialStage,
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

  // Active Game Session (online takes precedence if connected)
  const activeSession = onlineRoom || localGame;
  const isOnline = Boolean(onlineRoom);
  const isHost = isOnline ? onlineRoom.hostUid === uid : true;
  const showAdminControls = !isPlayOnly && !playerPreview;

  return (
    <div className="stage-bg-pattern min-h-screen text-slate-100">
      {/* Top Global Bar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/90 bg-[#0b0e17]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-[1480px] items-center justify-between px-4 py-2.5">
          <button
            type="button"
            onClick={handleExitToLobby}
            className="flex items-center gap-2.5 text-left transition hover:opacity-90"
          >
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-cyan-400 to-pink-500 text-xs font-black text-slate-950 shadow">
              KOR
            </div>
            <div>
              <div className="text-sm font-black tracking-wide text-white leading-none">
                IDOL DRAFT ARENA
              </div>
              <div className="mt-0.5 text-[10px] font-extrabold tracking-[0.14em] text-cyan-300">
                KOR 2026 · OFFICIAL DRAFT GAME
              </div>
            </div>
          </button>

          {/* Right Header Controls */}
          <div className="flex items-center gap-2">
            {/* Live Sync Pill (Always visible subtly) */}
            <div className="hidden items-center gap-1.5 rounded-full border border-slate-700/80 bg-[#121727] px-2.5 py-1 text-[11px] font-bold text-slate-300 sm:flex">
              <span
                className={`h-2 w-2 rounded-full ${
                  syncStatus === 'synced'
                    ? 'bg-emerald-400'
                    : syncStatus === 'saving'
                      ? 'bg-amber-400 animate-pulse'
                      : 'bg-slate-500'
                }`}
              />
              <span>{authReady ? 'KOR LIVE' : '연결 중...'}</span>
            </div>

            {/* Always-Accessible Tutorial & Guide Button — available on EVERY screen & ?play=1 mode */}
            <button
              type="button"
              onClick={() => openGuide('tutorial')}
              className="relative flex items-center gap-1.5 rounded-xl border border-amber-400/55 bg-amber-500/15 px-3 py-1.5 text-xs font-black text-amber-200 transition hover:border-amber-300 hover:bg-amber-500/25 hover:text-white"
            >
              <BookOpen className="h-3.5 w-3.5 text-amber-300" />
              <span>게임 가이드</span>
              {!guideSeen && (
                <span className="ml-0.5 flex h-2 w-2 rounded-full bg-amber-300 animate-ping" />
              )}
            </button>

            {/* Encyclopedia (도감) Button — always accessible in BOTH Play Mode (?play=1) and Admin Mode */}
            <button
              type="button"
              onClick={() => setShowDexModal(true)}
              className="flex items-center gap-1.5 rounded-xl border border-pink-400/50 bg-pink-500/15 px-3 py-1.5 text-xs font-black text-pink-200 transition hover:border-pink-300 hover:bg-pink-500/25 hover:text-white"
            >
              <BookMarked className="h-3.5 w-3.5 text-pink-300" />
              <span>걸그룹 도감</span>
            </button>

            {/* Strictly hidden in ?play=1 locked mode */}
            {showAdminControls && (
              <>
                <button
                  type="button"
                  onClick={() => setPlayerPreview(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-slate-600 bg-[#151d33] px-3 py-1.5 text-xs font-extrabold text-slate-200 transition hover:border-cyan-400 hover:text-white"
                >
                  <Eye className="h-3.5 w-3.5 text-cyan-300" />
                  <span className="hidden sm:inline">플레이어용 미리보기</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowAdminModal(true)}
                  className="flex items-center gap-1.5 rounded-xl border border-cyan-400/60 bg-cyan-500/20 px-3 py-1.5 text-xs font-black text-cyan-200 transition hover:bg-cyan-500/30"
                >
                  <Camera className="h-3.5 w-3.5" />
                  <span>관리 & 배포</span>
                </button>
              </>
            )}

            {/* Admin preview return button (ONLY in admin preview, NEVER in ?play=1) */}
            {!isPlayOnly && playerPreview && (
              <button
                type="button"
                onClick={() => setPlayerPreview(false)}
                className="flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-500/20 px-3 py-1.5 text-xs font-black text-amber-200 hover:bg-amber-500/30"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                <span>관리자 복귀</span>
              </button>
            )}

            {isPlayOnly && (
              <div className="flex items-center gap-1 rounded-full border border-emerald-500/35 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-black text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                <span>PLAYER</span>
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content Router */}
      <main className="pb-12">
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
            />
          )}
        </Suspense>
      </main>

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

      {/* Admin Photo & Live Deploy Modal — NEVER mounted when ?play=1 */}
      {!isPlayOnly && showAdminModal && (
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
    </div>
  );
}
