import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Volume2,
  VolumeX,
  Undo2,
  LayoutGrid,
  Search,
  Send,
  Timer,
  Gavel,
  Sparkles,
  CheckCircle2,
  SkipForward,
  Play,
  Users,
  Star,
  FastForward,
  Lock,
  Eye,
  Trash2,
  ChevronUp,
  AlertCircle
} from 'lucide-react';
import { IDOLS, IDOL_MAP, STAT_META } from '../data/idols';
import { AgencyLogo } from '../data/agencyLogos';
import { evaluateSecretMission } from '../data/seasonContent';
import PhotoCard from '../components/PhotoCard';
import DraftBoardModal from '../components/DraftBoardModal';
import {
  DRAFT_MODES,
  SOLO_FINALE_PASS_CAP,
  assignTeamPositions,
  buildDraftSchedule,
  canTeamDraftIdol,
  chooseAiNomination,
  chooseAiPick,
  computeAiBidTarget,
  computeTeamStats,
  computeTeamSynergies,
  generateMysteryIdolClues,
  getAgencyTierConfig,
  getAgencyTrustInfo,
  getAiDifficultyConfig,
  getAuctionPassLimit,
  getMaxAllowedBid,
  resolveEffectiveAuctionWinner,
  shuffleArray
} from '../utils/draftLogic';
import { sound } from '../utils/sound';

export default function DraftArena({
  gameState,
  liveMaster,
  currentUid,
  isOnline,
  isHost,
  onSyncState,
  onFinishDraft,
  onInspect,
  onExitToLobby
}) {
  const {
    settings,
    teams,
    picks = [],
    stage = 'roulette',
    draftOrder = [],
    roundOrders = [],
    chat = [],
    auction = null
  } = gameState;

  const isAuction = settings.draftMode === 'auction';
  const isBlindAuction = isAuction && Boolean(settings.blindAuction);
  const isMysteryAuction = isAuction && Boolean(settings.mysteryIdolAuction);
  const maxPassLimit = getAuctionPassLimit(settings.rounds);
  const totalSlots = teams.length * settings.rounds;

  // Local UI state
  const [muted, setMuted] = useState(sound.isMuted());
  const [showBoard, setShowBoard] = useState(false);
  const [search, setSearch] = useState('');
  const [genFilter, setGenFilter] = useState('all');
  const [agencyFilter, setAgencyFilter] = useState('all');
  const [groupFilter, setGroupFilter] = useState('all');
  const [onlyWishlist, setOnlyWishlist] = useState(false);
  const [onlyUnpickedGroup, setOnlyUnpickedGroup] = useState(false);
  const [sortBy, setSortBy] = useState('ovr');
  const [selectedCandidateId, setSelectedCandidateId] = useState(null);
  const [flashBanner, setFlashBanner] = useState(null);
  const [mysteryReveal, setMysteryReveal] = useState(null); // Dramatic Unmask Reveal overlay after Mystery Auction sale!
  const [chatInput, setChatInput] = useState('');
  const [timeLeft, setTimeLeft] = useState(settings.pickTimer || 0);

  // 2-1: Wishlist (⭐) & Auto-Queue (persisted during draft)
  const [wishlist, setWishlist] = useState([]);

  // Mobile-optimized view controls (no endless scrolling on phones!)
  const [mobileTab, setMobileTab] = useState('pool'); // 'pool' | 'myteam' | 'clubs'
  const [mobileCols, setMobileCols] = useState(2); // 2 or 3 compact columns on mobile
  const [showMobileAuctionDetails, setShowMobileAuctionDetails] = useState(false);

  // Blind Auction local input
  const [sealedBidInput, setSealedBidInput] = useState(50);

  // Roulette visual animation state
  const [rouletteDisplay, setRouletteDisplay] = useState(teams);
  const [rouletteDone, setRouletteDone] = useState(false);

  const chatContainerRef = useRef(null);
  const prevPickCountRef = useRef(picks.length);

  // Build ordered team array based on draftOrder
  const orderedTeams = useMemo(() => {
    if (!draftOrder.length) return teams;
    const map = teams.reduce((acc, t) => {
      acc[t.id] = t;
      return acc;
    }, {});
    return draftOrder.map((id) => map[id]).filter(Boolean);
  }, [teams, draftOrder]);

  // Schedule for non-auction modes
  const { schedule } = useMemo(() => {
    if (isAuction) return { schedule: [] };
    return buildDraftSchedule(
      orderedTeams.map((t) => t.id),
      settings.rounds,
      settings.draftMode,
      roundOrders
    );
  }, [isAuction, orderedTeams, settings.rounds, settings.draftMode, roundOrders]);

  const currentScheduleSlot = !isAuction ? schedule[picks.length] || null : null;
  const activeTeamId = useMemo(() => {
    if (isAuction) {
      if (auction?.nominatorTeamId) return auction.nominatorTeamId;
      return orderedTeams[0]?.id || null;
    }
    return currentScheduleSlot?.teamId || null;
  }, [isAuction, auction?.nominatorTeamId, orderedTeams, currentScheduleSlot]);

  const activeTeam = useMemo(
    () => teams.find((t) => t.id === activeTeamId) || null,
    [teams, activeTeamId]
  );

  const myTeam = useMemo(
    () =>
      teams.find((t) => !t.isAi && t.ownerUid === currentUid) ||
      teams.find((t) => !t.isAi) ||
      teams[0],
    [teams, currentUid]
  );

  const isMyStandardTurn =
    !isAuction &&
    stage === 'drafting' &&
    activeTeam &&
    !activeTeam.isAi &&
    (!isOnline || activeTeam.ownerUid === currentUid);

  const isAiStandardTurn =
    !isAuction && stage === 'drafting' && activeTeam && activeTeam.isAi && (!isOnline || isHost);

  const isMyNominationTurn =
    isAuction &&
    stage === 'drafting' &&
    settings.auctionSubMode === 'nomination' &&
    !auction?.currentIdolId &&
    activeTeam &&
    !activeTeam.isAi &&
    (!isOnline || activeTeam.ownerUid === currentUid);

  const isAiNominationTurn =
    isAuction &&
    stage === 'drafting' &&
    settings.auctionSubMode === 'nomination' &&
    !auction?.currentIdolId &&
    activeTeam &&
    activeTeam.isAi &&
    (!isOnline || isHost);

  // Drafted idol lookup & picked groups tracker
  const draftedByMap = useMemo(() => {
    const teamLookup = teams.reduce((acc, t) => {
      acc[t.id] = t;
      return acc;
    }, {});
    const map = {};
    picks.forEach((p) => {
      map[p.idolId] = teamLookup[p.teamId] || null;
    });
    return map;
  }, [picks, teams]);

  const pickedGroupsSet = useMemo(() => {
    const s = new Set();
    picks.forEach((p) => {
      const m = IDOL_MAP[p.idolId];
      if (m) s.add(m.group);
    });
    return s;
  }, [picks]);

  // Eligible pool (filtered by selected generations)
  const allEligibleIdols = useMemo(
    () => IDOLS.filter((i) => settings.selectedGens.includes(i.gen)),
    [settings.selectedGens]
  );

  const availableIdols = useMemo(
    () => allEligibleIdols.filter((i) => !draftedByMap[i.id]),
    [allEligibleIdols, draftedByMap]
  );

  // Dynamic Agency & Group filter options (2-3)
  const agencyOptions = useMemo(() => {
    const set = new Set(allEligibleIdols.map((i) => i.agency));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ko'));
  }, [allEligibleIdols]);

  const groupOptions = useMemo(() => {
    const set = new Set(allEligibleIdols.map((i) => i.group));
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ko'));
  }, [allEligibleIdols]);

  const wishlistSet = useMemo(() => new Set(wishlist), [wishlist]);
  const activeWishlistIdols = useMemo(
    () => wishlist.map((id) => IDOL_MAP[id]).filter((m) => m && !draftedByMap[m.id]),
    [wishlist, draftedByMap]
  );

  // Filtered candidate grid
  const filteredCandidates = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = allEligibleIdols.filter((idol) => {
      if (genFilter !== 'all' && idol.gen !== Number(genFilter)) return false;
      if (agencyFilter !== 'all' && idol.agency !== agencyFilter) return false;
      if (groupFilter !== 'all' && idol.group !== groupFilter) return false;
      if (onlyWishlist && !wishlistSet.has(idol.id)) return false;
      if (onlyUnpickedGroup && pickedGroupsSet.has(idol.group)) return false;
      if (!q) return true;
      return (
        idol.name.toLowerCase().includes(q) ||
        idol.group.toLowerCase().includes(q) ||
        idol.song.toLowerCase().includes(q) ||
        idol.agency.toLowerCase().includes(q)
      );
    });

    return [...list].sort((a, b) => {
      const aDrafted = Boolean(draftedByMap[a.id]);
      const bDrafted = Boolean(draftedByMap[b.id]);
      if (aDrafted !== bDrafted) return aDrafted ? 1 : -1;

      if (sortBy === 'group') return a.group.localeCompare(b.group, 'ko');
      if (sortBy === 'ovr') return b.ovr - a.ovr;
      return (b.stats[sortBy] || 0) - (a.stats[sortBy] || 0);
    });
  }, [
    allEligibleIdols,
    genFilter,
    agencyFilter,
    groupFilter,
    onlyWishlist,
    onlyUnpickedGroup,
    wishlistSet,
    pickedGroupsSet,
    search,
    sortBy,
    draftedByMap
  ]);

  // 2-2: My Team Real-Time Balance & Synergies
  const myTeamStats = useMemo(() => computeTeamStats(myTeam?.roster || []), [myTeam]);
  const myTeamSynergies = useMemo(() => computeTeamSynergies(myTeam?.roster || []), [myTeam]);
  const myTeamRoles = useMemo(() => assignTeamPositions(myTeam?.roster || []), [myTeam]);
  const myWeakestHint = useMemo(() => {
    if (!myTeamStats.count) return '첫 픽으로 핵심 센터 또는 메인보컬을 노려보세요!';
    const entries = STAT_META.map((s) => ({ ...s, val: myTeamStats.stats[s.key] }));
    entries.sort((a, b) => a.val - b.val);
    const low = entries[0];
    return `${low.label}(${low.val}) 보강 추천!`;
  }, [myTeamStats]);

  // Wishlist handlers (2-1)
  const toggleWishlist = (idolId) => {
    setWishlist((prev) =>
      prev.includes(idolId) ? prev.filter((id) => id !== idolId) : [...prev, idolId]
    );
  };

  const moveWishlistUp = (idolId) => {
    setWishlist((prev) => {
      const idx = prev.indexOf(idolId);
      if (idx <= 0) return prev;
      const next = [...prev];
      [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
      return next;
    });
  };

  // Trigger flash banner on new pick
  useEffect(() => {
    if (picks.length > prevPickCountRef.current) {
      const latest = picks[picks.length - 1];
      const idol = IDOL_MAP[latest?.idolId];
      const team = teams.find((t) => t.id === latest?.teamId);
      if (idol && team) {
        setFlashBanner({
          idol,
          team,
          round: latest.round,
          price: latest.price,
          key: `${latest.idolId}_${picks.length}`
        });
        const t = setTimeout(() => setFlashBanner(null), 2200);
        prevPickCountRef.current = picks.length;
        return () => clearTimeout(t);
      }
    }
    prevPickCountRef.current = picks.length;
    return undefined;
  }, [picks, teams]);

  // Auto-scroll ONLY inside the chat box (never scroll the outer page/window!)
  useEffect(() => {
    if (chatContainerRef.current) {
      chatContainerRef.current.scrollTop = chatContainerRef.current.scrollHeight;
    }
  }, [chat.length]);

  // =========================================================================
  // 1R ORDER ROULETTE ANIMATION
  // =========================================================================
  useEffect(() => {
    if (stage !== 'roulette') return undefined;
    setRouletteDone(false);
    let tick = 0;
    const maxTicks = 18;

    const timer = setInterval(() => {
      tick += 1;
      if (tick < maxTicks) {
        setRouletteDisplay(shuffleArray(teams));
        sound.playRouletteTick(tick);
      } else {
        clearInterval(timer);
        setRouletteDisplay(orderedTeams);
        setRouletteDone(true);
        sound.playRouletteWin();
      }
    }, 95);

    return () => clearInterval(timer);
  }, [stage, orderedTeams, teams]);

  // =========================================================================
  // CORE PICK COMMIT HELPER (Standard Modes A / B / D)
  // =========================================================================
  const commitStandardPick = (idol, team) => {
    if (!idol || !team) return;
    if (draftedByMap[idol.id]) return;

    const slot = schedule[picks.length];
    const nextTeams = teams.map((t) =>
      t.id === team.id ? { ...t, roster: [...(t.roster || []), idol.id] } : t
    );
    const nextPicks = [
      ...picks,
      {
        pickNumber: picks.length + 1,
        round: slot?.round || 1,
        teamId: team.id,
        idolId: idol.id,
        timestamp: Date.now()
      }
    ];
    const nextChat = [
      ...chat.slice(-50),
      {
        id: `sys_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        system: true,
        text: `[${slot?.round || 1}R #${picks.length + 1}] ${team.name} → ${idol.group} ${idol.name} 지명!`
      }
    ];

    sound.playPick();
    setSelectedCandidateId(null);

    const completed = nextPicks.length >= totalSlots;
    const nextState = {
      ...gameState,
      teams: nextTeams,
      picks: nextPicks,
      chat: nextChat,
      stage: completed ? 'finished' : 'drafting'
    };

    onSyncState(nextState);
    if (completed) {
      setTimeout(() => onFinishDraft(nextState), 700);
    }
  };

  const aiDiffCfg = getAiDifficultyConfig(settings.aiDifficulty);
  const aiDifficulty = aiDiffCfg.id;

  // Anti-Pass-Abuse & Solo Finale state computation
  const activeAuctionTeams = useMemo(
    () =>
      teams.filter(
        (t) =>
          !t.debutFailed &&
          (t.roster?.length || 0) < settings.rounds &&
          (t.budget || 0) >= 10
      ),
    [teams, settings.rounds]
  );

  // When only 1 team still has open slots while all other clubs finished drafting!
  const soloRemainingTeam =
    isAuction && activeAuctionTeams.length === 1 && teams.length > 1
      ? activeAuctionTeams[0]
      : null;

  const getTeamRemainingPasses = (teamId) => {
    const usedPersonal = auction?.passUsedMap?.[teamId] || 0;
    const personalLeft = Math.max(0, maxPassLimit - usedPersonal);
    if (soloRemainingTeam?.id === teamId) {
      const soloUsed = auction?.soloPassesUsed || 0;
      const soloCapLeft = Math.max(0, SOLO_FINALE_PASS_CAP - soloUsed);
      return Math.min(personalLeft, soloCapLeft);
    }
    return personalLeft;
  };

  const myRemainingPasses = myTeam ? getTeamRemainingPasses(myTeam.id) : 0;
  const isMySoloFinale = Boolean(soloRemainingTeam && myTeam && soloRemainingTeam.id === myTeam.id);
  const myTrustInfo = getAgencyTrustInfo(
    myTeam ? auction?.passUsedMap?.[myTeam.id] || 0 : 0,
    maxPassLimit
  );
  // Keep Trust % consistent with accumulated passes (never jump back up to 100% during Solo Finale!)
  const soloTrustCapPct = Math.round((myRemainingPasses / Math.max(1, SOLO_FINALE_PASS_CAP)) * 100);
  const myTrustPct = isMySoloFinale
    ? Math.max(0, Math.min(myTrustInfo.trustPct, soloTrustCapPct))
    : myTrustInfo.trustPct;

  // Live effective auction winner factoring in Agency Trust Preference Penalties!
  const effectiveAuctionLeader = useMemo(() => {
    if (!isAuction || !auction?.currentIdolId) return null;
    const bidMap = isBlindAuction
      ? auction.blindRevealed
        ? auction.sealedBids || {}
        : {}
      : auction.teamBids ||
        (auction.highestBidderId ? { [auction.highestBidderId]: auction.currentBid || 10 } : {});
    return resolveEffectiveAuctionWinner(bidMap, auction.passUsedMap || {}, maxPassLimit);
  }, [
    isAuction,
    isBlindAuction,
    auction?.currentIdolId,
    auction?.blindRevealed,
    auction?.sealedBids,
    auction?.teamBids,
    auction?.highestBidderId,
    auction?.currentBid,
    auction?.passUsedMap,
    maxPassLimit
  ]);

  // Manual "Proceed AI Pick Now" action (user finished browsing during AI turn!)
  const handleProceedAiTurnNow = () => {
    if (isAiStandardTurn && activeTeam) {
      const picked = chooseAiPick(availableIdols, activeTeam, settings.maxSameGroup, {
        difficulty: aiDifficulty,
        allTeams: teams
      });
      if (picked) commitStandardPick(picked, activeTeam);
    } else if (isAiNominationTurn && activeTeam) {
      const nom = chooseAiNomination(availableIdols, activeTeam, settings.maxSameGroup, {
        difficulty: aiDifficulty,
        allTeams: teams
      });
      if (nom) startAuctionLot(nom, activeTeam);
    }
  };

  // =========================================================================
  // CORE AUCTION HELPERS (Mode C: Open Live Auction + Blind Sealed Auction)
  // =========================================================================
  const findNextEligibleNominator = (teamList, orderIds, afterIndex) => {
    for (let offset = 1; offset <= orderIds.length; offset += 1) {
      const idx = (afterIndex + offset) % orderIds.length;
      const t = teamList.find((x) => x.id === orderIds[idx]);
      if (t && (t.roster?.length || 0) < settings.rounds && (t.budget || 0) >= 10) {
        return { teamId: t.id, index: idx };
      }
    }
    return null;
  };

  const startAuctionLot = (idol, nominatorTeam = null) => {
    if (!idol || draftedByMap[idol.id]) return;
    const isDirectNom = settings.auctionSubMode === 'nomination' && nominatorTeam;

    // In Blind Auction, AI teams secretly prepare their sealed bids immediately
    let initialSealedBids = {};
    if (isBlindAuction) {
      teams.forEach((t) => {
        if (!t.isAi) return;
        if ((t.roster?.length || 0) >= settings.rounds) return;
        if (!canTeamDraftIdol(t, idol, settings.maxSameGroup)) return;
        const maxA = getMaxAllowedBid(t, settings.rounds);
        if (maxA < 10) return;
        const target = computeAiBidTarget(idol, t, settings.rounds, {
          difficulty: aiDifficulty,
          allTeams: teams,
          availableIdols,
          isBlind: true,
          isMystery: isMysteryAuction
        });
        const participateRate =
          aiDifficulty === 'hard'
            ? idol.ovr >= 87
              ? 0.96
              : 0.78
            : aiDifficulty === 'easy'
              ? 0.72
              : 0.86;
        // AI either submits a difficulty-scaled sealed bid or passes (0)
        const bidAmt = Math.random() < participateRate ? Math.max(10, Math.min(maxA, target)) : 0;
        initialSealedBids[t.id] = bidAmt;
      });
    }

    const nextAuction = {
      ...(auction || {}),
      currentIdolId: idol.id,
      currentBid: 10,
      highestBidderId: !isBlindAuction && isDirectNom ? nominatorTeam.id : null,
      teamBids: !isBlindAuction && isDirectNom ? { [nominatorTeam.id]: 10 } : {},
      passedTeamIds: [],
      bidHistory:
        !isBlindAuction && isDirectNom
          ? [{ teamId: nominatorTeam.id, teamName: nominatorTeam.name, amount: 10, time: Date.now() }]
          : [],
      sealedBids: initialSealedBids,
      blindRevealed: false,
      countdown: isBlindAuction ? Math.max(15, settings.pickTimer || 20) : 10,
      nominationCount: (auction?.nominationCount || 0) + 1
    };

    const msg = isMysteryAuction
      ? isBlindAuction
        ? `❓🕵️ [미스터리 비밀 입찰 #${(auction?.nominationCount || 0) + 1}] 정체 불명의 아이돌 등장! 3가지 단서만 보고 비공개 입찰하세요!`
        : `❓ [미스터리 매물 #${(auction?.nominationCount || 0) + 1}] 정체 불명의 아이돌 등장! 3가지 단서를 보고 추리 입찰하세요! (시작가 10P)`
      : isBlindAuction
        ? `🕵️ [비밀 입찰 개시] ${idol.group} ${idol.name} — 모든 구단이 비공개 금액을 제출하세요!`
        : isDirectNom
          ? `📢 ${nominatorTeam.name} 호명: ${idol.group} ${idol.name} (시작가 10P 입찰 개시!)`
          : `🎲 랜덤 매물 등장: ${idol.group} ${idol.name} (시작가 10P)`;

    sound.playBid();
    setSelectedCandidateId(null);
    setSealedBidInput(Math.min(100, getMaxAllowedBid(myTeam, settings.rounds) || 10));
    onSyncState({
      ...gameState,
      auction: nextAuction,
      chat: [...chat.slice(-50), { id: `auc_${Date.now()}`, system: true, text: msg }]
    });
  };

  // Open Auction Bid (tracks per-team bids so Agency Trust Preference Penalty can evaluate live!)
  const placeAuctionBid = (team, increment) => {
    if (!auction?.currentIdolId || !team || isBlindAuction) return;
    if ((team.roster?.length || 0) >= settings.rounds) return;
    const idol = IDOL_MAP[auction.currentIdolId];
    if (!isMysteryAuction && !canTeamDraftIdol(team, idol, settings.maxSameGroup)) return;

    const currentTeamBids =
      auction.teamBids ||
      (auction.highestBidderId ? { [auction.highestBidderId]: auction.currentBid || 10 } : {});
    const currentEffective = resolveEffectiveAuctionWinner(
      currentTeamBids,
      auction.passUsedMap || {},
      maxPassLimit
    );

    const nextBid = auction.highestBidderId ? auction.currentBid + increment : increment;
    const maxAllowed = getMaxAllowedBid(team, settings.rounds);
    if (nextBid > maxAllowed) return;
    // Allow a club to raise its own bid if it is currently LOSING the idol's preference due to low trust!
    if (auction.highestBidderId === team.id && currentEffective.winnerId === team.id) return;

    const nextTeamBids = { ...currentTeamBids, [team.id]: nextBid };
    const nextEffective = resolveEffectiveAuctionWinner(
      nextTeamBids,
      auction.passUsedMap || {},
      maxPassLimit
    );
    const teamTrust = getAgencyTrustInfo(auction.passUsedMap?.[team.id] || 0, maxPassLimit);

    sound.playBid();
    onSyncState({
      ...gameState,
      auction: {
        ...auction,
        currentBid: nextBid,
        highestBidderId: team.id,
        teamBids: nextTeamBids,
        passedTeamIds: (auction.passedTeamIds || []).filter((id) => id !== team.id),
        bidHistory: [
          { teamId: team.id, teamName: team.name, amount: nextBid, time: Date.now() },
          ...(auction.bidHistory || []).slice(0, 14)
        ],
        countdown: Math.max(6, auction.countdown)
      },
      chat: [
        ...chat.slice(-50),
        {
          id: `bid_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          system: true,
          text:
            teamTrust.penaltyP >= 20 && nextEffective.winnerId !== team.id
              ? `🔨 ${team.name} ${nextBid}P 입찰! (⚠️ 신뢰도 -${teamTrust.penaltyP}P로 타사 선호 우세)`
              : `🔨 ${team.name} ${nextBid}P 입찰!`
        }
      ]
    });
  };

  // Blind Auction Sealed Bid Submit (1-4)
  const submitBlindBid = (team, amount) => {
    if (!auction?.currentIdolId || !team || !isBlindAuction || auction.blindRevealed) return;
    const idol = IDOL_MAP[auction.currentIdolId];
    const maxAllowed = getMaxAllowedBid(team, settings.rounds);
    const cleanAmt =
      amount <= 0 || (!isMysteryAuction && !canTeamDraftIdol(team, idol, settings.maxSameGroup))
        ? 0
        : Math.max(10, Math.min(maxAllowed, Math.round(amount / 10) * 10));

    const nextSealed = { ...(auction.sealedBids || {}), [team.id]: cleanAmt };
    sound.playBid();

    // Check if ALL eligible teams have submitted their sealed bids -> reveal immediately!
    const eligibleIds = teams
      .filter(
        (t) =>
          !t.debutFailed &&
          (t.roster?.length || 0) < settings.rounds &&
          getMaxAllowedBid(t, settings.rounds) >= 10 &&
          (isMysteryAuction || canTeamDraftIdol(t, idol, settings.maxSameGroup))
      )
      .map((t) => t.id);

    const allSubmitted = eligibleIds.every((id) => nextSealed[id] !== undefined);

    if (allSubmitted) {
      revealAndSettleBlindAuction(nextSealed);
    } else {
      onSyncState({
        ...gameState,
        auction: {
          ...auction,
          sealedBids: nextSealed
        }
      });
    }
  };

  const revealAndSettleBlindAuction = (
    sealedMap,
    passUsedOverride = null,
    soloPassesOverride = null
  ) => {
    const activePassMap = passUsedOverride ?? auction.passUsedMap ?? {};
    const resolved = resolveEffectiveAuctionWinner(sealedMap, activePassMap, maxPassLimit);

    const summaryText = resolved.ranked.length
      ? resolved.ranked
          .map((e) => {
            const name = teams.find((t) => t.id === e.teamId)?.name || '';
            return e.penaltyP >= 20
              ? `${name}:${e.nominal}P(체감${e.effective}P)`
              : `${name}:${e.nominal}P`;
          })
          .join(' / ')
      : '전원 패스';

    const upsetMsg =
      resolved.wasTrustUpset && resolved.winnerId
        ? `💔 [소속사 선호도 역전!] ${
            teams.find((t) => t.id === resolved.topNominalId)?.name || ''
          }(${resolved.topNominal}P)보다 ${resolved.gapP}P 낮았지만 신뢰도 우위로 ${
            teams.find((t) => t.id === resolved.winnerId)?.name || ''
          }(${resolved.winnerNominal}P) 선택!`
        : null;

    onSyncState({
      ...gameState,
      auction: {
        ...auction,
        sealedBids: sealedMap,
        passUsedMap: activePassMap,
        soloPassesUsed: soloPassesOverride ?? auction.soloPassesUsed ?? 0,
        blindRevealed: true,
        highestBidderId: resolved.winnerId || null,
        currentBid: resolved.winnerNominal || 10,
        trustUpsetInfo: resolved.wasTrustUpset ? resolved : null,
        countdown: 3
      },
      chat: [
        ...chat.slice(-50),
        {
          id: `rev_${Date.now()}`,
          system: true,
          text: `🔓 비밀 입찰 일괄 공개! (${summaryText})`
        },
        ...(upsetMsg
          ? [{ id: `upset_${Date.now()}`, system: true, text: upsetMsg }]
          : [])
      ]
    });
  };

  const passAuctionLot = (team) => {
    if (!auction?.currentIdolId || !team) return;
    if (auction.highestBidderId === team.id) return;

    const remPasses = getTeamRemainingPasses(team.id);
    if (remPasses <= 0) return; // Pass quota exhausted — cannot infinitely skip!

    const nextPassUsedMap = {
      ...(auction.passUsedMap || {}),
      [team.id]: (auction.passUsedMap?.[team.id] || 0) + 1
    };
    const nextSoloPassesUsed =
      soloRemainingTeam?.id === team.id
        ? (auction.soloPassesUsed || 0) + 1
        : auction.soloPassesUsed || 0;

    const nextRem = Math.max(0, remPasses - 1);
    const nextTrustInfo = getAgencyTrustInfo(nextPassUsedMap[team.id], maxPassLimit);
    const trustChatMsg = {
      id: `trust_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      system: true,
      text:
        nextRem <= 0
          ? `💔 [신뢰도 바닥!] ${team.name} 패스! (${nextTrustInfo.shortRule} · 남은 기회 0회)`
          : `📉 [신뢰도 하락] ${team.name} 패스! 선호도 ${nextTrustInfo.tierLabel}(-${nextTrustInfo.penaltyP}P · ${nextTrustInfo.shortRule})`
    };

    if (isBlindAuction) {
      // Track pass usage alongside 0P sealed bid
      const nextSealed = { ...(auction.sealedBids || {}), [team.id]: 0 };
      const idol = IDOL_MAP[auction.currentIdolId];
      const eligibleIds = teams
        .filter(
          (t) =>
            !t.debutFailed &&
            (t.roster?.length || 0) < settings.rounds &&
            getMaxAllowedBid(t, settings.rounds) >= 10 &&
            (isMysteryAuction || canTeamDraftIdol(t, idol, settings.maxSameGroup))
        )
        .map((t) => t.id);
      const allSubmitted = eligibleIds.every((id) => nextSealed[id] !== undefined);
      if (allSubmitted) {
        revealAndSettleBlindAuction(nextSealed, nextPassUsedMap, nextSoloPassesUsed);
      } else {
        onSyncState({
          ...gameState,
          auction: {
            ...auction,
            sealedBids: nextSealed,
            passUsedMap: nextPassUsedMap,
            soloPassesUsed: nextSoloPassesUsed
          },
          chat: [...chat.slice(-50), trustChatMsg]
        });
      }
      return;
    }

    const passed = new Set(auction.passedTeamIds || []);
    passed.add(team.id);
    onSyncState({
      ...gameState,
      auction: {
        ...auction,
        passedTeamIds: Array.from(passed),
        passUsedMap: nextPassUsedMap,
        soloPassesUsed: nextSoloPassesUsed
      },
      chat: [...chat.slice(-50), trustChatMsg]
    });
  };

  const settleAuctionLot = () => {
    if (!auction?.currentIdolId) return;
    const idol = IDOL_MAP[auction.currentIdolId];

    // Resolve TRUE winner factoring in Idol Agency-Trust Preference Penalties!
    const bidMapForSettle = isBlindAuction
      ? auction.sealedBids || {}
      : auction.teamBids ||
        (auction.highestBidderId ? { [auction.highestBidderId]: auction.currentBid || 10 } : {});
    const resolved = resolveEffectiveAuctionWinner(
      bidMapForSettle,
      auction.passUsedMap || {},
      maxPassLimit
    );
    const winner = resolved.winnerId ? teams.find((t) => t.id === resolved.winnerId) : null;
    const upsetLoser = resolved.wasTrustUpset
      ? teams.find((t) => t.id === resolved.topNominalId)
      : null;

    let nextTeams = teams;
    let nextPicks = picks;
    let logMsg = '';
    const nextPassUsedMap = { ...(auction.passUsedMap || {}) };
    let nextSoloPassesUsed = auction.soloPassesUsed || 0;
    let nextUnsoldCount = auction.unsoldCount || 0;

    if (winner && idol) {
      const price = resolved.winnerNominal || auction.currentBid || 10;
      nextTeams = teams.map((t) =>
        t.id === winner.id
          ? {
              ...t,
              roster: [...(t.roster || []), idol.id],
              budget: Math.max(0, (t.budget || 0) - price)
            }
          : t
      );
      nextPicks = [
        ...picks,
        {
          pickNumber: picks.length + 1,
          round: Math.min(settings.rounds, (winner.roster?.length || 0) + 1),
          teamId: winner.id,
          idolId: idol.id,
          price,
          timestamp: Date.now()
        }
      ];
      if (resolved.wasTrustUpset && upsetLoser) {
        logMsg = isMysteryAuction
          ? `💔🎭 [신뢰도 역전 · 정체 공개!] ${upsetLoser.name}(${resolved.topNominal}P)의 신뢰도 하락으로 ${idol.group} ${idol.name}(OVR ${idol.ovr})이(가) ${winner.name}(${price}P)을 선택했습니다!`
          : `💔 [신뢰도 역전!] ${upsetLoser.name}(${resolved.topNominal}P)보다 ${resolved.gapP}P 낮았지만 신뢰도 우위로 ${idol.name}이(가) ${winner.name}(${price}P)을 선택!`;
      } else {
        logMsg = isMysteryAuction
          ? `🎭 정체 공개!! ${winner.name} (${price}P 낙찰) → ${idol.group} ${idol.name} (OVR ${idol.ovr})!`
          : `🎉 낙찰! ${winner.name} → ${idol.group} ${idol.name} (${price}P)`;
      }
      sound.playSold();

      // Trigger dramatic Mystery Unmask Reveal card!
      if (isMysteryAuction) {
        const reaction =
          idol.ovr >= 91 && price <= 220
            ? '💎 초대박 꿀매물!!'
            : idol.ovr >= 90
              ? '🔥 S급 에이스 적중!!'
              : price >= 250 && idol.ovr <= 85
                ? '😅 과소비 주의?!'
                : '✨ 미스터리 영입 완료!';
        setMysteryReveal({
          key: Date.now(),
          idol,
          team: winner,
          price,
          reaction
        });
        setTimeout(() => setMysteryReveal(null), 2800);
      }
    } else {
      nextUnsoldCount += 1;
      // Anti-pass-abuse: if a solo remaining team let a lot expire without bidding (or exceeded solo cap), mark DEBUT FAILED!
      if (soloRemainingTeam) {
        const alreadyPassedThisLot = (auction.passedTeamIds || []).includes(soloRemainingTeam.id);
        if (!alreadyPassedThisLot) {
          nextPassUsedMap[soloRemainingTeam.id] = (nextPassUsedMap[soloRemainingTeam.id] || 0) + 1;
          nextSoloPassesUsed += 1;
        }
        const remainingPersonal = maxPassLimit - (nextPassUsedMap[soloRemainingTeam.id] || 0);
        const remainingSolo = SOLO_FINALE_PASS_CAP - nextSoloPassesUsed;
        const exhausted = remainingPersonal < 0 || remainingSolo < 0 || (!alreadyPassedThisLot && (remainingPersonal <= 0 || remainingSolo <= 0));

        if (exhausted) {
          nextTeams = teams.map((t) =>
            t.id === soloRemainingTeam.id
              ? {
                  ...t,
                  debutFailed: true,
                  failReason:
                    '잦은 패스로 소속사에 대한 아이돌들의 신뢰·선호도가 바닥나 보이콧으로 데뷔가 무산되었습니다!'
                }
              : t
          );
          logMsg = `💔 [소속사 신뢰도 붕괴 · 데뷔 무산!] ${soloRemainingTeam.name} 구단에 대한 아이돌 선호도가 바닥나 최종 데뷔에 실패했습니다!`;
          sound.playUndo();
        } else {
          const leftCnt = Math.max(0, Math.min(remainingPersonal, remainingSolo));
          logMsg = isMysteryAuction
            ? `📉 유찰: 미스터리 매물 입찰 없음 · 소속사 신뢰도 하락 (단독 남은 기회 ${leftCnt}회)`
            : `📉 유찰: ${idol?.name || '후보'} 입찰 없음 · 소속사 신뢰도 하락 (단독 남은 기회 ${leftCnt}회)`;
        }
      } else {
        logMsg = isMysteryAuction
          ? `⏭️ 유찰: 미스터리 매물 입찰 없음 (다음 매물로 이동)`
          : `⏭️ 유찰: ${idol?.name || '후보'} 입찰 없음 (다음 매물로 이동)`;
      }
    }

    // Global unsold safety cap (prevents infinite stalled rooms)
    const maxGlobalUnsold = Math.max(6, teams.length * 2 + 2);
    if (nextUnsoldCount >= maxGlobalUnsold) {
      nextTeams = nextTeams.map((t) =>
        (t.roster?.length || 0) < settings.rounds
          ? {
              ...t,
              debutFailed: true,
              failReason: '연속 유찰 마감으로 최종 데뷔 라인업 결성 실패!'
            }
          : t
      );
    }

    const orderIds = orderedTeams.map((t) => t.id);
    const currentNomIdx = orderIds.indexOf(auction.nominatorTeamId);
    const nextNom = findNextEligibleNominator(
      nextTeams.filter((t) => !t.debutFailed),
      orderIds,
      currentNomIdx >= 0 ? currentNomIdx : 0
    );

    const allFull =
      nextTeams.every(
        (t) => t.debutFailed || (t.roster?.length || 0) >= settings.rounds || (t.budget || 0) < 10
      ) ||
      nextPicks.length >= totalSlots ||
      !nextNom;

    // If auction ends while any team still ran out of budget (<10P) before completing roster, flag them cleanly
    const finalizedTeams = allFull
      ? nextTeams.map((t) =>
          !t.debutFailed && (t.roster?.length || 0) < settings.rounds
            ? {
                ...t,
                debutFailed: true,
                failReason: '예산 또는 기회 부족으로 최종 데뷔 라인업을 채우지 못했습니다.'
              }
            : t
        )
      : nextTeams;

    const nextState = {
      ...gameState,
      teams: finalizedTeams,
      picks: nextPicks,
      stage: allFull ? 'finished' : 'drafting',
      auction: allFull
        ? null
        : {
            currentIdolId: null,
            currentBid: 10,
            highestBidderId: null,
            teamBids: {},
            trustUpsetInfo: null,
            passedTeamIds: [],
            passUsedMap: nextPassUsedMap,
            soloPassesUsed: nextSoloPassesUsed,
            unsoldCount: nextUnsoldCount,
            bidHistory: [],
            sealedBids: {},
            blindRevealed: false,
            countdown: 10,
            nominatorTeamId: nextNom.teamId,
            nominationCount: auction.nominationCount || 0
          },
      chat: [...chat.slice(-50), { id: `sold_${Date.now()}`, system: true, text: logMsg }]
    };

    onSyncState(nextState);
    if (allFull) {
      setTimeout(() => onFinishDraft(nextState), 700);
    }
  };

  // =========================================================================
  // STANDARD DRAFT TIMER: AI USES FULL PICK TIMER SO USER CAN SCOUT + WISHLIST!
  // Plus Wishlist Auto-Queue on User Timeout (2-1)
  // =========================================================================
  useEffect(() => {
    if (stage !== 'drafting' || isAuction) return undefined;
    if (!currentScheduleSlot || !activeTeam) return undefined;

    // For AI turns: use pickTimer (or 15s fallback if unlimited) so user can browse freely,
    // and user can click "⏭️ AI 픽 바로 진행" anytime to advance immediately!
    const effectiveDuration = activeTeam.isAi
      ? settings.pickTimer > 0
        ? settings.pickTimer
        : 15
      : settings.pickTimer || 0;

    setTimeLeft(effectiveDuration);
    if (!effectiveDuration) return undefined;

    let remaining = effectiveDuration;
    const interval = setInterval(() => {
      remaining -= 1;
      if (remaining <= 0) {
        clearInterval(interval);
        setTimeLeft(0);
        if (activeTeam.isAi) {
          if (!isOnline || isHost) {
            const picked = chooseAiPick(availableIdols, activeTeam, settings.maxSameGroup, {
              difficulty: aiDifficulty,
              allTeams: teams
            });
            if (picked) commitStandardPick(picked, activeTeam);
          }
        } else if (!isOnline || isHost || activeTeam.ownerUid === currentUid) {
          // 2-1: Auto-Queue picks #1 eligible member from player's Wishlist first!
          const wishAuto =
            activeTeam.id === myTeam?.id
              ? activeWishlistIdols.find((m) =>
                  canTeamDraftIdol(activeTeam, m, settings.maxSameGroup)
                )
              : null;
          const autoPick =
            wishAuto ||
            chooseAiPick(availableIdols, activeTeam, settings.maxSameGroup, {
              difficulty: 'normal',
              allTeams: teams
            });
          if (autoPick) commitStandardPick(autoPick, activeTeam);
        }
        return;
      }
      if (!activeTeam.isAi && remaining <= 5) sound.playCountdown(remaining <= 3);
      setTimeLeft(remaining);
    }, 1000);

    return () => clearInterval(interval);
  }, [stage, isAuction, picks.length, activeTeam?.id]);

  // =========================================================================
  // AUCTION LOOP: RANDOM / AI NOMINATION (WITH PACING TIMER) / OPEN & BLIND AUCTION
  // =========================================================================
  useEffect(() => {
    if (stage !== 'drafting' || !isAuction) return undefined;
    if (isOnline && !isHost) return undefined;

    // Case 1: No active lot on block
    if (!auction?.currentIdolId) {
      if (!availableIdols.length) return undefined;
      if (settings.auctionSubMode === 'random') {
        const t = setTimeout(() => {
          const randomIdol = availableIdols[Math.floor(Math.random() * availableIdols.length)];
          if (randomIdol) startAuctionLot(randomIdol, null);
        }, 1200);
        return () => clearTimeout(t);
      }
      // AI nomination turn uses pickTimer so user can scout (or click "AI 바로 진행"!)
      if (activeTeam?.isAi) {
        const dur = settings.pickTimer > 0 ? settings.pickTimer : 15;
        setTimeLeft(dur);
        let remaining = dur;
        const interval = setInterval(() => {
          remaining -= 1;
          if (remaining <= 0) {
            clearInterval(interval);
            setTimeLeft(0);
            const nom = chooseAiNomination(availableIdols, activeTeam, settings.maxSameGroup, {
              difficulty: aiDifficulty,
              allTeams: teams
            });
            if (nom) startAuctionLot(nom, activeTeam);
            return;
          }
          setTimeLeft(remaining);
        }, 1000);
        return () => clearInterval(interval);
      }
      return undefined;
    }

    // Case 2A: BLIND AUCTION COUNTDOWN & SETTLEMENT
    if (isBlindAuction) {
      const tick = setTimeout(() => {
        if (auction.blindRevealed) {
          if (auction.countdown <= 1) {
            settleAuctionLot();
          } else {
            onSyncState({
              ...gameState,
              auction: { ...auction, countdown: auction.countdown - 1 }
            });
          }
        } else if (auction.countdown <= 1) {
          revealAndSettleBlindAuction(auction.sealedBids || {});
        } else {
          if (auction.countdown <= 4) sound.playCountdown(true);
          onSyncState({
            ...gameState,
            auction: { ...auction, countdown: auction.countdown - 1 }
          });
        }
      }, 1000);
      return () => clearTimeout(tick);
    }

    // Case 2B: OPEN LIVE AUCTION
    const lotIdol = IDOL_MAP[auction.currentIdolId];
    const eligibleTeams = teams.filter(
      (t) =>
        !t.debutFailed &&
        (t.roster?.length || 0) < settings.rounds &&
        (isMysteryAuction || canTeamDraftIdol(t, lotIdol, settings.maxSameGroup)) &&
        getMaxAllowedBid(t, settings.rounds) >=
          (auction.highestBidderId ? auction.currentBid + 10 : 10)
    );

    const passedSet = new Set(auction.passedTeamIds || []);
    const liveEffWinnerId = effectiveAuctionLeader?.winnerId || auction.highestBidderId;
    const activeContenders = eligibleTeams.filter(
      (t) => t.id !== liveEffWinnerId && !passedSet.has(t.id)
    );

    // If everyone passed (or effective winner has 0 contenders left) -> settle immediately!
    if (activeContenders.length === 0 && (liveEffWinnerId || passedSet.size >= eligibleTeams.length)) {
      const fastSettle = setTimeout(() => settleAuctionLot(), 450);
      return () => clearTimeout(fastSettle);
    }

    const tick = setTimeout(() => {
      const aiContenders = activeContenders.filter((t) => t.isAi);
      const minBidCountdown = aiDifficulty === 'hard' ? 1 : 2;
      if (aiContenders.length > 0 && auction.countdown >= minBidCountdown) {
        const nextReq = auction.highestBidderId ? auction.currentBid + 10 : 10;
        // Evaluate every AI contender's difficulty-scaled valuation (uses fuzzy estimate in Mystery mode!)
        const evaluated = aiContenders.map((aiTeam) => ({
          aiTeam,
          target: computeAiBidTarget(lotIdol, aiTeam, settings.rounds, {
            difficulty: aiDifficulty,
            allTeams: teams,
            availableIdols,
            currentBid: auction.currentBid || 10,
            highestBidderId: auction.highestBidderId,
            isBlind: false,
            isMystery: isMysteryAuction
          })
        }));

        // Hard AI lets the most aggressive interested club act first; others shuffle
        const ordered =
          aiDifficulty === 'hard'
            ? evaluated.sort((a, b) => b.target - a.target)
            : shuffleArray(evaluated);

        const bidChance =
          aiDifficulty === 'hard'
            ? auction.countdown <= 3
              ? 0.98
              : 0.84
            : aiDifficulty === 'easy'
              ? 0.42
              : 0.6;

        for (const { aiTeam, target } of ordered) {
          if (nextReq <= target && Math.random() < bidChance) {
            const headroom = target - nextReq;
            let jump = 10;
            if (aiDifficulty === 'hard') {
              if (headroom >= 70 && Math.random() < 0.42) jump = 50;
              else if (headroom >= 30 && Math.random() < 0.5) jump = 30;
            } else if (aiDifficulty === 'normal') {
              if (headroom >= 20 && Math.random() < 0.3) jump = 30;
            }
            const maxA = getMaxAllowedBid(aiTeam, settings.rounds);
            const currentBase = auction.highestBidderId ? auction.currentBid : 0;
            if (currentBase + jump > maxA) jump = 10;
            placeAuctionBid(aiTeam, jump);
            return;
          }
        }
      }

      if (auction.countdown <= 1) {
        settleAuctionLot();
      } else {
        if (auction.countdown <= 4) sound.playCountdown(true);
        onSyncState({
          ...gameState,
          auction: { ...auction, countdown: auction.countdown - 1 }
        });
      }
    }, 1000);

    return () => clearTimeout(tick);
  }, [stage, isAuction, isBlindAuction, auction, picks.length, isOnline, isHost]);

  // Host Undo Last Pick
  const handleUndoLastPick = () => {
    if (!isHost || !picks.length) return;
    const last = picks[picks.length - 1];
    const nextPicks = picks.slice(0, -1);
    const nextTeams = teams.map((t) => {
      if (t.id !== last.teamId) return t;
      const nextRoster = [...(t.roster || [])];
      const idx = nextRoster.lastIndexOf(last.idolId);
      if (idx >= 0) nextRoster.splice(idx, 1);
      return {
        ...t,
        roster: nextRoster,
        budget: isAuction ? (t.budget || 0) + (last.price || 0) : t.budget
      };
    });

    const idol = IDOL_MAP[last.idolId];
    sound.playUndo();
    onSyncState({
      ...gameState,
      teams: nextTeams,
      picks: nextPicks,
      auction: isAuction
        ? {
            currentIdolId: null,
            currentBid: 10,
            highestBidderId: null,
            teamBids: {},
            trustUpsetInfo: null,
            passedTeamIds: [],
            bidHistory: [],
            sealedBids: {},
            blindRevealed: false,
            countdown: 10,
            nominatorTeamId: last.teamId,
            nominationCount: Math.max(0, (auction?.nominationCount || 1) - 1)
          }
        : auction,
      chat: [
        ...chat.slice(-50),
        {
          id: `undo_${Date.now()}`,
          system: true,
          text: `↩ 방장이 직전 픽(${idol?.name || ''})을 취소했습니다.`
        }
      ]
    });
  };

  const handleSendChat = (e) => {
    e.preventDefault();
    const text = chatInput.trim();
    if (!text) return;
    setChatInput('');
    onSyncState({
      ...gameState,
      chat: [
        ...chat.slice(-60),
        {
          id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
          sender: myTeam?.name || '참가자',
          agency: myTeam?.agency || 'SM',
          text
        }
      ]
    });
  };

  const toggleMute = () => {
    const next = !muted;
    sound.setMuted(next);
    setMuted(next);
  };

  const handleStageAdvance = (nextStage) => {
    const nextAuction =
      nextStage === 'drafting' && isAuction
        ? {
            currentIdolId: null,
            currentBid: 10,
            highestBidderId: null,
            teamBids: {},
            trustUpsetInfo: null,
            passedTeamIds: [],
            bidHistory: [],
            sealedBids: {},
            blindRevealed: false,
            countdown: 10,
            nominatorTeamId: orderedTeams[0]?.id || teams[0]?.id,
            nominationCount: 0
          }
        : auction;

    onSyncState({
      ...gameState,
      stage: nextStage,
      auction: nextAuction
    });
  };

  const selectedCandidate = selectedCandidateId ? IDOL_MAP[selectedCandidateId] : null;
  const lotIdol = auction?.currentIdolId ? IDOL_MAP[auction.currentIdolId] : null;
  const highestBidderTeam = auction?.highestBidderId
    ? teams.find((t) => t.id === auction.highestBidderId)
    : null;

  // =========================================================================
  // SUB-STAGE 1: 1R ORDER ROULETTE
  // =========================================================================
  if (stage === 'roulette') {
    return (
      <div className="mx-auto max-w-4xl px-4 py-10">
        <div className="rounded-3xl border border-cyan-500/40 bg-[#121727]/95 p-6 text-center shadow-[0_20px_60px_rgba(0,0,0,0.75)] sm:p-10">
          <div className="inline-flex items-center gap-2 rounded-full border border-amber-400/50 bg-amber-500/15 px-4 py-1.5 text-xs font-black text-amber-300">
            <Sparkles className="h-3.5 w-3.5" />
            <span>KOR 2026 · 1라운드 지명 순번 공식 추첨</span>
          </div>

          <h2 className="mt-4 text-2xl font-black text-white sm:text-3xl">
            {rouletteDone ? '🎉 1라운드 공식 지명 순번 확정!' : '🎲 지명 순번 룰렛 추첨 중...'}
          </h2>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {rouletteDisplay.map((team, idx) => (
              <div
                key={`${team.id}_${idx}`}
                className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3.5 transition-all ${
                  rouletteDone && idx === 0
                    ? 'border-amber-400 bg-amber-500/15 shadow-[0_0_24px_rgba(251,191,36,0.3)]'
                    : rouletteDone
                      ? 'border-cyan-500/50 bg-[#19223a]'
                      : 'border-slate-700 bg-[#151c30]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`flex h-9 w-9 items-center justify-center rounded-xl text-sm font-black ${
                      idx === 0 && rouletteDone
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-slate-800 text-cyan-300'
                    }`}
                  >
                    {idx + 1}순위
                  </span>
                  <AgencyLogo agency={team.agency} size={38} />
                  <div className="text-left">
                    <div className="text-sm font-black text-white">{team.name}</div>
                    <div className="text-xs font-semibold text-slate-400">
                      {team.agency} {team.isAi ? '· AI' : '· PLAYER'}
                    </div>
                  </div>
                </div>
                {rouletteDone && idx === 0 && (
                  <span className="rounded-lg bg-amber-400/20 px-2 py-1 text-[11px] font-black text-amber-300">
                    1ST PICK
                  </span>
                )}
              </div>
            ))}
          </div>

          {rouletteDone && (
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              {isHost ? (
                <>
                  <button
                    type="button"
                    onClick={() => handleStageAdvance('scouting')}
                    className="rounded-2xl border border-slate-600 bg-[#19223a] px-6 py-3 text-sm font-extrabold text-slate-200 hover:border-cyan-400 hover:text-white"
                  >
                    🔍 스카우팅 먼저 둘러보기
                  </button>
                  <button
                    type="button"
                    onClick={() => handleStageAdvance('drafting')}
                    className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-cyan-400 to-pink-400 px-8 py-3 text-sm font-black text-slate-950 shadow-lg hover:brightness-110"
                  >
                    <Play className="h-4 w-4 fill-current" />
                    <span>본 드래프트 즉시 시작!</span>
                  </button>
                </>
              ) : (
                <div className="text-sm font-bold text-cyan-300">
                  방장이 본 드래프트를 시작하는 중입니다...
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  const modeInfo = DRAFT_MODES[settings.draftMode] || DRAFT_MODES.snake;

  return (
    <div className="mx-auto max-w-[1520px] px-2.5 py-2.5 sm:px-5 sm:py-4">
      {/* Mystery Idol Unmask Reveal Overlay! */}
      {mysteryReveal && (
        <div
          key={mysteryReveal.key}
          className="pointer-events-none fixed inset-0 z-50 flex items-center justify-center bg-black/55 px-4 backdrop-blur-sm"
        >
          <div className="animate-pick-flash w-full max-w-sm overflow-hidden rounded-3xl border-2 border-fuchsia-400 bg-[#10152b]/95 p-4 text-center shadow-[0_0_60px_rgba(232,121,249,0.55)]">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-fuchsia-400/60 bg-fuchsia-500/20 px-3 py-0.5 text-[11px] font-black text-fuchsia-200">
              <span>🎭 MYSTERY UNMASK · 정체 공개!</span>
            </div>
            <div className="mt-3">
              <PhotoCard
                idol={mysteryReveal.idol}
                liveMaster={liveMaster}
                priceTag={mysteryReveal.price}
                posterMode
              />
            </div>
            <div className="mt-3 flex items-center justify-center gap-2">
              <AgencyLogo agency={mysteryReveal.team.agency} size={28} />
              <div className="text-left">
                <div className="text-sm font-black text-white">
                  {mysteryReveal.team.name} ·{' '}
                  <span className="text-amber-300">{mysteryReveal.price}P 낙찰</span>
                </div>
                <div className="text-xs font-extrabold text-cyan-300">
                  {mysteryReveal.idol.group} {mysteryReveal.idol.name} (OVR {mysteryReveal.idol.ovr}) ·{' '}
                  <span className="text-pink-300">{mysteryReveal.reaction}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Pick Flash Overlay */}
      {flashBanner && !mysteryReveal && (
        <div
          key={flashBanner.key}
          className="pointer-events-none fixed inset-x-0 top-16 z-50 flex justify-center px-3 sm:top-20 sm:px-4"
        >
          <div className="animate-pick-flash flex items-center gap-3 rounded-2xl border-2 border-cyan-300 bg-[#0d1426]/95 px-4 py-3 shadow-[0_0_50px_rgba(34,211,238,0.55)] sm:gap-4 sm:px-6 sm:py-4">
            <AgencyLogo agency={flashBanner.team.agency} size={38} />
            <div>
              <div className="text-[10px] font-black tracking-wider text-cyan-300 sm:text-xs">
                {flashBanner.price != null
                  ? `🔨 AUCTION SOLD · ${flashBanner.price}P`
                  : `⚡ ROUND ${flashBanner.round} PICK CONFIRMED`}
              </div>
              <div className="text-sm font-black text-white sm:text-xl">
                {flashBanner.team.name}{' '}
                <span className="text-amber-300">
                  → {flashBanner.idol.group} {flashBanner.idol.name}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TOP TURN / STATUS BANNER — Ultra-compact on mobile so picking & bidding fit in 1 screen! */}
      <div className="mb-2 flex flex-col gap-1.5 rounded-2xl border border-slate-700/90 bg-[#121727]/95 px-2.5 py-2 shadow-xl sm:mb-4 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-3 sm:px-4 sm:py-3">
        <div className="flex items-center justify-between gap-2 sm:flex-wrap sm:gap-3">
          <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-initial sm:gap-2.5">
            <span className="shrink-0 whitespace-nowrap rounded-lg border border-cyan-400/40 bg-cyan-500/15 px-1.5 py-0.5 text-[10px] font-black text-cyan-300 sm:px-2.5 sm:py-1 sm:text-xs">
              {modeInfo.short}
              {isAuction
                ? `${isMysteryAuction ? '·❓미스터리' : settings.auctionSubMode === 'nomination' ? '·호명' : '·랜덤'}${
                    isBlindAuction ? '·비밀' : ''
                  }`
                : ''}
            </span>
            <span
              className={`shrink-0 whitespace-nowrap rounded-lg border px-1.5 py-0.5 text-[10px] font-black sm:px-2 sm:py-1 sm:text-xs ${aiDiffCfg.badgeClass}`}
              title={aiDiffCfg.desc}
            >
              <span className="sm:hidden">{aiDiffCfg.shortBadge}</span>
              <span className="hidden sm:inline">{aiDiffCfg.badge}</span>
            </span>

            {stage === 'scouting' ? (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[11px] font-black text-amber-300 sm:text-sm">
                  🔍 스카우팅 (⭐찜)
                </span>
                {isHost && (
                  <button
                    type="button"
                    onClick={() => handleStageAdvance('drafting')}
                    className="flex items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-cyan-400 to-pink-400 px-2.5 py-1 text-[11px] font-black text-slate-950 shadow hover:brightness-110 sm:px-4 sm:py-1.5 sm:text-xs"
                  >
                    <Play className="h-3 w-3 fill-current" />
                    <span>시작!</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:gap-2.5">
                {activeTeam && (
                  <div className="hidden sm:block">
                    <AgencyLogo agency={activeTeam.agency} size={28} />
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 text-[10px] font-bold text-slate-400 sm:text-xs">
                    <span className="whitespace-nowrap">
                      {isAuction
                        ? `${picks.length}/${totalSlots}`
                        : `R${currentScheduleSlot?.round || settings.rounds} · #${picks.length + 1}/${totalSlots}`}
                    </span>
                    {(!isAuction || isAiNominationTurn) && timeLeft > 0 && (
                      <span
                        className={`inline-flex items-center gap-0.5 whitespace-nowrap rounded px-1 py-0.5 font-black ${
                          !activeTeam?.isAi && timeLeft <= 5
                            ? 'bg-rose-500/25 text-rose-300 animate-pulse'
                            : activeTeam?.isAi
                              ? 'bg-violet-500/20 text-violet-200'
                              : 'bg-slate-800 text-cyan-300'
                        }`}
                      >
                        <Timer className="h-2.5 w-2.5 sm:h-3 sm:w-3" />
                        {activeTeam?.isAi ? `AI ${timeLeft}s` : `${timeLeft}s`}
                      </span>
                    )}
                    <span className="truncate font-black text-white sm:hidden">
                      {isAuction
                        ? lotIdol
                          ? isMysteryAuction
                            ? '❓ 미스터리 경매'
                            : `${lotIdol.name} 경매`
                          : isMyNominationTurn
                            ? '📢 내 호명!'
                            : `🤖 ${activeTeam?.name}`
                        : isMyStandardTurn
                          ? `🔥 내 차례!`
                          : `🤖 ${activeTeam?.name}`}
                    </span>
                  </div>
                  <div className="hidden truncate text-xs font-black text-white sm:block sm:text-sm">
                    {isAuction
                      ? lotIdol
                        ? isMysteryAuction
                          ? `❓ 미스터리 경매 진행 중: 정체 비공개 매물 #${auction.nominationCount || 1}`
                          : isBlindAuction
                            ? `🕵️ 비밀 입찰: ${lotIdol.group} ${lotIdol.name}`
                            : `🔨 경매 중: ${lotIdol.group} ${lotIdol.name}`
                        : isMyNominationTurn
                          ? `📢 내 차례! 경매 멤버를 호명하세요 (10P~)`
                          : `🤖 ${activeTeam?.name || ''} 호명 고민 중...`
                      : isMyStandardTurn
                        ? `🔥 내 지명 차례! (${activeTeam?.name})`
                        : `🤖 ${activeTeam?.name || ''} 고민 중...`}
                  </div>
                </div>
              </div>
            )}
          </div>

          {(isAiStandardTurn || isAiNominationTurn) && (
            <button
              type="button"
              onClick={handleProceedAiTurnNow}
              className="animate-pulse-glow flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-violet-400 to-cyan-400 px-2.5 py-1 text-[10px] font-black text-slate-950 shadow-lg transition hover:brightness-110 sm:px-4 sm:py-2 sm:text-xs"
            >
              <FastForward className="h-3 w-3 fill-current sm:h-3.5 sm:w-3.5" />
              <span className="sm:hidden">AI 진행</span>
              <span className="hidden sm:inline">다 골랐어요 · AI 바로 진행</span>
            </button>
          )}
        </div>

        {/* Right Controls — Compact horizontal strip */}
        <div className="flex items-center justify-between gap-1.5 border-t border-slate-800/80 pt-1.5 sm:justify-end sm:gap-2 sm:border-t-0 sm:pt-0">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setShowBoard(true)}
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600 bg-[#182036] px-2 py-1 text-[10px] font-extrabold text-slate-200 hover:border-cyan-400 hover:text-white sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs"
            >
              <LayoutGrid className="h-3 w-3 text-cyan-300 sm:h-3.5 sm:w-3.5" />
              <span>전체 보드</span>
            </button>

            {isHost && stage === 'drafting' && (
              <button
                type="button"
                disabled={!picks.length}
                onClick={handleUndoLastPick}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-amber-400/50 bg-amber-500/15 px-2 py-1 text-[10px] font-extrabold text-amber-200 hover:bg-amber-500/25 disabled:cursor-not-allowed disabled:opacity-35 sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs"
              >
                <Undo2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
                <span className="sm:hidden">취소</span>
                <span className="hidden sm:inline">직전 픽 취소</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              className="shrink-0 rounded-lg border border-slate-600 bg-[#182036] p-1 text-slate-200 hover:border-cyan-400 sm:rounded-xl sm:p-2"
              title={muted ? '효과음 켜기' : '효과음 음소거'}
            >
              {muted ? (
                <VolumeX className="h-3.5 w-3.5 text-rose-400 sm:h-4 sm:w-4" />
              ) : (
                <Volume2 className="h-3.5 w-3.5 text-cyan-300 sm:h-4 sm:w-4" />
              )}
            </button>

            <button
              type="button"
              onClick={onExitToLobby}
              className="shrink-0 whitespace-nowrap rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-[10px] font-bold text-slate-400 hover:border-rose-400 hover:text-rose-200 sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs"
            >
              나가기
            </button>
          </div>
        </div>
      </div>

      {/* MOBILE ONE-SCREEN 3-TAB BAR */}
      <div className="mb-2 grid grid-cols-3 gap-1.5 lg:hidden">
        {[
          { id: 'pool', label: `🃏 후보 (${filteredCandidates.length})` },
          { id: 'myteam', label: `⭐ 내 전력·찜 (${activeWishlistIdols.length})` },
          { id: 'clubs', label: `👥 구단·채팅 (${orderedTeams.length})` }
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setMobileTab(t.id)}
            className={`whitespace-nowrap rounded-xl border py-1.5 text-[11px] font-black transition ${
              mobileTab === t.id
                ? 'border-cyan-400 bg-cyan-500/20 text-white shadow'
                : 'border-slate-700/80 bg-[#141b2e] text-slate-400'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* MAIN 2-COLUMN ARENA LAYOUT */}
      <div className="grid grid-cols-1 gap-2.5 sm:gap-4 lg:grid-cols-12">
        {/* LEFT (8 cols): AUCTION BLOCK + MULTI-FILTER BAR + CANDIDATE GRID */}
        <div
          className={`space-y-2 sm:space-y-4 lg:col-span-8 xl:col-span-9 ${
            mobileTab !== 'pool' ? 'hidden lg:block' : 'block'
          }`}
        >
          {/* LIVE AUCTION STAGE PANEL — Fits 100% INSIDE ONE MOBILE SCREEN with Mystery Clues & Solo Pass Limit! */}
          {stage === 'drafting' && isAuction && (
            <div
              className={`rounded-2xl border-2 p-2.5 sm:min-h-[350px] sm:p-6 ${
                isMysteryAuction
                  ? 'border-fuchsia-400/80 bg-gradient-to-br from-[#1f1338] via-[#13172d] to-[#291233] shadow-[0_0_34px_rgba(232,121,249,0.22)]'
                  : 'border-amber-400/75 bg-gradient-to-br from-[#1b233d] via-[#13192b] to-[#261832] shadow-[0_0_32px_rgba(251,191,36,0.2)]'
              }`}
            >
              {/* 🚨 SOLO FINALE AGENCY TRUST CRISIS WARNING BANNER */}
              {isMySoloFinale && (
                <div className="mb-2.5 flex flex-wrap items-center justify-between gap-1.5 rounded-xl border-2 border-rose-400 bg-rose-500/20 px-3 py-2 text-[11px] font-black text-rose-100 shadow animate-pulse sm:mb-3 sm:text-xs">
                  <span>
                    🚨 소속사 신뢰도 위기! 타 구단 모두 결성 완료 — 남은{' '}
                    <strong className="text-amber-300">{myRemainingPasses}회</strong> 안에 영입하지
                    못하면 아이돌 보이콧으로 <strong className="text-white underline">데뷔 무산!</strong>
                  </span>
                  <span className="rounded bg-rose-500/40 px-1.5 py-0.5 text-[10px]">
                    남은 자리 {Math.max(0, settings.rounds - (myTeam?.roster?.length || 0))}명
                  </span>
                </div>
              )}

              {!lotIdol ? (
                <div className="flex min-h-[115px] flex-col items-center justify-center gap-1.5 text-center sm:min-h-[300px] sm:gap-3">
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-400/50 bg-amber-500/15 text-amber-300 sm:h-14 sm:w-14 sm:rounded-2xl">
                    <Gavel className="h-4 w-4 animate-bounce sm:h-7 sm:w-7" />
                  </div>
                  <div className="text-xs font-black text-white sm:text-lg">
                    {isMysteryAuction
                      ? '❓ 다음 미스터리 아이돌과 3가지 단서를 준비 중...'
                      : isMyNominationTurn
                        ? '📢 내 호명 차례! 아래 후보에서 경매 멤버를 선택하세요'
                        : settings.auctionSubMode === 'random'
                          ? '🎲 다음 랜덤 매물을 무대로 입장시키는 중...'
                          : `🤖 ${activeTeam?.name || ''} 구단이 다음 매물을 고르는 중...`}
                  </div>
                  <p className="hidden text-xs font-semibold text-slate-400 sm:block">
                    {isMysteryAuction
                      ? '사진·이름·그룹이 가려진 채 실제 정보 기반 단서 3개만 공개됩니다. 낙찰 순간 정체가 드러납니다!'
                      : '경매가 시작되면 이 대형 스테이지에서 실시간 입찰과 구단별 최대 입찰 가능액이 표시됩니다.'}
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 items-start gap-2.5 sm:gap-6 xl:grid-cols-12">
                  {/* MOBILE COMPACT TOP ROW & DESKTOP LEFT COL (Normal PhotoCard OR Mystery Clue Card!) */}
                  <div className="grid grid-cols-12 items-center gap-2 sm:block sm:space-y-2 xl:col-span-5">
                    {isMysteryAuction ? (
                      <>
                        {/* MYSTERY SILHOUETTE & 3 REAL-FACT FUZZY CLUES CARD */}
                        <div className="col-span-12 overflow-hidden rounded-2xl border-2 border-fuchsia-400/65 bg-gradient-to-br from-[#160f2d] via-[#1d1438] to-[#0e1529] p-3 shadow-xl sm:p-4">
                          <div className="flex items-center justify-between gap-2 border-b border-fuchsia-400/25 pb-2">
                            <div className="flex items-center gap-2">
                              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-fuchsia-400/60 bg-fuchsia-500/20 text-xl font-black text-fuchsia-200 shadow-inner sm:h-12 sm:w-12 sm:text-2xl">
                                ?
                              </div>
                              <div className="min-w-0">
                                <div className="text-[10px] font-black tracking-wider text-fuchsia-300">
                                  ❓ MYSTERY IDOL #{auction.nominationCount || 1}
                                </div>
                                <div className="text-sm font-black text-white sm:text-base">
                                  정체 비공개 <span className="text-xs text-amber-300">OVR ??</span>
                                </div>
                              </div>
                            </div>

                            {/* Mobile countdown + current bid inline on mystery card */}
                            <div className="flex items-center gap-1.5 sm:hidden">
                              {!isBlindAuction && (
                                <div className="rounded-lg border border-amber-400/40 bg-black/50 px-2 py-1 text-right">
                                  <div className="text-[8.5px] font-bold text-slate-400">최고가</div>
                                  <div className="font-mono text-sm font-black leading-none text-amber-300">
                                    {auction.currentBid}P
                                  </div>
                                </div>
                              )}
                              <div
                                className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border-2 font-black ${
                                  auction.countdown <= 3
                                    ? 'border-rose-400 bg-rose-500/20 text-rose-300 animate-pulse'
                                    : 'border-fuchsia-400 bg-fuchsia-500/15 text-fuchsia-200'
                                }`}
                              >
                                <span className="text-base leading-none">{auction.countdown}</span>
                                <span className="text-[8px]">SEC</span>
                              </div>
                            </div>
                          </div>

                          {/* 3 Real-Fact Fuzzy Clues ("얜가? 아닌가?" level cap!) */}
                          <div className="mt-2.5 space-y-1.5">
                            {generateMysteryIdolClues(lotIdol).map((clue, ci) => (
                              <div
                                key={ci}
                                className="rounded-xl border border-white/10 bg-black/35 px-2.5 py-1.5 sm:px-3 sm:py-2"
                              >
                                <div className="text-[9.5px] font-black text-fuchsia-300">
                                  {clue.icon} {clue.tag}
                                </div>
                                <div className="mt-0.5 break-keep text-[11px] font-black text-white sm:text-xs">
                                  {clue.text}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Hidden 5-Stat Strip (? ?) */}
                        <div className="col-span-12 grid grid-cols-5 gap-1 sm:gap-1.5">
                          {STAT_META.map((s) => (
                            <div
                              key={s.key}
                              className="rounded-lg border border-fuchsia-500/30 bg-slate-950/75 py-0.5 text-center sm:rounded-xl sm:py-1.5"
                            >
                              <div className="text-[8.5px] font-bold text-slate-400 sm:text-[10px]">
                                {s.label}
                              </div>
                              <div className="text-[11px] font-black text-fuchsia-300 sm:text-sm">
                                ??
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="col-span-6 sm:col-span-12">
                          <PhotoCard
                            idol={lotIdol}
                            liveMaster={liveMaster}
                            onInspect={onInspect}
                            compact
                            priceTag={
                              isBlindAuction && !auction.blindRevealed ? '???' : auction.currentBid
                            }
                          />
                        </div>

                        {/* Mobile-only compact Name + Timer + Current Bid right beside the photo! */}
                        <div className="col-span-6 flex flex-col justify-between gap-1.5 sm:hidden">
                          <div className="flex items-start justify-between gap-1">
                            <div className="min-w-0">
                              <div className="truncate text-[10px] font-black text-amber-300">
                                {isBlindAuction ? '🕵️ 비밀 입찰' : '🔨 실시간 경매'}
                              </div>
                              <div className="truncate text-sm font-black text-white">
                                {lotIdol.name}{' '}
                                <span className="text-[11px] text-cyan-300">{lotIdol.ovr}</span>
                              </div>
                              <div className="truncate text-[10px] font-bold text-slate-400">
                                {lotIdol.group}
                              </div>
                            </div>
                            <div
                              className={`flex h-10 w-10 shrink-0 flex-col items-center justify-center rounded-xl border-2 font-black ${
                                auction.countdown <= 3
                                  ? 'border-rose-400 bg-rose-500/20 text-rose-300 animate-pulse'
                                  : 'border-amber-400 bg-amber-500/15 text-amber-300'
                              }`}
                            >
                              <span className="text-base leading-none">{auction.countdown}</span>
                              <span className="text-[8px]">SEC</span>
                            </div>
                          </div>

                          {!isBlindAuction && (
                            <div className="flex items-center justify-between rounded-xl border border-slate-700 bg-slate-950/80 px-2 py-1.5">
                              <div>
                                <div className="text-[9px] font-bold text-slate-400">최고가</div>
                                <div className="font-mono text-lg font-black leading-none text-amber-300">
                                  {auction.currentBid}P
                                </div>
                              </div>
                              <div className="min-w-0 text-right">
                                <div className="text-[9px] font-bold text-slate-400">최고 입찰</div>
                                <div className="truncate text-[10px] font-black text-white">
                                  {highestBidderTeam ? highestBidderTeam.name : '대기'}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>

                        {/* 5-Stat Strip (Full 12 cols on mobile below photo+bid row) */}
                        <div className="col-span-12 grid grid-cols-5 gap-1 sm:gap-1.5">
                          {STAT_META.map((s) => (
                            <div
                              key={s.key}
                              className="rounded-lg border border-slate-700/80 bg-slate-950/75 py-0.5 text-center sm:rounded-xl sm:py-1.5"
                            >
                              <div className="text-[8.5px] font-bold text-slate-400 sm:text-[10px]">
                                {s.label}
                              </div>
                              <div className="text-[11px] font-black sm:text-sm" style={{ color: s.color }}>
                                {lotIdol.stats[s.key]}
                              </div>
                            </div>
                          ))}
                        </div>
                      </>
                    )}
                  </div>

                  {/* Bidding Area (Open OR Blind) */}
                  <div className="space-y-2 sm:space-y-4 xl:col-span-4">
                    {/* Desktop-only Name + Countdown Header (already shown beside photo on mobile!) */}
                    <div className="hidden items-center justify-between gap-2 sm:flex">
                      <div>
                        <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                          {isBlindAuction ? (
                            <Lock className="h-4 w-4" />
                          ) : (
                            <Gavel className="h-4 w-4" />
                          )}
                          <span>
                            {isMysteryAuction
                              ? isBlindAuction
                                ? '❓🕵️ MYSTERY BLIND AUCTION'
                                : '❓ MYSTERY IDOL AUCTION · 정체 비공개'
                              : isBlindAuction
                                ? '🕵️ BLIND SEALED AUCTION · 비밀 입찰'
                                : 'LIVE POINT AUCTION · 현재 매물'}
                          </span>
                        </div>
                        <h3 className="mt-1 text-2xl font-black text-white">
                          {isMysteryAuction ? (
                            <>
                              미스터리 아이돌 #{auction.nominationCount || 1}{' '}
                              <span className="text-base font-extrabold text-fuchsia-300">
                                OVR ??
                              </span>
                            </>
                          ) : (
                            <>
                              {lotIdol.group} {lotIdol.name}{' '}
                              <span className="text-base font-extrabold text-cyan-300">
                                OVR {lotIdol.ovr}
                              </span>
                            </>
                          )}
                        </h3>
                      </div>

                      <div
                        className={`flex h-15 w-15 shrink-0 flex-col items-center justify-center rounded-2xl border-2 font-black ${
                          auction.countdown <= 3
                            ? 'border-rose-400 bg-rose-500/20 text-rose-300 animate-pulse'
                            : 'border-amber-400 bg-amber-500/15 text-amber-300'
                        }`}
                      >
                        <span className="text-2xl leading-none">{auction.countdown}</span>
                        <span className="text-[10px]">SEC</span>
                      </div>
                    </div>

                    {/* BLIND AUCTION UI (1-4) */}
                    {isBlindAuction ? (
                      <div className="space-y-3">
                        {!auction.blindRevealed ? (
                          (() => {
                            const myMax = getMaxAllowedBid(myTeam, settings.rounds);
                            const myFull = (myTeam?.roster?.length || 0) >= settings.rounds;
                            const myBlocked = !canTeamDraftIdol(
                              myTeam,
                              lotIdol,
                              settings.maxSameGroup
                            );
                            const alreadySubmitted = auction.sealedBids?.[myTeam?.id] !== undefined;

                            return (
                              <div className="space-y-3 rounded-2xl border border-violet-400/50 bg-violet-950/35 p-4">
                                <div className="flex items-center justify-between text-xs font-bold">
                                  <span className="text-violet-200">
                                    비공개 입찰가 입력 (내 최대 {myMax}P)
                                  </span>
                                  <span className="text-amber-300">
                                    제출: {Object.keys(auction.sealedBids || {}).length}/
                                    {teams.length}팀
                                  </span>
                                </div>

                                {alreadySubmitted ? (
                                  <div className="rounded-xl border border-emerald-400/50 bg-emerald-500/15 px-3 py-3 text-center text-xs font-black text-emerald-200">
                                    🔒 비밀 입찰 제출 완료! (
                                    {auction.sealedBids[myTeam.id] > 0
                                      ? `${auction.sealedBids[myTeam.id]}P`
                                      : '입찰 포기'}
                                    ) — 전원 제출 시 동시 공개됩니다
                                  </div>
                                ) : (
                                  <>
                                    <div className="flex flex-wrap items-center gap-2">
                                      <input
                                        type="number"
                                        min={10}
                                        max={Math.max(10, myMax)}
                                        step={10}
                                        value={sealedBidInput}
                                        onChange={(e) => setSealedBidInput(Number(e.target.value))}
                                        className="w-28 rounded-xl border border-violet-400/60 bg-slate-950 px-3 py-2.5 font-mono text-lg font-black text-amber-300 outline-none"
                                      />
                                      <span className="text-xs font-black text-slate-300">P</span>
                                      <div className="flex flex-wrap gap-1">
                                        {[30, 80, 150, 250].map((preset) => (
                                          <button
                                            key={preset}
                                            type="button"
                                            disabled={preset > myMax}
                                            onClick={() => setSealedBidInput(preset)}
                                            className="rounded-lg bg-slate-800 px-2.5 py-1.5 text-xs font-bold text-slate-200 hover:bg-slate-700 disabled:opacity-30"
                                          >
                                            {preset}P
                                          </button>
                                        ))}
                                      </div>
                                    </div>
                                    <div className="flex flex-wrap gap-2">
                                      <button
                                        type="button"
                                        disabled={myFull || myBlocked || myMax < 10}
                                        onClick={() => submitBlindBid(myTeam, sealedBidInput)}
                                        className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-400 to-pink-400 px-5 py-2.5 text-sm font-black text-slate-950 hover:brightness-110 disabled:opacity-40"
                                      >
                                        <Lock className="h-4 w-4" />
                                        <span>비밀 입찰 제출 ({sealedBidInput}P)</span>
                                      </button>
                                      <button
                                        type="button"
                                        disabled={myRemainingPasses <= 0}
                                        onClick={() => passAuctionLot(myTeam)}
                                        className="rounded-xl border border-slate-600 bg-slate-800 px-4 py-2.5 text-xs font-extrabold text-slate-300 hover:border-rose-400 disabled:cursor-not-allowed disabled:opacity-40"
                                      >
                                        {myRemainingPasses <= 0
                                          ? '💔 신뢰도 바닥 (패스 불가)'
                                          : `패스 · 신뢰도↓ (${myTrustPct}%)`}
                                      </button>
                                    </div>
                                  </>
                                )}
                              </div>
                            );
                          })()
                        ) : (
                          /* REVEALED BLIND BIDS */
                          <div className="space-y-2 rounded-2xl border border-emerald-400/60 bg-emerald-950/35 p-4">
                            <div className="flex items-center gap-1.5 text-xs font-black text-emerald-300">
                              <Eye className="h-4 w-4" />
                              <span>🔓 전 구단 비밀 입찰 일괄 공개!</span>
                            </div>
                            <div className="grid grid-cols-2 gap-2">
                              {teams.map((t) => {
                                const amt = auction.sealedBids?.[t.id] || 0;
                                const tTrust = getAgencyTrustInfo(
                                  auction.passUsedMap?.[t.id] || 0,
                                  maxPassLimit
                                );
                                const isWin = auction.highestBidderId === t.id && amt >= 10;
                                return (
                                  <div
                                    key={t.id}
                                    className={`flex items-center justify-between gap-1 rounded-lg border px-2.5 py-2 text-xs font-bold ${
                                      isWin
                                        ? 'border-amber-400 bg-amber-500/20 text-amber-200'
                                        : 'border-slate-700 bg-slate-900/80 text-slate-300'
                                    }`}
                                  >
                                    <span className="truncate">
                                      {isWin && auction.trustUpsetInfo ? '💖 ' : ''}
                                      {t.name}
                                    </span>
                                    <span className="shrink-0 font-black">
                                      {amt >= 10
                                        ? tTrust.penaltyP >= 20
                                          ? `${amt}P (-${tTrust.penaltyP})`
                                          : `${amt}P`
                                        : '패스'}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>
                            {auction.trustUpsetInfo && (
                              <div className="rounded-xl border border-rose-400/60 bg-rose-500/15 px-3 py-1.5 text-[11px] font-black text-rose-200">
                                💔 신뢰도 역전! 높은 금액보다 소속사 선호도가 높은 구단이 낙찰되었습니다!
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    ) : (
                      /* OPEN LIVE AUCTION UI */
                      <>
                        {/* Desktop-only Big Bid Box (already compact beside photo on mobile!) */}
                        <div className="hidden flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700 bg-slate-950/75 px-5 py-4 sm:flex">
                          <div>
                            <div className="text-xs font-bold text-slate-400">현재 최고 입찰가</div>
                            <div className="text-4xl font-black text-amber-300">
                              {auction.currentBid}
                              <span className="ml-1 text-lg">P</span>
                            </div>
                          </div>

                          <div className="text-right">
                            <div className="text-xs font-bold text-slate-400">최고 입찰 구단</div>
                            {highestBidderTeam ? (
                              <div className="mt-1 flex items-center justify-end gap-2">
                                <AgencyLogo agency={highestBidderTeam.agency} size={28} />
                                <span className="text-base font-black text-white">
                                  {highestBidderTeam.name}
                                </span>
                              </div>
                            ) : (
                              <div className="mt-1 text-sm font-bold text-slate-400">입찰 대기</div>
                            )}
                          </div>
                        </div>

                        {myTeam && (() => {
                          const myMax = getMaxAllowedBid(myTeam, settings.rounds);
                          const myFull = (myTeam.roster?.length || 0) >= settings.rounds;
                          const myGroupBlocked =
                            !isMysteryAuction &&
                            !canTeamDraftIdol(myTeam, lotIdol, settings.maxSameGroup);
                          const isNominalLeader = auction.highestBidderId === myTeam.id;
                          const isEffectiveLeader = effectiveAuctionLeader?.winnerId === myTeam.id;
                          const isTrustBehind = isNominalLeader && !isEffectiveLeader;
                          const prefLeaderTeam = effectiveAuctionLeader?.winnerId
                            ? teams.find((t) => t.id === effectiveAuctionLeader.winnerId)
                            : null;
                          const neededToWinOver = isTrustBehind
                            ? Math.ceil(
                                ((effectiveAuctionLeader?.winnerEffective || 0) +
                                  myTrustInfo.penaltyP +
                                  1) /
                                  10
                              ) * 10
                            : 0;
                          const hasPassed = (auction.passedTeamIds || []).includes(myTeam.id);

                          return (
                            <div className="space-y-2.5">
                              <div className="flex flex-wrap items-center justify-between gap-1 text-xs font-bold text-slate-300">
                                <span>
                                  내 잔여: <strong className="text-cyan-300">{myTeam.budget}P</strong>{' '}
                                  (최대 {myMax}P)
                                </span>
                                <span
                                  className={`rounded-md border px-1.5 py-0.5 text-[10px] font-black ${myTrustInfo.colorClass}`}
                                  title="패스할수록 소속사에 대한 아이돌들의 선호도가 하락해 근소한 금액 차면 타 소속사를 선택합니다!"
                                >
                                  {myTrustPct <= 0 ? '💔' : '💖'} 신뢰도 {myTrustPct}% ·{' '}
                                  {myTrustInfo.penaltyP > 0
                                    ? myTrustInfo.penaltyP === 5
                                      ? '동점 열세'
                                      : `-${myTrustInfo.penaltyP}P`
                                    : '최상'}
                                </span>
                                {isEffectiveLeader && (
                                  <span className="font-black text-emerald-400">● 선호 1위 (영입 유력)</span>
                                )}
                                {myGroupBlocked && (
                                  <span className="font-black text-rose-400">그룹 중복 제한</span>
                                )}
                              </div>

                              {/* Live Agency Trust Upset Warning when nominal bid is ahead, but idol prefers higher-trust rival! */}
                              {isTrustBehind && prefLeaderTeam && (
                                <div className="rounded-xl border border-rose-400/70 bg-rose-500/20 px-2.5 py-1.5 text-[11px] font-black text-rose-100">
                                  ⚠️ 신뢰도 페널티(-{myTrustInfo.penaltyP}P)! 현재 아이돌은{' '}
                                  <span className="text-amber-200">{prefLeaderTeam.name}</span>을(를)
                                  더 선호 중 — 최소{' '}
                                  <strong className="text-white underline">{neededToWinOver}P</strong>{' '}
                                  이상 제시해야 영입 가능!
                                </div>
                              )}

                              <div className="grid grid-cols-4 gap-1.5 sm:gap-2">
                                {[10, 30, 50, 100].map((inc) => {
                                  const req = auction.highestBidderId
                                    ? auction.currentBid + inc
                                    : inc;
                                  const disabled =
                                    myFull ||
                                    myGroupBlocked ||
                                    isEffectiveLeader ||
                                    hasPassed ||
                                    req > myMax;
                                  return (
                                    <button
                                      key={inc}
                                      type="button"
                                      disabled={disabled}
                                      onClick={() => placeAuctionBid(myTeam, inc)}
                                      className="flex flex-col items-center justify-center rounded-xl bg-gradient-to-r from-amber-400 to-orange-400 px-1.5 py-2 leading-tight font-black text-slate-950 shadow hover:brightness-110 disabled:opacity-35 sm:py-2.5"
                                    >
                                      <span className="text-xs sm:text-sm">+{inc}P</span>
                                      <span className="mt-0.5 hidden text-[10px] font-extrabold text-slate-900/80 sm:inline">
                                        {auction.highestBidderId ? `${req}P` : `${req}P 시작`}
                                      </span>
                                    </button>
                                  );
                                })}
                              </div>
                              <button
                                type="button"
                                disabled={isEffectiveLeader || hasPassed || myFull || myRemainingPasses <= 0}
                                onClick={() => passAuctionLot(myTeam)}
                                className={`flex w-full items-center justify-center gap-1.5 rounded-xl border py-2 text-xs font-extrabold disabled:cursor-not-allowed disabled:opacity-45 sm:py-2.5 ${
                                  myRemainingPasses <= 0
                                    ? 'border-rose-500/70 bg-rose-950/50 text-rose-200'
                                    : 'border-slate-600 bg-slate-800 text-slate-300 hover:border-rose-400'
                                }`}
                              >
                                <SkipForward className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                                <span>
                                  {hasPassed
                                    ? '입찰 포기됨 (패스 · 신뢰도 하락)'
                                    : myRemainingPasses <= 0
                                      ? isMySoloFinale
                                        ? '💔 신뢰도 바닥! 미입찰 시 보이콧 (데뷔 무산)'
                                        : `💔 소속사 신뢰도 0% · 더 이상 패스 불가`
                                      : `이번 매물 패스 (신뢰도 하락 · 남은 ${myRemainingPasses}회)`}
                                </span>
                              </button>
                            </div>
                          );
                        })()}
                      </>
                    )}
                  </div>

                  {/* Mobile 1-line toggle for Max-Bid & Bid History (keeps entire auction inside 1 phone screen!) */}
                  <button
                    type="button"
                    onClick={() => setShowMobileAuctionDetails((v) => !v)}
                    className="flex w-full items-center justify-between rounded-xl border border-slate-700/80 bg-slate-950/70 px-3 py-1.5 text-[11px] font-black text-cyan-300 xl:hidden"
                  >
                    <span>💰 구단별 잔여·최대입찰 & 입찰 기록</span>
                    <span>{showMobileAuctionDetails ? '접기 ▴' : '펼치기 ▾'}</span>
                  </button>

                  {/* 2-4: AUCTION BID HISTORY + ALL CLUBS MAX-BID POWER COMPARISON */}
                  <div
                    className={`space-y-3 rounded-2xl border border-slate-700/80 bg-slate-950/65 p-3 sm:p-3.5 xl:col-span-3 xl:block ${
                      showMobileAuctionDetails ? 'block' : 'hidden'
                    }`}
                  >
                    <div>
                      <div className="text-xs font-black text-cyan-300">
                        💰 구단별 최대 입찰 가능액
                      </div>
                      <div className="mt-2 space-y-1.5">
                        {orderedTeams.map((t) => {
                          const maxB = getMaxAllowedBid(t, settings.rounds);
                          const full = (t.roster?.length || 0) >= settings.rounds;
                          const passed = (auction.passedTeamIds || []).includes(t.id);
                          return (
                            <div
                              key={t.id}
                              className={`flex items-center justify-between rounded-lg px-2.5 py-1.5 text-[11px] ${
                                auction.highestBidderId === t.id
                                  ? 'bg-amber-500/20 font-black text-amber-200'
                                  : passed || full
                                    ? 'bg-slate-900/50 text-slate-500 line-through'
                                    : 'bg-slate-900/90 font-bold text-slate-200'
                              }`}
                            >
                              <span className="truncate">{t.name}</span>
                              <span className="shrink-0 font-mono">
                                {t.budget}P · <strong className="text-cyan-300">최대 {maxB}P</strong>
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {!isBlindAuction && (
                      <div className="border-t border-slate-800 pt-2.5">
                        <div className="text-xs font-black text-amber-300">📜 실시간 입찰 기록</div>
                        <div className="mt-1.5 max-h-36 space-y-1 overflow-y-auto pr-1 text-[11px]">
                          {(auction.bidHistory || []).length === 0 ? (
                            <div className="text-slate-500">아직 입찰 기록이 없습니다.</div>
                          ) : (
                            auction.bidHistory.map((h, i) => (
                              <div
                                key={`${h.time}_${i}`}
                                className="flex items-center justify-between rounded bg-slate-900/80 px-2.5 py-1 text-slate-300"
                              >
                                <span className="truncate font-bold">{h.teamName}</span>
                                <span className="font-black text-amber-300">{h.amount}P</span>
                              </div>
                            ))
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* 2-3: COMPACT MOBILE-FRIENDLY MULTI-FILTER & ACTION BAR */}
          <div className="space-y-2 rounded-2xl border border-slate-700/80 bg-[#121727]/95 p-2.5 sm:space-y-2.5 sm:p-3">
            {/* Row 1: Search + Sort + Mobile 2열/3열 Density Toggle + Desktop Pick CTA */}
            <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
              <div className="flex min-w-0 flex-1 items-center gap-1.5 sm:flex-initial sm:gap-2">
                <div className="flex min-w-0 flex-1 items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-2.5 py-1.5 sm:flex-initial sm:px-3">
                  <Search className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="이름·그룹·노래 검색..."
                    className="w-full min-w-0 bg-transparent text-xs font-medium text-white placeholder-slate-500 outline-none sm:w-44"
                  />
                </div>

                {/* Generation Pills (hidden on xs, moved to single scroll strip below on mobile) */}
                <div className="hidden items-center gap-1 sm:flex">
                  <button
                    type="button"
                    onClick={() => setGenFilter('all')}
                    className={`whitespace-nowrap rounded-lg px-2.5 py-1.5 text-xs font-extrabold ${
                      genFilter === 'all'
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    전체 ({availableIdols.length})
                  </button>
                  {settings.selectedGens.map((g) => (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setGenFilter(g)}
                      className={`whitespace-nowrap rounded-lg px-2 py-1.5 text-xs font-extrabold ${
                        genFilter === g
                          ? 'bg-cyan-400 text-slate-950'
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {g}G
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
                {/* Mobile 2열/3열 density switcher */}
                <button
                  type="button"
                  onClick={() => setMobileCols((c) => (c === 2 ? 3 : 2))}
                  className="whitespace-nowrap rounded-xl border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] font-black text-cyan-300 sm:hidden"
                >
                  {mobileCols === 2 ? '3열 보기' : '2열 보기'}
                </button>

                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-900 px-2 py-1.5 text-[11px] font-bold text-slate-200 outline-none focus:border-cyan-400 sm:px-2.5 sm:text-xs"
                >
                  <option value="ovr">OVR순</option>
                  <option value="vocal">보컬순</option>
                  <option value="dance">댄스순</option>
                  <option value="visual">비주얼순</option>
                  <option value="perf">퍼포먼스순</option>
                  <option value="variety">예능순</option>
                  <option value="group">그룹명순</option>
                </select>

                {selectedCandidate && (isMyStandardTurn || isMyNominationTurn) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (isMyStandardTurn) {
                        commitStandardPick(selectedCandidate, activeTeam);
                      } else if (isMyNominationTurn) {
                        startAuctionLot(selectedCandidate, activeTeam);
                      }
                    }}
                    className="animate-pulse-glow hidden items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-cyan-400 to-pink-400 px-4 py-1.5 text-xs font-black text-slate-950 shadow-lg hover:brightness-110 lg:flex"
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    <span>
                      {isMyNominationTurn
                        ? `📢 ${selectedCandidate.name} 호명`
                        : `⚡ ${selectedCandidate.name} 지명 확정`}
                    </span>
                  </button>
                )}
              </div>
            </div>

            {/* Row 2: Clean Wrapped Filter Strip on Mobile (Zero right-edge clipping!) */}
            <div className="space-y-1.5 border-t border-slate-800 pt-2 sm:space-y-0">
              {/* Mobile-only Generation Pills Row (fits 100% inside 390px!) */}
              <div className="flex flex-wrap items-center gap-1 sm:hidden">
                <button
                  type="button"
                  onClick={() => setGenFilter('all')}
                  className={`rounded-lg px-2 py-1 text-[10.5px] font-extrabold ${
                    genFilter === 'all'
                      ? 'bg-cyan-400 text-slate-950'
                      : 'bg-slate-800 text-slate-300'
                  }`}
                >
                  전체({availableIdols.length})
                </button>
                {settings.selectedGens.map((g) => (
                  <button
                    key={`m_${g}`}
                    type="button"
                    onClick={() => setGenFilter(g)}
                    className={`rounded-lg px-2 py-1 text-[10.5px] font-extrabold ${
                      genFilter === g
                        ? 'bg-cyan-400 text-slate-950'
                        : 'bg-slate-800 text-slate-300'
                    }`}
                  >
                    {g}G
                  </button>
                ))}
              </div>

              {/* Agency / Group / Wishlist / Unpicked Filters (wrapped cleanly inside 390px!) */}
              <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                <select
                  value={agencyFilter}
                  onChange={(e) => setAgencyFilter(e.target.value)}
                  className="min-w-0 max-w-[116px] rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-1 text-[10.5px] font-bold text-slate-200 outline-none focus:border-cyan-400 sm:max-w-none sm:px-2.5 sm:text-xs"
                >
                  <option value="all">🏢 소속사</option>
                  {agencyOptions.map((ag) => (
                    <option key={ag} value={ag}>
                      {ag}
                    </option>
                  ))}
                </select>

                <select
                  value={groupFilter}
                  onChange={(e) => setGroupFilter(e.target.value)}
                  className="min-w-0 max-w-[116px] rounded-lg border border-slate-700 bg-slate-900 px-1.5 py-1 text-[10.5px] font-bold text-slate-200 outline-none focus:border-cyan-400 sm:max-w-none sm:px-2.5 sm:text-xs"
                >
                  <option value="all">🎵 그룹({groupOptions.length})</option>
                  {groupOptions.map((grp) => (
                    <option key={grp} value={grp}>
                      {grp}
                    </option>
                  ))}
                </select>

                <button
                  type="button"
                  onClick={() => setOnlyWishlist((v) => !v)}
                  className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[10.5px] font-extrabold transition sm:px-2.5 sm:text-xs ${
                    onlyWishlist
                      ? 'border-amber-300 bg-amber-400 text-slate-950'
                      : 'border-amber-400/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                  }`}
                >
                  <Star className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${onlyWishlist ? 'fill-current' : ''}`} />
                  <span>찜({activeWishlistIdols.length})</span>
                </button>

                <button
                  type="button"
                  onClick={() => setOnlyUnpickedGroup((v) => !v)}
                  className={`shrink-0 whitespace-nowrap rounded-lg border px-2 py-1 text-[10.5px] font-extrabold transition sm:px-2.5 sm:text-xs ${
                    onlyUnpickedGroup
                      ? 'border-emerald-300 bg-emerald-400 text-slate-950'
                      : 'border-emerald-400/40 bg-emerald-500/10 text-emerald-200 hover:bg-emerald-500/20'
                  }`}
                >
                  🆕 0명
                </button>

                {(agencyFilter !== 'all' ||
                  groupFilter !== 'all' ||
                  onlyWishlist ||
                  onlyUnpickedGroup ||
                  search) && (
                  <button
                    type="button"
                    onClick={() => {
                      setAgencyFilter('all');
                      setGroupFilter('all');
                      setOnlyWishlist(false);
                      setOnlyUnpickedGroup(false);
                      setSearch('');
                    }}
                    className="shrink-0 whitespace-nowrap text-[10.5px] font-bold text-slate-400 underline hover:text-white sm:text-[11px]"
                  >
                    초기화
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* CANDIDATE PHOTO CARDS GRID — Fits cleanly inside 1 mobile viewport without page overflow! */}
          <div
            className={`mobile-scroll grid gap-1.5 overflow-y-auto pr-0.5 sm:grid-cols-2 sm:gap-3 sm:pr-1 md:grid-cols-3 xl:grid-cols-4 ${
              mobileCols === 3 ? 'grid-cols-3' : 'grid-cols-2'
            } ${
              isAuction && stage === 'drafting'
                ? lotIdol
                  ? 'max-h-[28dvh] sm:max-h-[34vh]'
                  : 'max-h-[46dvh] sm:max-h-[34vh]'
                : 'max-h-[calc(100dvh-295px)] sm:max-h-[65vh]'
            }`}
          >
            {filteredCandidates.map((idol) => {
              const draftedTeam = draftedByMap[idol.id];
              const groupBlocked =
                !draftedTeam &&
                (isMyStandardTurn || isMyNominationTurn) &&
                !canTeamDraftIdol(activeTeam, idol, settings.maxSameGroup);
              const isSelected = selectedCandidateId === idol.id;

              return (
                <div key={idol.id} className="relative">
                  <PhotoCard
                    idol={idol}
                    liveMaster={liveMaster}
                    onInspect={onInspect}
                    wishlisted={wishlistSet.has(idol.id)}
                    onToggleWishlist={toggleWishlist}
                    draftedBy={draftedTeam}
                    selected={isSelected}
                    compact={mobileCols === 3}
                    disabled={Boolean(draftedTeam) || groupBlocked}
                    onClick={() => {
                      if (draftedTeam || groupBlocked) return;
                      if (!isMyStandardTurn && !isMyNominationTurn) {
                        onInspect(idol);
                        return;
                      }
                      if (isSelected) {
                        if (isMyStandardTurn) {
                          commitStandardPick(idol, activeTeam);
                        } else if (isMyNominationTurn) {
                          startAuctionLot(idol, activeTeam);
                        }
                      } else {
                        setSelectedCandidateId(idol.id);
                      }
                    }}
                  />
                  {groupBlocked && (
                    <div className="pointer-events-none absolute inset-x-1 bottom-1 z-30 rounded border border-rose-500/50 bg-rose-950/90 px-1 py-0.5 text-center text-[9px] font-black text-rose-200 sm:inset-x-2 sm:bottom-2 sm:px-2 sm:text-[10px]">
                      그룹 {settings.maxSameGroup}명 제한
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT SIDEBAR (4 cols -> 3 xl): Split cleanly by mobileTab on phones! */}
        <div
          className={`flex flex-col gap-3 sm:gap-3.5 lg:col-span-4 xl:col-span-3 ${
            mobileTab === 'pool' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          {/* MY TEAM BALANCE & WISHLIST (shown on desktop OR mobileTab === 'myteam') */}
          <div className={`flex flex-col gap-3 ${mobileTab !== 'myteam' ? 'hidden lg:flex' : 'flex'}`}>
          {/* 2-2 + 1-1: MY TEAM REAL-TIME BALANCE MINI BAR & LIVE SYNERGIES */}
          {myTeam && (
            <div className="rounded-2xl border border-cyan-500/40 bg-[#121727]/95 p-3.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <AgencyLogo agency={myTeam.agency} size={24} />
                  <span className="text-xs font-black text-white">내 구단 실시간 전력</span>
                </div>
                <span className="rounded-md bg-amber-500/20 px-2 py-0.5 text-[11px] font-black text-amber-300">
                  OVR {myTeamStats.ovr || '-'}
                  {myTeamSynergies.totalBonus > 0 ? ` (+${myTeamSynergies.totalBonus})` : ''}
                </span>
              </div>

              {/* 5 Mini Stat Bars */}
              <div className="mt-2.5 grid grid-cols-5 gap-1.5">
                {STAT_META.map((s) => {
                  const v = myTeamStats.stats[s.key] || 0;
                  return (
                    <div key={s.key} className="rounded-lg bg-slate-900/90 p-1.5 text-center">
                      <div className="text-[9px] font-bold text-slate-400">{s.short}</div>
                      <div className="text-xs font-black" style={{ color: s.color }}>
                        {v || '-'}
                      </div>
                      <div className="mt-1 h-1 w-full overflow-hidden rounded-full bg-slate-800">
                        <div
                          className="h-full rounded-full"
                          style={{ width: `${Math.min(100, v)}%`, backgroundColor: s.color }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Weakest Hint & Positions */}
              <div className="mt-2 flex items-center gap-1.5 rounded-lg bg-slate-900/80 px-2.5 py-1.5 text-[11px] font-bold text-cyan-200">
                <AlertCircle className="h-3.5 w-3.5 shrink-0 text-amber-300" />
                <span className="truncate">{myWeakestHint}</span>
              </div>

              {/* Active Synergies (1-1) */}
              {myTeamSynergies.active.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {myTeamSynergies.active.map((syn) => (
                    <span
                      key={syn.id}
                      title={syn.desc}
                      className="rounded-md border border-emerald-400/45 bg-emerald-500/15 px-2 py-0.5 text-[10px] font-black text-emerald-200"
                    >
                      {syn.icon} {syn.title} +{syn.bonus}
                    </span>
                  ))}
                </div>
              )}
              {myTeamSynergies.near.length > 0 && (
                <div className="mt-1.5 text-[10px] font-semibold text-slate-400">
                  💡 {myTeamSynergies.near[0]}
                </div>
              )}
              {Object.keys(myTeamRoles).length > 0 && (
                <div className="mt-1.5 text-[10px] font-semibold text-slate-400">
                  확보 포지션:{' '}
                  {Object.values(myTeamRoles)
                    .map((r) => r.role)
                    .join(' · ')}
                </div>
              )}

              {/* 2-2: Secret Mission Live Progress Card (when missionsEnabled === true) */}
              {settings.missionsEnabled && gameState.missions?.[myTeam.id] && (() => {
                const mEval = evaluateSecretMission(
                  gameState.missions[myTeam.id],
                  myTeam.roster || []
                );
                if (!mEval) return null;
                return (
                  <div
                    className={`mt-2.5 rounded-xl border px-2.5 py-2 text-[11px] ${
                      mEval.done
                        ? 'border-amber-400/70 bg-amber-500/15 text-amber-100'
                        : 'border-violet-400/40 bg-violet-500/10 text-violet-100'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-1 font-black">
                      <span>
                        🎯 비밀 미션: {mEval.icon} {mEval.title}
                      </span>
                      <span
                        className={`shrink-0 rounded px-1.5 py-0.5 text-[9.5px] ${
                          mEval.done
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-slate-900/90 text-violet-200'
                        }`}
                      >
                        {mEval.done ? `✅ +${mEval.bonusPts}점` : mEval.progress}
                      </span>
                    </div>
                    <div className="mt-0.5 text-[10px] font-semibold opacity-80">{mEval.desc}</div>
                  </div>
                );
              })()}
            </div>
          )}

          {/* 2-1: WISHLIST AUTO-QUEUE PANEL */}
          <div className="rounded-2xl border border-amber-500/35 bg-[#121727]/95 p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-black text-amber-300">
                <Star className="h-3.5 w-3.5 fill-amber-300" />
                <span>⭐ 위시리스트 예약 큐 ({activeWishlistIdols.length})</span>
              </div>
              <span className="text-[10px] font-bold text-slate-400">시간 만료 시 1순위 자동픽</span>
            </div>

            {activeWishlistIdols.length === 0 ? (
              <div className="rounded-lg bg-slate-900/70 px-2.5 py-2 text-[11px] text-slate-400">
                카드의 ⭐ 버튼을 눌러 다음 픽 후보를 미리 찜해 두세요.
              </div>
            ) : (
              <div className="max-h-28 space-y-1 overflow-y-auto pr-1">
                {activeWishlistIdols.map((m, idx) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-1.5 rounded-lg bg-[#182036] px-2.5 py-1.5 text-xs"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (isMyStandardTurn) commitStandardPick(m, activeTeam);
                        else if (isMyNominationTurn) startAuctionLot(m, activeTeam);
                        else onInspect(m);
                      }}
                      className="flex min-w-0 flex-1 items-center gap-1.5 text-left"
                    >
                      <span className="font-mono text-[10px] font-black text-amber-300">
                        #{idx + 1}
                      </span>
                      <span className="truncate font-black text-white">{m.name}</span>
                      <span className="truncate text-[10px] text-slate-400">{m.group}</span>
                    </button>
                    <div className="flex items-center gap-0.5">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => moveWishlistUp(m.id)}
                          className="rounded p-0.5 text-slate-400 hover:bg-slate-700 hover:text-white"
                          title="우선순위 올리기"
                        >
                          <ChevronUp className="h-3.5 w-3.5" />
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => toggleWishlist(m.id)}
                        className="rounded p-0.5 text-slate-400 hover:bg-rose-500/20 hover:text-rose-300"
                        title="제거"
                      >
                        <Trash2 className="h-3 w-3" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          </div>

          {/* CLUBS & CHAT (shown on desktop OR mobileTab === 'clubs') */}
          <div className={`flex flex-col gap-3 ${mobileTab !== 'clubs' ? 'hidden lg:flex' : 'flex'}`}>
          {/* Clubs Standings */}
          <div className="rounded-2xl border border-slate-700/80 bg-[#121727]/95 p-3">
            <div className="mb-2 flex items-center justify-between">
              <div className="flex items-center gap-1.5 text-xs font-black text-cyan-300">
                <Users className="h-3.5 w-3.5" />
                <span>참가 구단 현황 ({orderedTeams.length})</span>
              </div>
              <span className="text-[11px] font-bold text-slate-400">목표 {settings.rounds}명</span>
            </div>

            <div className="max-h-44 space-y-1.5 overflow-y-auto pr-1">
              {orderedTeams.map((team, idx) => {
                const tStats = computeTeamStats(team.roster || []);
                const tSyn = computeTeamSynergies(team.roster || []);
                const isTurn = stage === 'drafting' && team.id === activeTeamId;
                return (
                  <div
                    key={team.id}
                    className={`rounded-xl border p-2 transition ${
                      isTurn
                        ? 'border-cyan-400 bg-cyan-500/15 shadow-[0_0_12px_rgba(34,211,238,0.2)]'
                        : 'border-slate-700/70 bg-[#171f34]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="text-[11px] font-black text-slate-400">{idx + 1}</span>
                        <AgencyLogo agency={team.agency} size={24} />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-white">{team.name}</div>
                          <div className="text-[10px] font-semibold text-slate-400">
                            {team.roster?.length || 0}/{settings.rounds}명 · OVR {tStats.ovr || '-'}
                            {tSyn.totalBonus > 0 ? ` (+${tSyn.totalBonus})` : ''}
                          </div>
                        </div>
                      </div>
                      {isAuction && (
                        <div className="flex shrink-0 items-center gap-1">
                          {team.agencyTier && (
                            <span
                              className={`rounded border px-1 py-0.5 text-[9px] font-black ${
                                getAgencyTierConfig(team.agencyTier).pillClass
                              }`}
                            >
                              {getAgencyTierConfig(team.agencyTier).shortBadge}
                            </span>
                          )}
                          <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-[11px] font-black text-amber-300">
                            {team.budget}P
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Real-Time Chat */}
          <div className="flex h-60 flex-col rounded-2xl border border-slate-700/80 bg-[#121727]/95 p-3">
            <div className="mb-1.5 text-xs font-black text-pink-300">💬 실시간 채팅 & 픽 피드</div>
            <div
              ref={chatContainerRef}
              className="flex-1 space-y-1.5 overflow-y-auto pr-1 text-xs"
            >
              {chat.length === 0 && (
                <div className="py-6 text-center text-slate-500">픽 기록과 채팅이 표시됩니다.</div>
              )}
              {chat.map((c) =>
                c.system ? (
                  <div
                    key={c.id}
                    className="rounded-lg bg-slate-800/80 px-2.5 py-1 text-[11px] font-bold text-cyan-200"
                  >
                    {c.text}
                  </div>
                ) : (
                  <div key={c.id} className="rounded-lg bg-[#19223a] px-2.5 py-1">
                    <span className="font-black text-pink-300">{c.sender}: </span>
                    <span className="text-slate-200">{c.text}</span>
                  </div>
                )
              )}
            </div>

            <form onSubmit={handleSendChat} className="mt-2 flex items-center gap-1.5">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="채팅 입력..."
                className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-white placeholder-slate-500 outline-none focus:border-cyan-400"
              />
              <button
                type="submit"
                className="rounded-xl bg-cyan-400 p-2 text-slate-950 hover:bg-cyan-300"
                aria-label="전송"
              >
                <Send className="h-3.5 w-3.5" />
              </button>
            </form>
          </div>
          </div>
        </div>
      </div>

      {/* MOBILE THUMB-REACHABLE FLOATING CONFIRM PICK BAR */}
      {selectedCandidate && (isMyStandardTurn || isMyNominationTurn) && (
        <div className="fixed inset-x-3 bottom-4 z-40 lg:hidden">
          <div className="flex items-center justify-between gap-2 rounded-2xl border-2 border-cyan-300 bg-[#0d1426]/95 px-3.5 py-2.5 shadow-[0_10px_40px_rgba(34,211,238,0.45)] backdrop-blur-md">
            <div className="min-w-0">
              <div className="text-[10px] font-black text-cyan-300">
                {selectedCandidate.group} · OVR {selectedCandidate.ovr}
              </div>
              <div className="truncate text-sm font-black text-white">{selectedCandidate.name}</div>
            </div>
            <button
              type="button"
              onClick={() => {
                if (isMyStandardTurn) {
                  commitStandardPick(selectedCandidate, activeTeam);
                } else if (isMyNominationTurn) {
                  startAuctionLot(selectedCandidate, activeTeam);
                }
              }}
              className="flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-gradient-to-r from-cyan-400 to-pink-400 px-4 py-2.5 text-xs font-black text-slate-950 shadow-lg"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>{isMyNominationTurn ? '📢 경매 호명' : '⚡ 지명 확정'}</span>
            </button>
          </div>
        </div>
      )}

      {/* FULL DRAFT BOARD MODAL */}
      <DraftBoardModal
        open={showBoard}
        onClose={() => setShowBoard(false)}
        teams={orderedTeams}
        picks={picks}
        rounds={settings.rounds}
        draftMode={settings.draftMode}
        onInspect={onInspect}
      />
    </div>
  );
}
