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
  Square,
  Music2,
  Shuffle,
  Play,
  Crown,
  Newspaper,
  Calendar,
  Flame,
  Target
} from 'lucide-react';
import { IDOL_MAP, STAT_META } from '../data/idols';
import { AgencyLogo } from '../data/agencyLogos';
import {
  DEBUT_SONG_MAP,
  getFreshDebutSongOptions,
  pickUniqueDebutSong,
  rememberUsedSongIds
} from '../data/debutSongs';
import {
  ENCORE_PLEDGES,
  PART_SLOTS,
  PROMO_SCHEDULES,
  autoAssignParts,
  createMediaFeedItem,
  evaluatePartAllocation,
  evaluateSecretMission,
  resolvePromoSchedule,
  saveToHallOfFame
} from '../data/seasonContent';
import PhotoCard from '../components/PhotoCard';
import RadarChart from '../components/RadarChart';
import DraftBoardModal from '../components/DraftBoardModal';
import MusicShowStage from '../components/MusicShowStage';
import AwardsCeremony from '../components/AwardsCeremony';
import PixelIdolSprite from '../components/PixelIdolSprite';
import YoutubeInstPlayer from '../components/YoutubeInstPlayer';
import {
  CONCEPT_PRESETS,
  assignTeamPositions,
  computeAwards,
  computeTeamStats,
  computeTeamSynergies,
  evaluateGroupBranding,
  evaluateTradeOffer,
  formatRosterText,
  generateAiGroupName,
  getAiDifficultyConfig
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
  onRestart,
  onOpenHallOfFame
}) {
  const {
    teams = [],
    picks = [],
    settings = {},
    missions = {},
    votes = {},
    tradeHistory = [],
    pendingTrades = []
  } = gameState;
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
  const [activeTab, setActiveTab] = useState(
    gameState.debutConfirmed && gameState.initialTab ? gameState.initialTab : 'debut'
  ); // 'debut' | 'battle' | 'awards' | 'radar' | 'trade'
  const [debutStep, setDebutStep] = useState('branding'); // 'branding' | 'stage' | 'poster' (3 clean bite-sized mobile steps!)
  const [selectedTeamId, setSelectedTeamId] = useState(myOwnedTeam?.id || teams[0]?.id || '');

  // Support Admin 1-click quick jump between Music Show Battle & Official Awards
  useEffect(() => {
    if (gameState.jumpNonce && gameState.initialTab) {
      setDebutConfirmed(true);
      setActiveTab(gameState.initialTab);
    }
  }, [gameState.jumpNonce, gameState.initialTab]);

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

  // 1-3: Season 1 (1집 데뷔) vs Season 2 (2집 컴백!) era tracker
  const [albumEra, setAlbumEra] = useState(1); // 1 | 2
  const [comebackDrafting, setComebackDrafting] = useState(false);

  // Combined 1집 + 2집 Music Shows results tracker (keys: s1_musicbank.. & s2_musicbank..)
  const [allShowResultsMap, setAllShowResultsMap] = useState({});
  const [awardsCompleted, setAwardsCompleted] = useState(false);
  const [previewSongId, setPreviewSongId] = useState(null);
  const [previewUseSynth, setPreviewUseSynth] = useState(false);
  const [hofSavedToast, setHofSavedToast] = useState('');

  // 1-1: Part Allocation per team (killing, highnote, dancebreak, ending)
  const [teamPartsMap, setTeamPartsMap] = useState(() => {
    const map = {};
    teams.forEach((t) => {
      map[t.id] = t.presetParts || autoAssignParts(t.roster || []);
    });
    return map;
  });

  // 3-2: 1st Place Encore Pledge per team
  const [teamEncoreMap, setTeamEncoreMap] = useState(() => {
    const map = {};
    teams.forEach((t, idx) => {
      map[t.id] = t.presetEncore || ENCORE_PLEDGES[idx % ENCORE_PLEDGES.length].id;
    });
    return map;
  });

  // 1-2: Special Promo Schedules per album era (up to 2 schedules per era for user's team + AI buffs)
  const [eraPromoLogs, setEraPromoLogs] = useState({ 1: [], 2: [] });
  const [eraPromoBuffs, setEraPromoBuffs] = useState({ 1: {}, 2: {} });

  // 3-1: Real-Time Entertainment News & Fandom Community Reactions Feed
  const [mediaFeed, setMediaFeed] = useState(() => {
    const ownerTeam = teams.find((t) => !t.isAi) || teams[0];
    if (!ownerTeam) return [];
    const center = (ownerTeam.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean)[0];
    return [
      createMediaFeedItem('debut', {
        groupName: brandingMap[ownerTeam.id]?.groupName || ownerTeam.name,
        songTitle: 'DEBUT SINGLE',
        centerName: center?.name || '센터',
        conceptLabel: '드림 걸그룹'
      })
    ];
  });
  // Default collapsed on mobile (<640px) so the 1-line live headline ticker saves ~200px of vertical height!
  const [showNewsFeed, setShowNewsFeed] = useState(
    () => typeof window !== 'undefined' && window.innerWidth >= 640
  );

  const pushMediaNews = (type, payload) => {
    setMediaFeed((prev) => [createMediaFeedItem(type, payload), ...prev].slice(0, 12));
  };

  // Current era's 4-show results slice (keyed by showId for MusicShowStage!)
  const eraPrefix = `s${albumEra}_`;
  const currentEraShowResults = useMemo(() => {
    const slice = {};
    Object.entries(allShowResultsMap).forEach(([k, v]) => {
      if (k.startsWith(eraPrefix)) {
        slice[k.slice(eraPrefix.length)] = v;
      }
    });
    return slice;
  }, [allShowResultsMap, eraPrefix]);

  // Assign every team a unique real K-POP Official Inst debut song (no overlap!)
  const [teamSongsMap, setTeamSongsMap] = useState(() => {
    const usedSongIds = new Set();
    const map = {};
    teams.forEach((t) => {
      if (t.presetSongId && DEBUT_SONG_MAP[t.presetSongId]) {
        map[t.id] = DEBUT_SONG_MAP[t.presetSongId];
        usedSongIds.add(t.presetSongId);
        return;
      }
      const br = brandingMap[t.id] || { conceptId: 'highteen' };
      map[t.id] = pickUniqueDebutSong(br.conceptId || 'highteen', usedSongIds);
    });
    return map;
  });

  // Curated fresh non-repeating 3-song shelf for the user to pick their debut song (+ Reroll!)
  const [recommendedSongs, setRecommendedSongs] = useState(() => {
    const myConcept = brandingMap[myOwnedTeam?.id]?.conceptId || 'highteen';
    return getFreshDebutSongOptions(myConcept, 3);
  });

  const handleShuffleRecommendedSongs = (conceptOverride = null) => {
    const cId = conceptOverride || brandingMap[selectedTeamId]?.conceptId || 'highteen';
    const currentShown = new Set(recommendedSongs.map((s) => s.id));
    const fresh = getFreshDebutSongOptions(cId, 3, currentShown);
    setRecommendedSongs(fresh.length >= 3 ? fresh : getFreshDebutSongOptions(cId, 3));
  };

  // Assign every team its own distinct fallback synth track too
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

  // Stop debut preview immediately when leaving Debut tab!
  useEffect(() => {
    if (activeTab !== 'debut' && previewSongId) {
      sound.stopStageBgm();
      setPreviewSongId(null);
      setPreviewUseSynth(false);
    }
  }, [activeTab, previewSongId]);

  useEffect(() => {
    return () => {
      sound.stopStageBgm();
    };
  }, []);

  const toggleDebutSongPreview = (songObj, fallbackConceptId = 'highteen') => {
    if (!songObj) return;
    if (previewSongId === songObj.id) {
      sound.stopStageBgm();
      setPreviewSongId(null);
      setPreviewUseSynth(false);
      return;
    }
    sound.stopStageBgm();
    setPreviewUseSynth(false);
    setPreviewSongId(songObj.id);
    if (!songObj.youtubeId) {
      setPreviewUseSynth(true);
      sound.startStageBgm(songObj.conceptId || fallbackConceptId);
    }
  };

  const handlePreviewYoutubeFallback = () => {
    setPreviewUseSynth(true);
    const s = DEBUT_SONG_MAP[previewSongId];
    sound.startStageBgm(s?.conceptId || selectedBranding.conceptId);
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
  const [tradeFeedback, setTradeFeedback] = useState(null); // { type: 'accept' | 'reject' | 'pending', text: string }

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
    if (patch.conceptId) {
      // Refresh recommended 3-song shelf to highlight the newly chosen concept!
      setRecommendedSongs(getFreshDebutSongOptions(patch.conceptId, 3));
    }
  };

  const selectTeamDebutSong = (teamId, songObj) => {
    if (!canEditSelectedTeam || teamId !== selectedTeam?.id || !songObj) return;
    setTeamSongsMap((prev) => ({ ...prev, [teamId]: songObj }));
  };

  // 1-1: Evaluate part allocation fit for every team
  const partFitMap = useMemo(() => {
    const m = {};
    teams.forEach((t) => {
      m[t.id] = evaluatePartAllocation(teamPartsMap[t.id], t.roster || []);
    });
    return m;
  }, [teams, teamPartsMap]);

  // 2-2: Evaluate Secret Mission completion for every team (only when missionsEnabled === true)
  const missionEvalMap = useMemo(() => {
    const m = {};
    if (!settings.missionsEnabled) return m;
    teams.forEach((t) => {
      const mid = missions?.[t.id];
      if (mid) {
        m[t.id] = evaluateSecretMission(mid, t.roster || []);
      }
    });
    return m;
  }, [teams, missions, settings.missionsEnabled]);

  const missionBonusMap = useMemo(() => {
    const m = {};
    Object.entries(missionEvalMap).forEach(([tid, ev]) => {
      m[tid] = ev?.earnedPts || 0;
    });
    return m;
  }, [missionEvalMap]);

  const selectedPartEval = partFitMap[selectedTeam?.id] || {
    grades: {},
    sCount: 0,
    fitBonus: 0,
    bonusChanceBoost: 0
  };
  const selectedMissionEval = missionEvalMap[selectedTeam?.id] || null;

  const updateTeamPart = (teamId, slotKey, idolId) => {
    if (!canEditSelectedTeam || teamId !== selectedTeam?.id) return;
    setTeamPartsMap((prev) => ({
      ...prev,
      [teamId]: {
        ...(prev[teamId] || {}),
        [slotKey]: idolId
      }
    }));
  };

  const handleAutoParts = (teamId) => {
    if (!canEditSelectedTeam || teamId !== selectedTeam?.id) return;
    setTeamPartsMap((prev) => ({
      ...prev,
      [teamId]: autoAssignParts(selectedTeam?.roster || [])
    }));
  };

  // 1-2: Run a Special Promo Schedule for user's team (max 2 per album era) + rival AI promos
  const handleRunPromoSchedule = (scheduleId) => {
    if (!myOwnedTeam) return;
    const usedList = eraPromoLogs[albumEra] || [];
    if (usedList.length >= 2) return;
    if (usedList.some((x) => x.scheduleId === scheduleId)) return;

    const myName = brandingMap[myOwnedTeam.id]?.groupName || myOwnedTeam.name;
    const res = resolvePromoSchedule(scheduleId, myOwnedTeam, myName);
    sound.playBonusChime(res.grade === 'S' ? 'super' : 'normal');

    setEraPromoLogs((prev) => ({
      ...prev,
      [albumEra]: [...(prev[albumEra] || []), res]
    }));

    // Accumulate buffs for user + realistic 1 random promo buff for AI rivals on schedule #1
    setEraPromoBuffs((prev) => {
      const curEra = { ...(prev[albumEra] || {}) };
      const curMine = { ...(curEra[myOwnedTeam.id] || {}) };
      Object.entries(res.appliedBoosts).forEach(([k, v]) => {
        curMine[k] = +((curMine[k] || 0) + v).toFixed(2);
      });
      curEra[myOwnedTeam.id] = curMine;

      // Also simulate AI rival promo so AI clubs stay competitive!
      teams.forEach((t, idx) => {
        if (t.id === myOwnedTeam.id) return;
        const aiSched = PROMO_SCHEDULES[(idx + usedList.length + albumEra) % PROMO_SCHEDULES.length];
        const aiRes = resolvePromoSchedule(aiSched.id, t, brandingMap[t.id]?.groupName || t.name);
        const curAi = { ...(curEra[t.id] || {}) };
        Object.entries(aiRes.appliedBoosts).forEach(([k, v]) => {
          curAi[k] = +((curAi[k] || 0) + v * 0.72).toFixed(2);
        });
        curEra[t.id] = curAi;
      });

      return { ...prev, [albumEra]: curEra };
    });

    pushMediaNews('promo', {
      headline: res.headline,
      grade: res.grade,
      title: res.title,
      aceName: res.aceName
    });
  };

  // 1-3: Launch Season 2 Comeback (2집 활동 시작 — 새 콘셉트 & 새 타이틀곡!)
  const handleStartSeason2Comeback = () => {
    setAlbumEra(2);
    setComebackDrafting(true);
    setDebutStep('branding');
    setActiveTab('debut');
    if (myOwnedTeam) setSelectedTeamId(myOwnedTeam.id);

    // Reroll fresh 2nd-album songs for every team (AI teams also rotate concept & song!)
    const usedIds = new Set(Object.values(teamSongsMap).map((s) => s?.id).filter(Boolean));
    setTeamSongsMap((prev) => {
      const next = { ...prev };
      teams.forEach((t) => {
        const cId = brandingMap[t.id]?.conceptId || 'highteen';
        next[t.id] = pickUniqueDebutSong(cId, usedIds);
      });
      return next;
    });
    const myConcept = brandingMap[myOwnedTeam?.id]?.conceptId || 'highteen';
    setRecommendedSongs(getFreshDebutSongOptions(myConcept, 3, usedIds));
    sound.playRouletteWin();
  };

  // 2-3: Save my debuted girl group into Hall of Fame!
  const handleSaveToHallOfFame = () => {
    if (!myOwnedTeam) return;
    const br = brandingMap[myOwnedTeam.id] || { groupName: myOwnedTeam.name, conceptId: 'highteen' };
    const song = teamSongsMap[myOwnedTeam.id];
    const myCrowns = Object.values(allShowResultsMap).filter(
      (sr) => sr?.winner?.team?.id === myOwnedTeam.id
    ).length;
    const daesangWinnerId = awards.find((a) => a.scope === 'daesang')?.winnerTeam?.id;

    saveToHallOfFame({
      id: `my_${myOwnedTeam.id}_${(br.groupName || myOwnedTeam.name).replace(/\s+/g, '')}`,
      groupName: br.groupName || myOwnedTeam.name,
      clubName: myOwnedTeam.name,
      agency: myOwnedTeam.agency,
      conceptId: br.conceptId || 'highteen',
      songId: song?.id || null,
      parts: teamPartsMap[myOwnedTeam.id] || null,
      encorePledge: teamEncoreMap[myOwnedTeam.id] || 'bow',
      roster: myOwnedTeam.roster || [],
      crowns: myCrowns,
      daesang: daesangWinnerId === myOwnedTeam.id
    });
    sound.playAwardFanfare();
    setHofSavedToast(`👑 '${br.groupName || myOwnedTeam.name}' 명예의 전당 등록 완료!`);
    setTimeout(() => setHofSavedToast(''), 3200);
  };

  const handleConfirmDebut = () => {
    setPreviewSongId(null);
    sound.stopStageBgm();
    rememberUsedSongIds(Object.values(teamSongsMap).map((s) => s?.id).filter(Boolean));
    setDebutConfirmed(true);
    const wasComeback = comebackDrafting;
    setComebackDrafting(false);
    sound.playRouletteWin();

    if (myOwnedTeam) {
      const br = brandingMap[myOwnedTeam.id] || { groupName: myOwnedTeam.name, conceptId: 'highteen' };
      const cLabel =
        CONCEPT_PRESETS.find((c) => c.id === br.conceptId)?.label || '청량 하이틴';
      const song = teamSongsMap[myOwnedTeam.id];
      const center = IDOL_MAP[teamPartsMap[myOwnedTeam.id]?.killing] || IDOL_MAP[myOwnedTeam.roster?.[0]];
      pushMediaNews(wasComeback ? 'comeback' : 'debut', {
        groupName: br.groupName || myOwnedTeam.name,
        songTitle: song?.title || 'TITLE TRACK',
        centerName: center?.name || '센터',
        conceptLabel: cLabel
      });
    }

    onSyncState({
      ...gameState,
      debutConfirmed: true
    });
    setActiveTab('battle');
  };

  const handleShowComplete = (showId, resultObj) => {
    const key = `${eraPrefix}${showId}`;
    setAllShowResultsMap((prev) => ({ ...prev, [key]: resultObj }));
    if (resultObj?.winner) {
      pushMediaNews('show_win', {
        showName: `${albumEra}집 ${resultObj.show.name}`,
        groupName: resultObj.winner.displayName,
        total: resultObj.winner.total,
        stageBonus: resultObj.winner.stageBonus || 0,
        mvpName: resultObj.winner.mvp?.name || '센터',
        songTitle: resultObj.winner.song?.title || '타이틀곡'
      });
    }
  };

  const teamAObj = teams.find((t) => t.id === compareA) || teams[0];
  const teamBObj = teams.find((t) => t.id === compareB) || teams[1] || teams[0];
  const statsA = useMemo(() => computeTeamStats(teamAObj?.roster || []), [teamAObj]);
  const statsB = useMemo(() => computeTeamStats(teamBObj?.roster || []), [teamBObj]);

  // 7 Official KOR Awards (combines Season 1 + Season 2 shows for Year-End Daesang!)
  const awards = useMemo(
    () => computeAwards(teams, picks, settings.draftMode, brandingMap, allShowResultsMap),
    [teams, picks, settings.draftMode, brandingMap, allShowResultsMap]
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

  const commitTradeSwap = (tA, mAId, tB, mBId, extraPendingFilterId = null, customMsg = null) => {
    const nextTeams = teams.map((t) => {
      if (t.id === tA.id) {
        return {
          ...t,
          roster: t.roster.map((id) => (id === mAId ? mBId : id))
        };
      }
      if (t.id === tB.id) {
        return {
          ...t,
          roster: t.roster.map((id) => (id === mBId ? mAId : id))
        };
      }
      return t;
    });

    const mA = IDOL_MAP[mAId];
    const mB = IDOL_MAP[mBId];
    const logItem = {
      id: `tr_${Date.now()}`,
      text: `${tA.name}(${mA?.name}) ⇄ ${tB.name}(${mB?.name}) 1:1 트레이드 성사`,
      time: new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' })
    };

    sound.playTrade();
    onSyncState({
      ...gameState,
      teams: nextTeams,
      pendingTrades: extraPendingFilterId
        ? (pendingTrades || []).filter((p) => p.id !== extraPendingFilterId)
        : pendingTrades || [],
      tradeHistory: [logItem, ...(tradeHistory || [])]
    });

    setTradeMemberA('');
    setTradeMemberB('');
    setAllShowResultsMap({});
    pushMediaNews('trade', { text: logItem.text });
    setTradeFeedback({
      type: 'accept',
      text:
        customMsg ||
        `🤝 트레이드 성사! ${logItem.text} — 로스터·시너지·레이더 차트·시상식이 즉시 재계산되었습니다.`
    });
  };

  const handleProposeTrade = () => {
    if (!tradeTeamA || !tradeTeamB || tradeTeamA === tradeTeamB) return;
    if (!tradeMemberA || !tradeMemberB) return;

    const tA = teams.find((t) => t.id === tradeTeamA);
    const tB = teams.find((t) => t.id === tradeTeamB);
    if (!tA || !tB) return;

    // 1) Target is an AI Club -> AI evaluates fairness, synergies, weakest need & ace value!
    if (tB.isAi) {
      const evalRes = evaluateTradeOffer(
        tA,
        tradeMemberA,
        tB,
        tradeMemberB,
        settings.aiDifficulty || 'normal'
      );
      if (!evalRes.accepted) {
        sound.playUndo();
        setTradeFeedback({
          type: 'reject',
          text: evalRes.aiQuote
        });
        return;
      }
      commitTradeSwap(tA, tradeMemberA, tB, tradeMemberB, null, evalRes.aiQuote);
      return;
    }

    // 2) Online Multiplayer target is ANOTHER human player -> Send Pending Trade Proposal!
    if (isOnline && tB.ownerUid && tB.ownerUid !== currentUid) {
      const mA = IDOL_MAP[tradeMemberA];
      const mB = IDOL_MAP[tradeMemberB];
      const proposal = {
        id: `prop_${Date.now()}`,
        fromTeamId: tA.id,
        fromTeamName: tA.name,
        toTeamId: tB.id,
        toTeamName: tB.name,
        memberAId: tradeMemberA,
        memberBId: tradeMemberB,
        label: `${tA.name}(${mA?.name}) ⇄ ${tB.name}(${mB?.name})`,
        createdAt: Date.now()
      };
      sound.playBid();
      onSyncState({
        ...gameState,
        pendingTrades: [proposal, ...(pendingTrades || [])]
      });
      setTradeMemberA('');
      setTradeMemberB('');
      setTradeFeedback({
        type: 'pending',
        text: `📩 [${tB.name}] 구단에 트레이드 제안을 보냈습니다! 상대방이 수락 또는 거절할 수 있습니다.`
      });
      return;
    }

    // Local self/same-device fallback
    commitTradeSwap(tA, tradeMemberA, tB, tradeMemberB);
  };

  const handleRespondPendingTrade = (proposal, accept) => {
    const tA = teams.find((t) => t.id === proposal.fromTeamId);
    const tB = teams.find((t) => t.id === proposal.toTeamId);
    if (!accept || !tA || !tB) {
      sound.playUndo();
      onSyncState({
        ...gameState,
        pendingTrades: (pendingTrades || []).filter((p) => p.id !== proposal.id)
      });
      setTradeFeedback({
        type: 'reject',
        text: `🙅‍♂️ [${proposal.toTeamName}] 구단이 트레이드 제안(${proposal.label})을 거절했습니다.`
      });
      return;
    }
    commitTradeSwap(tA, proposal.memberAId, tB, proposal.memberBId, proposal.id);
  };

  const tradeTeamAObj = teams.find((t) => t.id === tradeTeamA);
  const tradeTeamBObj = teams.find((t) => t.id === tradeTeamB);
  const liveTradeEval = useMemo(() => {
    if (!tradeTeamAObj || !tradeTeamBObj || !tradeMemberA || !tradeMemberB) return null;
    if (tradeTeamAObj.id === tradeTeamBObj.id) return null;
    return evaluateTradeOffer(
      tradeTeamAObj,
      tradeMemberA,
      tradeTeamBObj,
      tradeMemberB,
      settings.aiDifficulty || 'normal'
    );
  }, [tradeTeamAObj, tradeTeamBObj, tradeMemberA, tradeMemberB, settings.aiDifficulty]);

  const incomingProposals = useMemo(
    () => (pendingTrades || []).filter((p) => p.toTeamId === myOwnedTeam?.id),
    [pendingTrades, myOwnedTeam?.id]
  );
  const outgoingProposals = useMemo(
    () => (pendingTrades || []).filter((p) => p.fromTeamId === myOwnedTeam?.id),
    [pendingTrades, myOwnedTeam?.id]
  );

  return (
    <div className="mx-auto max-w-7xl px-2.5 py-3 sm:px-4 sm:py-6">
      {/* Header Banner — Ultra-compact single-row feel on mobile! */}
      <div className="mb-2.5 flex items-center justify-between gap-2 rounded-2xl border border-cyan-500/40 bg-[#121727]/95 px-3 py-2.5 shadow-xl sm:mb-5 sm:gap-4 sm:rounded-3xl sm:px-6 sm:py-4">
        <div className="min-w-0">
          <div className="hidden items-center gap-1.5 sm:inline-flex">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-3 py-0.5 text-[11px] font-black text-amber-300">
              <Trophy className="h-3.5 w-3.5" />
              <span>KOR 2026 · OFFICIAL DEBUT & AWARDS</span>
            </span>
            {settings.aiDifficulty && (
              <span
                className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-black ${
                  getAiDifficultyConfig(settings.aiDifficulty).badgeClass
                }`}
              >
                {getAiDifficultyConfig(settings.aiDifficulty).badge}
              </span>
            )}
          </div>
          <h1 className="truncate text-xs font-black text-white sm:mt-1.5 sm:text-2xl">
            {gameState.isAllStarChampionship ? (
              <>
                <span className="sm:hidden">👑 왕중왕전</span>
                <span className="hidden sm:inline">👑 명예의 전당 · 역대 걸그룹 왕중왕전</span>
              </>
            ) : comebackDrafting ? (
              <>
                <span className="sm:hidden">🔥 2집 컴백 준비</span>
                <span className="hidden sm:inline">🔥 시즌 2 컴백! 2집 콘셉트 · 신곡 확정</span>
              </>
            ) : debutConfirmed ? (
              <>
                <span className="sm:hidden">🔥 {albumEra}집 활동 중</span>
                <span className="hidden sm:inline">🔥 {albumEra}집 활동 중! 4대 음방 & 시상식</span>
              </>
            ) : (
              <>
                <span className="sm:hidden">🚀 팀 데뷔 설정</span>
                <span className="hidden sm:inline">🚀 팀 데뷔 — 그룹명·콘셉트·타이틀곡 확정</span>
              </>
            )}
          </h1>
        </div>

        <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
          {debutConfirmed && (
            <button
              type="button"
              onClick={handleSaveToHallOfFame}
              className="flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-yellow-400/60 bg-yellow-500/20 px-2.5 py-1.5 text-[11px] font-black text-yellow-200 hover:bg-yellow-500/30 sm:px-3.5 sm:py-2 sm:text-xs"
              title="내 걸그룹을 명예의 전당에 등록"
            >
              <Crown className="h-3.5 w-3.5 text-yellow-300" />
              <span className="hidden sm:inline">명예의 전당 등록</span>
              <span className="sm:hidden">전당</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowBoard(true)}
            className="flex items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-slate-600 bg-[#182036] px-2.5 py-1.5 text-[11px] font-extrabold text-slate-200 hover:border-cyan-400 sm:px-4 sm:py-2 sm:text-xs"
          >
            <LayoutGrid className="h-3.5 w-3.5 text-cyan-300" />
            <span>보드</span>
          </button>
          <button
            type="button"
            onClick={onRestart}
            className="flex items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-cyan-400 to-pink-400 px-2.5 py-1.5 text-[11px] font-black text-slate-950 hover:brightness-110 sm:px-4 sm:py-2 sm:text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>새 게임</span>
          </button>
        </div>
      </div>

      {/* Hall of Fame Save Toast */}
      {hofSavedToast && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-yellow-400/70 bg-yellow-500/20 px-4 py-2.5 text-xs font-black text-yellow-100 shadow-lg">
          <span>{hofSavedToast}</span>
          {onOpenHallOfFame && (
            <button
              type="button"
              onClick={onOpenHallOfFame}
              className="rounded-lg bg-yellow-400 px-3 py-1 text-[11px] font-black text-slate-950 hover:brightness-110"
            >
              👑 왕중왕전 열기 →
            </button>
          )}
        </div>
      )}

      {/* 3-1: REAL-TIME ENTERTAINMENT NEWS & FANDOM COMMUNITY REACTIONS TICKER (Compact 1-line ticker on mobile!) */}
      {mediaFeed.length > 0 && (
        <div className="mb-2.5 overflow-hidden rounded-2xl border border-slate-700/80 bg-[#11172a]/95 shadow-lg sm:mb-4">
          <div
            onClick={() => setShowNewsFeed((v) => !v)}
            className="flex cursor-pointer items-center justify-between gap-2 bg-slate-950/60 px-3 py-1.5 sm:px-4"
          >
            <div className="flex min-w-0 flex-1 items-center gap-1.5 text-[11px] font-black text-cyan-300">
              <Newspaper className="h-3.5 w-3.5 shrink-0 text-pink-400" />
              <span className="hidden shrink-0 sm:inline">📰 실시간 연예 속보 & 팬덤 반응</span>
              <span className="shrink-0 rounded-full bg-pink-500/20 px-1.5 py-0.5 text-[9px] text-pink-200">
                LIVE {mediaFeed.length}
              </span>
              {!showNewsFeed && mediaFeed[0] && (
                <span className="truncate text-[10.5px] font-bold text-slate-200">
                  {mediaFeed[0].headline}
                </span>
              )}
            </div>
            <span className="shrink-0 whitespace-nowrap text-[10px] font-bold text-slate-400">
              {showNewsFeed ? '접기 ▲' : '댓글 ▼'}
            </span>
          </div>

          {showNewsFeed && (
            <div className="divide-y divide-slate-800/70 border-t border-slate-800/80 px-3 py-2 sm:px-4">
              {mediaFeed.slice(0, 2).map((item) => (
                <div key={item.id} className="py-1.5 first:pt-0.5 last:pb-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={`shrink-0 rounded border px-1.5 py-0.5 text-[9px] font-black ${item.tagColor}`}
                    >
                      {item.tag}
                    </span>
                    <span className="break-keep text-[11px] font-black text-white sm:text-xs">
                      {item.headline}
                    </span>
                    <span className="ml-auto text-[9.5px] font-semibold text-slate-500">
                      {item.time}
                    </span>
                  </div>
                  <div className="mt-1 flex flex-col gap-0.5 pl-1 text-[10px] font-medium text-slate-300 sm:flex-row sm:flex-wrap sm:gap-x-4 sm:text-[11px]">
                    {item.comments.map((cmt, ci) => (
                      <span key={ci} className="truncate">
                        💬 {cmt}
                      </span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Navigation Tabs — 5-col equal grid on mobile (ALL 5 tabs visible with ZERO overflow!) */}
      <div className="mb-3 grid grid-cols-5 gap-1 sm:mb-6 sm:flex sm:flex-wrap sm:gap-2">
        {[
          { id: 'debut', icon: '🚀', short: '데뷔', label: '🚀 팀 데뷔 (로스터 포스터)', locked: false },
          {
            id: 'battle',
            icon: debutConfirmed ? '📺' : '🔒',
            short: '음방',
            label: debutConfirmed ? '📺 4대 음방 배틀' : '🔒 4대 음방 배틀 (데뷔 후)',
            locked: !debutConfirmed
          },
          {
            id: 'awards',
            icon: debutConfirmed ? '🏆' : '🔒',
            short: '시상식',
            label: debutConfirmed ? '🏆 공식 시상식 & 우승 투표' : '🔒 공식 시상식 (데뷔 후)',
            locked: !debutConfirmed
          },
          { id: 'radar', icon: '📊', short: '레이더', label: '📊 구단 5각 레이더 비교', locked: false },
          { id: 'trade', icon: '🤝', short: '거래', label: '🤝 사후 1:1 트레이드', locked: false }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            disabled={tab.locked}
            onClick={() => !tab.locked && setActiveTab(tab.id)}
            className={`flex flex-col items-center justify-center rounded-xl border-2 px-1 py-1.5 text-[10.5px] font-black leading-tight transition sm:flex-row sm:rounded-2xl sm:px-4 sm:py-2.5 sm:text-sm ${
              activeTab === tab.id
                ? 'border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_20px_rgba(34,211,238,0.2)]'
                : tab.locked
                  ? 'cursor-not-allowed border-slate-800 bg-slate-900/60 text-slate-500'
                  : 'border-slate-700/80 bg-[#141b2e] text-slate-300 hover:border-slate-500'
            }`}
          >
            <span className="flex flex-col items-center sm:hidden">
              <span className="text-xs leading-none">{tab.icon}</span>
              <span className="mt-0.5 whitespace-nowrap">{tab.short}</span>
            </span>
            <span className="hidden whitespace-nowrap sm:inline">{tab.label}</span>
          </button>
        ))}
      </div>

      {/* ===================================================================
          TAB 1: 🚀 팀 데뷔 — CLEAN 2-STEP MOBILE-FIRST FLOW!
          Step 1: 브랜딩 · 도트 미리보기  |  Step 2: 데뷔 포스터 · PNG 저장
         =================================================================== */}
      {activeTab === 'debut' && selectedTeam && (
        <div className="space-y-3 sm:space-y-4">
          {/* Compact Debut Launch Strip (when not yet debuted) */}
          {!debutConfirmed && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border-2 border-pink-400/70 bg-gradient-to-r from-pink-500/20 via-violet-500/15 to-cyan-500/15 px-3.5 py-2.5 shadow-[0_0_24px_rgba(244,114,182,0.2)] sm:px-5 sm:py-3.5">
              <div className="flex min-w-0 items-center gap-2">
                <Rocket className="h-5 w-5 shrink-0 text-pink-300" />
                <div className="min-w-0">
                  <div className="truncate text-xs font-black text-white sm:text-sm">
                    내 팀({myOwnedTeam?.name}) 데뷔 확정 후 4대 음방 & 시상식 개막!
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleConfirmDebut}
                className="animate-pulse-glow flex w-full shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-pink-500 via-rose-500 to-amber-400 px-4 py-2 text-xs font-black text-slate-950 shadow-xl transition hover:scale-[1.02] sm:w-auto sm:px-5 sm:py-2.5 sm:text-sm"
              >
                <Rocket className="h-4 w-4" />
                <span>🎉 팀 데뷔 확정 & 시즌 개막!</span>
              </button>
            </div>
          )}

          {/* Club Selector Chips (2-col grid on mobile so zero right-edge clipping!) + 3-Step Debut Sub-Switcher */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <div className="grid grid-cols-2 gap-1.5 sm:flex sm:flex-wrap sm:items-center sm:gap-2">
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
                    className={`flex min-w-0 items-center justify-between gap-1 rounded-xl border-2 px-2 py-1.5 transition sm:justify-start sm:gap-1.5 sm:px-3.5 sm:py-2 ${
                      active
                        ? 'border-cyan-400 bg-[#1c2848] text-white'
                        : 'border-slate-700 bg-[#141b2e] text-slate-300 hover:border-slate-500'
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-1.5">
                      <AgencyLogo agency={t.agency} size={18} />
                      <span className="truncate text-[11px] font-black sm:text-xs">
                        {t.name}
                        {isMine ? ' ★' : ''}
                      </span>
                    </div>
                    <span className="shrink-0 rounded bg-amber-500/20 px-1 py-0.5 text-[9.5px] font-black text-amber-300 sm:px-1.5 sm:text-[10px]">
                      {st.ovr}
                      {syn.totalBonus > 0 ? `+${syn.totalBonus}` : ''}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Clean 3-Step Segmented Switcher inside Team Debut (bite-sized 1-screen steps!) */}
            <div className="grid shrink-0 grid-cols-3 gap-1 rounded-2xl border border-slate-700/80 bg-[#0e1424] p-1">
              <button
                type="button"
                onClick={() => setDebutStep('branding')}
                className={`whitespace-nowrap rounded-xl px-2 py-1.5 text-[11px] font-black transition sm:px-3 sm:text-xs ${
                  debutStep === 'branding'
                    ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                1️⃣ 콘셉트·곡
              </button>
              <button
                type="button"
                onClick={() => setDebutStep('stage')}
                className={`whitespace-nowrap rounded-xl px-2 py-1.5 text-[11px] font-black transition sm:px-3 sm:text-xs ${
                  debutStep === 'stage'
                    ? 'bg-gradient-to-r from-amber-400 to-pink-400 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                2️⃣ 파트·공약
              </button>
              <button
                type="button"
                onClick={() => setDebutStep('poster')}
                className={`whitespace-nowrap rounded-xl px-2 py-1.5 text-[11px] font-black transition sm:px-3 sm:text-xs ${
                  debutStep === 'poster'
                    ? 'bg-gradient-to-r from-cyan-400 to-sky-500 text-slate-950 shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                3️⃣ 포스터
              </button>
            </div>
          </div>

          {/* ===============================================================
              DEBUT SUB-STEP 1: BRANDING + THEME + PIXEL SQUAD & SONG PREVIEW
             =============================================================== */}
          {debutStep === 'branding' && (
            <div className="space-y-3">
              {/* OWN-TEAM DEBUT BRANDING & POSTER THEME STUDIO */}
              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-slate-700/80 bg-[#121727]/95 p-3.5 sm:gap-4 sm:p-4 lg:grid-cols-12">
                <div className="space-y-2.5 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5 text-xs font-black text-pink-300">
                      <Wand2 className="h-3.5 w-3.5" />
                      <span>데뷔 그룹명 & 무대 콘셉트</span>
                    </div>
                    {!canEditSelectedTeam && (
                      <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-slate-600 bg-slate-800 px-2 py-0.5 text-[10px] font-black text-slate-300">
                        <Lock className="h-3 w-3 text-amber-300" />
                        타 구단 (열람 전용)
                      </span>
                    )}
                  </div>

                  <div className="grid grid-cols-12 gap-2">
                    <input
                      type="text"
                      maxLength={22}
                      disabled={!canEditSelectedTeam}
                      value={selectedBranding.groupName}
                      onChange={(e) =>
                        updateTeamBranding(selectedTeam.id, { groupName: e.target.value })
                      }
                      placeholder="데뷔 그룹명 입력"
                      className="col-span-7 rounded-xl border border-slate-600 bg-slate-900 px-3 py-2 text-xs font-black text-white outline-none focus:border-pink-400 disabled:cursor-not-allowed disabled:opacity-55 sm:text-sm"
                    />
                    <select
                      disabled={!canEditSelectedTeam}
                      value={selectedBranding.conceptId}
                      onChange={(e) =>
                        updateTeamBranding(selectedTeam.id, { conceptId: e.target.value })
                      }
                      className="col-span-5 rounded-xl border border-slate-600 bg-slate-900 px-2 py-2 text-[11px] font-black text-cyan-200 outline-none focus:border-cyan-400 disabled:cursor-not-allowed disabled:opacity-55 sm:px-3 sm:text-xs"
                    >
                      {CONCEPT_PRESETS.map((c) => (
                        <option key={c.id} value={c.id}>
                          {c.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 text-[10px] sm:text-[11px]">
                    <span className="whitespace-nowrap rounded-lg border border-pink-400/50 bg-pink-500/15 px-2 py-0.5 font-black text-pink-200">
                      브랜딩 케미 +{selectedBrandEval.bonus}
                    </span>
                    {selectedBrandEval.reasons.map((r, i) => (
                      <span key={i} className="font-semibold text-slate-300">
                        · {r}
                      </span>
                    ))}
                  </div>
                </div>

                {/* 3 Poster Theme Buttons */}
                <div className="flex flex-col justify-between space-y-2 border-t border-slate-800 pt-2.5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
                  <div className="flex items-center gap-1.5 text-xs font-black text-cyan-300">
                    <Palette className="h-3.5 w-3.5" />
                    <span>포스터 디자인 테마 (3종)</span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
                    {Object.values(POSTER_THEMES).map((t) => (
                      <button
                        key={t.id}
                        type="button"
                        disabled={!canEditSelectedTeam}
                        onClick={() =>
                          canEditSelectedTeam &&
                          setPosterThemeMap((prev) => ({ ...prev, [selectedTeam.id]: t.id }))
                        }
                        className={`whitespace-nowrap rounded-xl border-2 px-1.5 py-2 text-[11px] font-black transition disabled:cursor-not-allowed disabled:opacity-50 sm:px-2 sm:py-2.5 sm:text-xs ${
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

              {/* 🎵 DEBUT TITLE SONG SELECTOR (Real K-POP Girl Group & Boy Group Official Inst!) */}
              <div className="rounded-2xl border border-pink-500/40 bg-[#12182b] p-3.5 sm:px-5 sm:py-4">
                <YoutubeInstPlayer
                  youtubeId={previewSongId ? DEBUT_SONG_MAP[previewSongId]?.youtubeId || '' : ''}
                  startSec={previewSongId ? DEBUT_SONG_MAP[previewSongId]?.startSec || 42 : 42}
                  playing={activeTab === 'debut' && Boolean(previewSongId) && !previewUseSynth}
                  muted={sound.muted}
                  onFallbackNeeded={handlePreviewYoutubeFallback}
                />

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-black text-pink-300">
                    <Music2 className="h-3.5 w-3.5" />
                    <span>데뷔 타이틀곡 선택</span>
                    {teamSongsMap[selectedTeam.id] && (
                      <span className="whitespace-nowrap rounded-full border border-amber-400/60 bg-amber-500/15 px-2 py-0.5 text-[10px] text-amber-200">
                        선택됨: ♪ {teamSongsMap[selectedTeam.id].title}
                      </span>
                    )}
                  </div>

                  {canEditSelectedTeam && (
                    <button
                      type="button"
                      onClick={() => handleShuffleRecommendedSongs(selectedBranding.conceptId)}
                      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border border-pink-400/60 bg-pink-500/15 px-3 py-1 text-[11px] font-black text-pink-100 transition hover:bg-pink-500/30"
                    >
                      <Shuffle className="h-3.5 w-3.5" />
                      <span>🎲 리롤</span>
                    </button>
                  )}
                </div>

                {/* Curated 3-Song Interactive Grid (+ Reroll!) */}
                <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  {(() => {
                    const currentSong = teamSongsMap[selectedTeam.id];
                    const list = recommendedSongs.slice(0, 3);
                    return list.map((song) => {
                      const isChosen = currentSong?.id === song.id;
                      const isPlayingThis = previewSongId === song.id;
                      const isConceptFit = song.conceptId === selectedBranding.conceptId;
                      return (
                        <div
                          key={song.id}
                          onClick={() => canEditSelectedTeam && selectTeamDebutSong(selectedTeam.id, song)}
                          className={`flex items-center justify-between gap-2 rounded-xl border-2 px-3 py-2.5 transition ${
                            canEditSelectedTeam ? 'cursor-pointer' : 'cursor-default'
                          } ${
                            isChosen
                              ? 'border-pink-400 bg-pink-500/15 shadow-[0_0_16px_rgba(244,114,182,0.22)]'
                              : 'border-slate-700/80 bg-[#0e1424] hover:border-slate-500'
                          }`}
                        >
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center gap-1.5">
                              <span className="truncate text-xs font-black text-white">
                                ♪ {song.title}
                              </span>
                              {isConceptFit && (
                                <span className="shrink-0 rounded bg-emerald-500/20 px-1 py-0.5 text-[9px] font-black text-emerald-300">
                                  찰떡
                                </span>
                              )}
                            </div>
                            <div className="mt-0.5 truncate text-[10px] font-semibold text-slate-400">
                              {song.mood} · {song.bpm} BPM
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              toggleDebutSongPreview(song, selectedBranding.conceptId);
                            }}
                            className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full border transition ${
                              isPlayingThis
                                ? 'border-pink-300 bg-pink-500 text-white shadow'
                                : 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/30'
                            }`}
                            title={isPlayingThis ? '미리듣기 정지' : '타이틀곡 미리듣기'}
                          >
                            {isPlayingThis ? (
                              <Square className="h-3 w-3 fill-current" />
                            ) : (
                              <Play className="h-3.5 w-3.5 fill-current" />
                            )}
                          </button>
                        </div>
                      );
                    });
                  })()}
                </div>
                {/* 2-2: Secret Mission Achievement Pill (when missionsEnabled === true) */}
                {selectedMissionEval && (
                  <div
                    className={`mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-xs ${
                      selectedMissionEval.done
                        ? 'border-amber-400/70 bg-amber-500/15 text-amber-100'
                        : 'border-slate-700 bg-slate-900/80 text-slate-300'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 font-black">
                      <Target className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                      <span className="break-keep">
                        비밀 미션: {selectedMissionEval.icon} {selectedMissionEval.title}
                      </span>
                      <span className="hidden text-[10px] font-semibold opacity-80 sm:inline">
                        ({selectedMissionEval.desc})
                      </span>
                    </div>
                    <span
                      className={`shrink-0 rounded-lg px-2 py-0.5 text-[10px] font-black ${
                        selectedMissionEval.done
                          ? 'bg-amber-400 text-slate-950'
                          : 'bg-slate-800 text-slate-400'
                      }`}
                    >
                      {selectedMissionEval.done
                        ? `✅ +${selectedMissionEval.bonusPts}점`
                        : `진행 ${selectedMissionEval.progress}`}
                    </span>
                  </div>
                )}

                {/* Quick Step-1 Footer Navigation */}
                <div className="mt-3 flex items-center justify-end gap-2 border-t border-slate-800 pt-2.5">
                  <button
                    type="button"
                    onClick={() => setDebutStep('stage')}
                    className="rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 px-4 py-2 text-xs font-black text-slate-950 shadow hover:brightness-110"
                  >
                    다음: 2️⃣ 파트 · 앵콜 공약 →
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              DEBUT SUB-STEP 2: PART ALLOCATION + ENCORE PLEDGE + PIXEL SQUAD
             =============================================================== */}
          {debutStep === 'stage' && (
            <div className="space-y-3">
              {/* 1-1 PART ALLOCATION & 3-2 1ST PLACE ENCORE PLEDGE STUDIO */}
              <div className="grid grid-cols-1 gap-3 rounded-2xl border border-violet-500/40 bg-[#12182b] p-3.5 sm:gap-4 sm:px-5 sm:py-4 lg:grid-cols-12">
                {/* 1-1: 4 Highlight Parts */}
                <div className="space-y-2.5 lg:col-span-7">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5 text-xs font-black text-violet-300">
                      <span>🎯 파트 배분 (무대 센터 · 보너스 확률 반영!)</span>
                      <span className="rounded-full border border-emerald-400/50 bg-emerald-500/15 px-2 py-0.5 text-[10px] text-emerald-200">
                        S등급 {selectedPartEval.sCount}/4 · 보너스확률 +
                        {Math.round((selectedPartEval.bonusChanceBoost || 0) * 100)}%
                      </span>
                    </div>
                    {canEditSelectedTeam && (
                      <button
                        type="button"
                        onClick={() => handleAutoParts(selectedTeam.id)}
                        className="rounded-lg border border-violet-400/50 bg-violet-500/15 px-2.5 py-1 text-[10px] font-black text-violet-200 hover:bg-violet-500/30"
                      >
                        ✨ 자동 최적 배정
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-2">
                    {PART_SLOTS.map((slot) => {
                      const assignedId = teamPartsMap[selectedTeam.id]?.[slot.key] || '';
                      const gradeInfo = selectedPartEval.grades?.[slot.key];
                      const gradeColor =
                        gradeInfo?.grade === 'S'
                          ? 'bg-amber-400 text-slate-950'
                          : gradeInfo?.grade === 'A'
                            ? 'bg-cyan-400 text-slate-950'
                            : 'bg-slate-700 text-slate-200';
                      return (
                        <div
                          key={slot.key}
                          className="rounded-xl border border-slate-700/80 bg-[#0e1424] p-2"
                        >
                          <div className="mb-1 flex items-center justify-between gap-1">
                            <span className="text-[11px] font-black text-white">{slot.label}</span>
                            {gradeInfo && (
                              <span
                                className={`rounded px-1.5 py-0.5 text-[9px] font-black ${gradeColor}`}
                              >
                                {gradeInfo.grade} · {gradeInfo.score}
                              </span>
                            )}
                          </div>
                          <select
                            disabled={!canEditSelectedTeam}
                            value={assignedId}
                            onChange={(e) =>
                              updateTeamPart(selectedTeam.id, slot.key, e.target.value)
                            }
                            className="w-full rounded-lg border border-slate-600 bg-slate-900 px-2 py-1 text-[11px] font-black text-cyan-200 outline-none disabled:opacity-55"
                          >
                            {(selectedTeam.roster || []).map((id) => {
                              const m = IDOL_MAP[id];
                              return m ? (
                                <option key={id} value={id}>
                                  {m.name} ({m.group})
                                </option>
                              ) : null;
                            })}
                          </select>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 3-2: 1st Place Music Show Encore Pledge Selector */}
                <div className="flex flex-col justify-between space-y-2 border-t border-slate-800 pt-2.5 lg:col-span-5 lg:border-l lg:border-t-0 lg:pl-4 lg:pt-0">
                  <div className="text-xs font-black text-amber-300">
                    🎤 음방 1위 앵콜 공약 선택 (3종)
                  </div>
                  <div className="space-y-1.5">
                    {ENCORE_PLEDGES.map((pl) => {
                      const active =
                        (teamEncoreMap[selectedTeam.id] || 'bow') === pl.id;
                      return (
                        <button
                          key={pl.id}
                          type="button"
                          disabled={!canEditSelectedTeam}
                          onClick={() =>
                            canEditSelectedTeam &&
                            setTeamEncoreMap((prev) => ({
                              ...prev,
                              [selectedTeam.id]: pl.id
                            }))
                          }
                          className={`flex w-full items-center justify-between gap-2 rounded-xl border-2 px-3 py-2 text-left transition disabled:opacity-55 ${
                            active
                              ? 'border-amber-400 bg-amber-500/15 text-white'
                              : 'border-slate-700 bg-[#0e1424] text-slate-300 hover:border-slate-500'
                          }`}
                        >
                          <div className="min-w-0">
                            <div className="text-xs font-black">
                              {pl.icon} {pl.title}
                            </div>
                            <div className="truncate text-[10px] font-semibold text-slate-400">
                              {pl.desc}
                            </div>
                          </div>
                          {active && (
                            <span className="shrink-0 rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                              선택됨
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* LIVE PIXEL SQUAD DEBUT PREVIEW BAR */}
              <div className="rounded-2xl border border-cyan-500/35 bg-[#12182b] p-3.5 sm:px-5 sm:py-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-1.5 text-xs font-black text-cyan-300">
                    <span>👾 도트 라인업 ({selectedBrandEval.concept.label})</span>
                    {teamSongsMap[selectedTeam.id] && (
                      <span className="whitespace-nowrap rounded-full border border-pink-400/50 bg-pink-500/15 px-2 py-0.5 text-[10px] text-pink-200">
                        ♪ {teamSongsMap[selectedTeam.id].title} ({teamSongsMap[selectedTeam.id].bpm} BPM)
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      toggleDebutSongPreview(
                        teamSongsMap[selectedTeam.id],
                        selectedBranding.conceptId
                      )
                    }
                    className={`inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-1 text-[11px] font-black transition ${
                      previewSongId === teamSongsMap[selectedTeam.id]?.id
                        ? 'border-pink-400 bg-pink-500/25 text-pink-100'
                        : 'border-cyan-400/50 bg-cyan-500/15 text-cyan-200 hover:bg-cyan-500/25'
                    }`}
                  >
                    {previewSongId === teamSongsMap[selectedTeam.id]?.id ? (
                      <>
                        <Square className="h-3 w-3 fill-current" />
                        <span>미리듣기 정지</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-3.5 w-3.5" />
                        <span>데뷔곡 미리듣기</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="mt-3 flex flex-wrap items-end justify-center gap-2 sm:justify-start sm:gap-3">
                  {(selectedTeam.roster || []).map((id) => {
                    const idol = IDOL_MAP[id];
                    return idol ? (
                      <PixelIdolSprite
                        key={id}
                        idol={idol}
                        liveMaster={liveMaster}
                        conceptId={selectedBranding.conceptId}
                        mode="dance"
                        size={(selectedTeam.roster?.length || 0) >= 6 ? 'xs' : 'sm'}
                      />
                    ) : null;
                  })}
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-3">
                  {comebackDrafting && (
                    <button
                      type="button"
                      onClick={handleConfirmDebut}
                      className="flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-violet-500 via-pink-500 to-amber-400 px-5 py-2.5 text-xs font-black text-white shadow-lg hover:brightness-110 sm:w-auto"
                    >
                      <Flame className="h-4 w-4" />
                      <span>🔥 2집 컴백 확정 & 4대 음방 출격!</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setDebutStep('poster')}
                    className="ml-auto flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-xl border border-cyan-400/60 bg-cyan-500/15 px-4 py-2 text-xs font-black text-cyan-200 hover:bg-cyan-500/25 sm:w-auto"
                  >
                    <span>2️⃣ 데뷔 포스터 & PNG 저장 보기 →</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* ===============================================================
              DEBUT SUB-STEP 2: EXPORTABLE KOR 2026 OFFICIAL DEBUT POSTER
             =============================================================== */}
          {debutStep === 'poster' && (
            <div className="space-y-3">
              {/* Compact Poster Export Actions */}
              <div className="grid grid-cols-2 gap-2 sm:flex sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => setDebutStep('branding')}
                  className="hidden items-center gap-1 whitespace-nowrap rounded-xl border border-slate-700 bg-[#141b2e] px-3.5 py-2 text-xs font-extrabold text-slate-300 hover:border-cyan-400 sm:flex"
                >
                  <span>← 1️⃣ 브랜딩 · 도트 수정</span>
                </button>
                <div className="col-span-2 grid grid-cols-2 gap-2 sm:flex sm:items-center">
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

              {/* EXPORTABLE KOR 2026 OFFICIAL DEBUT POSTER */}
              <div
                ref={posterRef}
                className={`overflow-hidden rounded-2xl border-2 p-4 shadow-[0_24px_70px_rgba(0,0,0,0.8)] sm:rounded-3xl sm:p-8 ${theme.cardClass}`}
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
                    {teamSongsMap[selectedTeam.id] && (
                      <> · 타이틀곡 ♪ {teamSongsMap[selectedTeam.id].title}</>
                    )}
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
              className={`mt-5 flex items-center justify-between border-t pt-3 text-[10px] font-extrabold tracking-widest sm:mt-6 sm:text-[11px] ${theme.footerText}`}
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
        </div>
      )}

      {/* ===================================================================
          TAB 2: 📺 4대 음악방송 픽셀 라이브 배틀 + 1-2 스페셜 스케줄 + 1-3 시즌 2 컴백!
         =================================================================== */}
      {activeTab === 'battle' && debutConfirmed && (
        <div className="space-y-4">
          {/* 1-3: Album Era Switcher & Season 2 Comeback Banner! */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-violet-500/45 bg-gradient-to-r from-[#161a33] via-[#1c1636] to-[#121727] px-4 py-3 shadow-lg">
            <div className="flex flex-wrap items-center gap-2">
              <div className="inline-flex overflow-hidden rounded-xl border border-slate-700 bg-slate-950 p-0.5 text-xs font-black">
                <button
                  type="button"
                  onClick={() => setAlbumEra(1)}
                  className={`rounded-lg px-3 py-1 transition ${
                    albumEra === 1
                      ? 'bg-cyan-400 text-slate-950'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  💿 1집 데뷔 활동 ({Object.keys(allShowResultsMap).filter((k) => k.startsWith('s1_')).length}/4)
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (
                      albumEra === 1 &&
                      Object.keys(allShowResultsMap).filter((k) => k.startsWith('s2_')).length === 0
                    ) {
                      handleStartSeason2Comeback();
                    } else {
                      setAlbumEra(2);
                    }
                  }}
                  className={`rounded-lg px-3 py-1 transition ${
                    albumEra === 2
                      ? 'bg-gradient-to-r from-pink-500 to-violet-500 text-white'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  🔥 2집 컴백 활동 ({Object.keys(allShowResultsMap).filter((k) => k.startsWith('s2_')).length}/4)
                </button>
              </div>
              <span className="text-[11px] font-bold text-slate-300">
                1집+2집 누적 관왕이 연말 대상(DAESANG)에 합산됩니다!
              </span>
            </div>

            {albumEra === 1 &&
              Object.keys(allShowResultsMap).filter((k) => k.startsWith('s1_')).length >= 1 && (
                <button
                  type="button"
                  onClick={handleStartSeason2Comeback}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-violet-500 via-pink-500 to-amber-400 px-3.5 py-2 text-xs font-black text-white shadow-lg transition hover:scale-[1.02]"
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>🔥 시즌 2 컴백! (새 콘셉트·신곡)</span>
                </button>
              )}
          </div>

          {/* 1-2: SPECIAL PROMO SCHEDULE PANEL (2 Slots per Album Era!) */}
          <div className="rounded-2xl border border-cyan-500/35 bg-[#12182b]/95 p-3.5 shadow-lg sm:p-4">
            <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-xs font-black text-cyan-300 sm:text-sm">
                <Calendar className="h-4 w-4 text-pink-400" />
                <span>
                  📅 {albumEra}집 스페셜 프로모션 스케줄 (
                  {(eraPromoLogs[albumEra] || []).length}/2 완료)
                </span>
              </div>
              <span className="text-[10px] font-semibold text-slate-400 sm:text-xs">
                음방 시작 전 스케줄을 돌리면 해당 부문 점수가 버프됩니다!
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
              {PROMO_SCHEDULES.map((sched) => {
                const doneItem = (eraPromoLogs[albumEra] || []).find(
                  (x) => x.scheduleId === sched.id
                );
                const maxedOut = (eraPromoLogs[albumEra] || []).length >= 2;
                return (
                  <button
                    key={sched.id}
                    type="button"
                    disabled={Boolean(doneItem) || maxedOut}
                    onClick={() => handleRunPromoSchedule(sched.id)}
                    className={`flex flex-col items-start justify-between gap-1.5 rounded-xl border-2 p-2.5 text-left transition ${
                      doneItem
                        ? 'border-emerald-400/70 bg-emerald-500/15'
                        : maxedOut
                          ? 'border-slate-800 bg-slate-950/60 opacity-45'
                          : 'border-slate-700/80 bg-[#171f34] hover:border-cyan-400 hover:bg-[#1c2640]'
                    }`}
                  >
                    <div className="flex w-full flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <span className="break-keep text-[11.5px] font-black leading-snug text-white sm:text-xs">
                        {sched.icon} {sched.title}
                      </span>
                      {doneItem ? (
                        <span className="w-fit shrink-0 whitespace-nowrap rounded bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950">
                          {doneItem.grade}등급!
                        </span>
                      ) : (
                        <span className="w-fit shrink-0 whitespace-nowrap rounded bg-cyan-500/20 px-1.5 py-0.5 text-[9px] font-black text-cyan-200">
                          {sched.buffLabel}
                        </span>
                      )}
                    </div>
                    <div className="break-keep text-[10px] font-medium leading-snug text-slate-400">
                      {doneItem ? `✨ ${doneItem.aceName} 활약 완료!` : sched.subtitle}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <MusicShowStage
            teams={teams}
            brandingMap={brandingMap}
            teamTracksMap={teamTracksMap}
            teamSongsMap={teamSongsMap}
            teamPartsMap={teamPartsMap}
            partFitMap={partFitMap}
            teamEncoreMap={teamEncoreMap}
            promoBuffsMap={eraPromoBuffs[albumEra] || {}}
            missionBonusMap={missionBonusMap}
            albumEra={albumEra}
            votes={votes}
            liveMaster={liveMaster}
            showResultsMap={currentEraShowResults}
            onSaveShowResult={handleShowComplete}
          />
        </div>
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
                        <div className="min-w-0">
                          <div className="break-keep text-sm font-black text-white">
                            {gName}{' '}
                            <span className="whitespace-nowrap text-xs font-semibold text-slate-400">
                              ({t.name})
                            </span>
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
          TAB 5: 🤝 사후 1:1 트레이드 (AI 손익 판단 거절 + 온라인 상대 수락/거절!)
         =================================================================== */}
      {activeTab === 'trade' && (
        <div className="rounded-2xl border border-slate-700/80 bg-[#121727]/95 p-4 shadow-2xl sm:rounded-3xl sm:p-6">
          <div className="mb-4">
            <h2 className="text-lg font-black text-white sm:text-xl">
              🤝 1:1 트레이드 센터 (AI 심사 · 거절 가능)
            </h2>
            <p className="mt-1 text-xs font-medium text-slate-400">
              상대 AI 구단은 OVR·시너지·부족 포지션·에이스 가치를 직접 계산해 손해라고 판단하면
              트레이드를 거절합니다. 온라인 멀티에서는 상대 구단이 직접 수락/거절합니다.
            </p>
          </div>

          {/* Incoming Online Trade Proposals (for human opponent!) */}
          {incomingProposals.length > 0 && (
            <div className="mb-4 space-y-2 rounded-2xl border-2 border-amber-400/70 bg-amber-500/10 p-3.5">
              <div className="text-xs font-black text-amber-300">
                📩 도착한 트레이드 제안 ({incomingProposals.length})
              </div>
              {incomingProposals.map((p) => (
                <div
                  key={p.id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/80 px-3 py-2 text-xs"
                >
                  <span className="font-black text-white">{p.label}</span>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleRespondPendingTrade(p, true)}
                      className="whitespace-nowrap rounded-lg bg-emerald-400 px-3 py-1.5 text-xs font-black text-slate-950 hover:brightness-110"
                    >
                      ✅ 수락
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRespondPendingTrade(p, false)}
                      className="whitespace-nowrap rounded-lg border border-rose-400/60 bg-rose-500/20 px-3 py-1.5 text-xs font-black text-rose-200 hover:bg-rose-500/30"
                    >
                      ❌ 거절
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Outgoing Online Trade Proposals */}
          {outgoingProposals.length > 0 && (
            <div className="mb-4 space-y-1.5 rounded-2xl border border-cyan-400/40 bg-cyan-500/10 p-3 text-xs">
              <div className="font-black text-cyan-300">⏳ 상대 응답 대기 중인 제안</div>
              {outgoingProposals.map((p) => (
                <div key={p.id} className="flex items-center justify-between gap-2 text-slate-200">
                  <span className="truncate font-bold">{p.label}</span>
                  <button
                    type="button"
                    onClick={() => handleRespondPendingTrade(p, false)}
                    className="shrink-0 whitespace-nowrap rounded-lg bg-slate-800 px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:text-rose-300"
                  >
                    제안 취소
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* Accept / Reject / Pending Feedback Banner */}
          {tradeFeedback && (
            <div
              className={`mb-4 rounded-xl border-2 px-4 py-3 text-xs font-black leading-relaxed ${
                tradeFeedback.type === 'reject'
                  ? 'border-rose-400/70 bg-rose-500/15 text-rose-100'
                  : tradeFeedback.type === 'pending'
                    ? 'border-cyan-400/70 bg-cyan-500/15 text-cyan-100'
                    : 'border-emerald-400/70 bg-emerald-500/15 text-emerald-100'
              }`}
            >
              {tradeFeedback.text}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:gap-5 lg:grid-cols-11">
            {/* My Team (Team A) */}
            <div className="space-y-2.5 rounded-2xl border border-cyan-500/40 bg-[#171f34] p-3.5 sm:p-4 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="whitespace-nowrap text-xs font-black text-cyan-300">
                  내 구단 (보낼 멤버)
                </span>
                <select
                  value={tradeTeamA}
                  onChange={(e) => {
                    setTradeTeamA(e.target.value);
                    setTradeMemberA('');
                    setTradeFeedback(null);
                  }}
                  className="max-w-[175px] truncate rounded-lg border border-slate-600 bg-slate-900 px-2.5 py-1.5 text-xs font-black text-white outline-none"
                >
                  {teams
                    .filter((t) => !t.isAi && (!isOnline || t.ownerUid === currentUid))
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid max-h-60 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:max-h-72 sm:gap-2">
                {(tradeTeamAObj?.roster || []).map((id) => {
                  const m = IDOL_MAP[id];
                  if (!m) return null;
                  const active = tradeMemberA === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setTradeMemberA(id);
                        setTradeFeedback(null);
                      }}
                      className={`rounded-xl border p-2 text-left transition sm:p-2.5 ${
                        active
                          ? 'border-cyan-400 bg-cyan-500/20 text-white'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="truncate text-xs font-black">{m.name}</div>
                      <div className="truncate text-[10px] font-semibold text-slate-400">
                        {m.group} · OVR {m.ovr}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="hidden flex-col items-center justify-center gap-2 lg:col-span-1 lg:flex">
              <button
                type="button"
                disabled={
                  !tradeMemberA || !tradeMemberB || !tradeTeamA || !tradeTeamB || tradeTeamA === tradeTeamB
                }
                onClick={handleProposeTrade}
                className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-r from-cyan-400 to-pink-400 text-slate-950 shadow-lg transition hover:scale-105 disabled:cursor-not-allowed disabled:opacity-35"
                title="트레이드 제안 보내기"
              >
                <ArrowLeftRight className="h-6 w-6" />
              </button>
              <span className="text-[11px] font-black text-slate-400">OFFER</span>
            </div>

            {/* Opponent Team (Team B) */}
            <div className="space-y-2.5 rounded-2xl border border-pink-500/40 bg-[#171f34] p-3.5 sm:p-4 lg:col-span-5">
              <div className="flex items-center justify-between gap-2">
                <span className="whitespace-nowrap text-xs font-black text-pink-300">
                  상대 구단 (받을 멤버)
                </span>
                <select
                  value={tradeTeamB}
                  onChange={(e) => {
                    setTradeTeamB(e.target.value);
                    setTradeMemberB('');
                    setTradeFeedback(null);
                  }}
                  className="max-w-[175px] truncate rounded-lg border border-slate-600 bg-slate-900 px-2.5 py-1.5 text-xs font-black text-white outline-none"
                >
                  {teams
                    .filter((t) => t.id !== tradeTeamA)
                    .map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} {t.isAi ? '(AI)' : '(유저)'}
                      </option>
                    ))}
                </select>
              </div>

              <div className="grid max-h-60 grid-cols-2 gap-1.5 overflow-y-auto pr-1 sm:max-h-72 sm:gap-2">
                {(tradeTeamBObj?.roster || []).map((id) => {
                  const m = IDOL_MAP[id];
                  if (!m) return null;
                  const active = tradeMemberB === id;
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => {
                        setTradeMemberB(id);
                        setTradeFeedback(null);
                      }}
                      className={`rounded-xl border p-2 text-left transition sm:p-2.5 ${
                        active
                          ? 'border-pink-400 bg-pink-500/20 text-white'
                          : 'border-slate-700 bg-slate-900/70 text-slate-300 hover:border-slate-500'
                      }`}
                    >
                      <div className="truncate text-xs font-black">{m.name}</div>
                      <div className="truncate text-[10px] font-semibold text-slate-400">
                        {m.group} · OVR {m.ovr}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Live AI Trade Fairness Preview + Propose Button */}
          <div className="mt-4 flex flex-col items-center gap-2.5">
            {liveTradeEval && tradeTeamBObj?.isAi && (
              <div className="flex flex-wrap items-center justify-center gap-2 rounded-xl border border-slate-700 bg-slate-950/75 px-3.5 py-2 text-[11px] font-bold">
                <span className="text-slate-300">
                  상대 기준 OVR 차:{' '}
                  <strong className={liveTradeEval.ovrDiff >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                    {liveTradeEval.ovrDiff > 0 ? `+${liveTradeEval.ovrDiff}` : liveTradeEval.ovrDiff}
                  </strong>
                </span>
                <span className="text-slate-600">|</span>
                <span className="text-slate-300">
                  상대 시너지 변화:{' '}
                  <strong className={liveTradeEval.synGain >= 0 ? 'text-emerald-300' : 'text-rose-300'}>
                    {liveTradeEval.synGain > 0 ? `+${liveTradeEval.synGain}` : liveTradeEval.synGain}
                  </strong>
                </span>
                <span className="text-slate-600">|</span>
                <span
                  className={`rounded-md px-2 py-0.5 font-black ${
                    liveTradeEval.accepted
                      ? 'bg-emerald-500/20 text-emerald-300'
                      : 'bg-rose-500/20 text-rose-300'
                  }`}
                >
                  🤖 AI 예상: {liveTradeEval.verdictLabel}
                </span>
              </div>
            )}

            <button
              type="button"
              disabled={
                !tradeMemberA || !tradeMemberB || !tradeTeamA || !tradeTeamB || tradeTeamA === tradeTeamB
              }
              onClick={handleProposeTrade}
              className="flex w-full items-center justify-center gap-2 whitespace-nowrap rounded-2xl bg-gradient-to-r from-cyan-400 to-pink-400 px-8 py-3 text-sm font-black text-slate-950 shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40 sm:w-auto"
            >
              <ArrowLeftRight className="h-4 w-4" />
              <span>
                {tradeTeamBObj?.isAi ? '🤝 AI 구단에 트레이드 제안하기' : '📩 상대 구단에 트레이드 제안'}
              </span>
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
