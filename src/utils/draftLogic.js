import { IDOLS, IDOL_MAP, STAT_META } from '../data/idols';
import { detectHiddenChemistries } from '../data/seasonContent';

// Auction anti-pass-abuse limits & Idol Agency Trust Preference System!
export const SOLO_FINALE_PASS_CAP = 2;
export function getAuctionPassLimit(rounds = 5) {
  return Math.max(4, Math.min(7, Number(rounds) || 5));
}

/**
 * Escalating Idol Preference Penalty as a club's Agency Trust drops from repeated passes:
 * - 0 passes (100%): 0P penalty — fair competition
 * - 1 pass:  -5P effective handicap — identical offers go to the higher-trust rival agency!
 * - 2 passes: -20P effective handicap — within 20P close margin, idol picks rival agency!
 * - 3 passes: -40P effective handicap — within 40P margin, idol picks rival agency!
 * - 4+ passes: -70P effective handicap — severe distrust; must outbid rival by 80P+!
 */
export function getAgencyTrustInfo(passUsed = 0, maxPassLimit = 5) {
  const used = Math.max(0, Number(passUsed) || 0);
  const cap = Math.max(1, Number(maxPassLimit) || 5);
  const rem = Math.max(0, cap - used);
  const trustPct = Math.max(0, Math.min(100, Math.round((rem / cap) * 100)));

  let penaltyP = 0;
  let tierLabel = '최상';
  let shortRule = '공정 경쟁 (페널티 0P)';
  let colorClass = 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200';

  if (used === 0) {
    penaltyP = 0;
    tierLabel = '최상';
    shortRule = '선호도 최상 (페널티 0P)';
    colorClass = 'border-emerald-400/45 bg-emerald-500/15 text-emerald-200';
  } else if (used === 1) {
    penaltyP = 5;
    tierLabel = '양호';
    shortRule = '동일 조건 시 타사 우선';
    colorClass = 'border-cyan-400/45 bg-cyan-500/15 text-cyan-200';
  } else if (used === 2) {
    penaltyP = 20;
    tierLabel = '주의';
    shortRule = '20P 근소 차면 타사 선택';
    colorClass = 'border-amber-400/55 bg-amber-500/20 text-amber-200';
  } else if (used === 3) {
    penaltyP = 40;
    tierLabel = '경고';
    shortRule = '40P 이내 차이면 타사 선택';
    colorClass = 'border-orange-400/60 bg-orange-500/20 text-orange-200';
  } else {
    penaltyP = 70;
    tierLabel = '위기';
    shortRule = '70P 이내 차이면 타사 선택!';
    colorClass = 'border-rose-400/70 bg-rose-500/25 text-rose-200 animate-pulse';
  }

  return { used, rem, cap, trustPct, penaltyP, tierLabel, shortRule, colorClass };
}

/**
 * Resolve the TRUE idol-preferred auction winner factoring in each club's Agency Trust penalty!
 * - `bidsByTeam`: { [teamId]: nominalBidAmount }
 * - `passUsedMap`: { [teamId]: passCount }
 * Higher `effectiveBid = nominalBid - penaltyP` wins; ties favor lower `penaltyP` (higher trust).
 */
export function resolveEffectiveAuctionWinner(bidsByTeam = {}, passUsedMap = {}, maxPassLimit = 5) {
  const entries = Object.entries(bidsByTeam || {})
    .map(([teamId, amt]) => {
      const nominal = Number(amt) || 0;
      const trust = getAgencyTrustInfo(passUsedMap?.[teamId] || 0, maxPassLimit);
      return {
        teamId,
        nominal,
        penaltyP: trust.penaltyP,
        trustPct: trust.trustPct,
        effective: nominal - trust.penaltyP
      };
    })
    .filter((e) => e.nominal >= 10);

  if (!entries.length) {
    return {
      winnerId: null,
      winnerNominal: 0,
      winnerEffective: 0,
      topNominalId: null,
      topNominal: 0,
      wasTrustUpset: false,
      gapP: 0,
      ranked: []
    };
  }

  const byNominal = [...entries].sort((a, b) => b.nominal - a.nominal || a.penaltyP - b.penaltyP);
  const byEffective = [...entries].sort(
    (a, b) => b.effective - a.effective || a.penaltyP - b.penaltyP || b.nominal - a.nominal
  );

  const winner = byEffective[0];
  const topNominal = byNominal[0];
  const wasTrustUpset = winner.teamId !== topNominal.teamId;
  const gapP = Math.max(0, topNominal.nominal - winner.nominal);

  return {
    winnerId: winner.teamId,
    winnerNominal: winner.nominal,
    winnerEffective: winner.effective,
    topNominalId: topNominal.teamId,
    topNominal: topNominal.nominal,
    wasTrustUpset,
    gapP,
    ranked: byEffective
  };
}

// Precompute real group sizes from our 206-idol DB for Mystery Idol Auction clues
const REAL_GROUP_SIZE_MAP = (() => {
  const counts = {};
  IDOLS.forEach((m) => {
    counts[m.group] = (counts[m.group] || 0) + 1;
  });
  return counts;
})();

const LARGE_GROUP_OVERRIDES = new Set([
  '아이브', '트와이스', '소녀시대', '엔믹스', '스테이씨', '오마이걸', '베이비몬스터',
  '케플러', '트리플에스', '하츠투하츠', '우주소녀', '러블리즈', '여자친구', '프로미스나인',
  '에이핑크', '티아라', 'AOA', '카라', '이즈나', 'A2O LITE'
]);

const BIG4_AGENCIES = new Set(['SM', 'JYP', 'YG', '어도어', '쏘스뮤직', '빌리프랩']);
const MID_TIER_AGENCIES = new Set([
  '스타쉽', '큐브', '웨이크원', '더블랙', '하이업', 'FNC', 'RBW', 'IST', 'WM', '울림'
]);

/**
 * Generate strictly fuzzy, real-fact-based Mystery Idol Auction clues!
 * Design rule: NEVER pinpoint a single idol ("얜가? 아닌가?" level cap — 3 broad real-world clues only).
 * Never exposes: photo, name, group, song, exact agency, exact gen, or exact OVR/stat numbers.
 */
export function generateMysteryIdolClues(idol) {
  if (!idol) return [];

  // Deterministic hash from idol.id so clues stay stable across renders
  let hash = 0;
  const keyStr = String(idol.id || idol.name || '');
  for (let i = 0; i < keyStr.length; i += 1) {
    hash = (hash * 31 + keyStr.charCodeAt(i)) >>> 0;
  }

  // Clue 1: Broad 2-generation era band + real group size band (~50~100 idols per bucket)
  const eraBand =
    idol.gen === 2
      ? '2~3세대 레전드 계보'
      : idol.gen === 3
        ? hash % 2 === 0
          ? '2~3세대 전성기 라인'
          : '3~4세대 황금기 라인'
        : idol.gen === 4
          ? hash % 2 === 0
            ? '3~4세대 황금기 라인'
            : '4~5세대 영건 라인'
          : '4~5세대 영건 라인';

  const dbCount = REAL_GROUP_SIZE_MAP[idol.group] || 5;
  const isLargeGroup = LARGE_GROUP_OVERRIDES.has(idol.group) || dbCount >= 6;
  const sizeBand = isLargeGroup ? '중대형(6인 이상) 그룹 출신' : '소수정예(4~5인조) 그룹 출신';

  // Clue 2: Real primary role axis (from top stat) + stat spread style (NO exact numbers!)
  const st = idol.stats || {};
  const entries = [
    { key: 'visual', val: st.visual || 80, label: '비주얼·센터 축 강점' },
    { key: 'vocal', val: st.vocal || 80, label: '보컬·음색 축 강점' },
    { key: 'dance', val: st.dance || 80, label: '댄스·안무 축 강점' },
    { key: 'perf', val: st.perf || 80, label: '무대 장악·랩/퍼포먼스 축' },
    { key: 'variety', val: st.variety || 80, label: '예능·입덕 매력 축' }
  ].sort((a, b) => b.val - a.val);

  const vals = entries.map((e) => e.val);
  const mean = vals.reduce((a, b) => a + b, 0) / vals.length;
  const stdDev = Math.sqrt(vals.reduce((s, v) => s + (v - mean) ** 2, 0) / vals.length);

  const primaryRole = entries[0]?.label || '올라운드 포지션';
  const styleProfile =
    stdDev <= 3.7
      ? '육각형 올라운더 성향'
      : vals[0] >= 92
        ? '확실한 특화 스페셜리스트형'
        : '팀 밸런스 실속형';

  // Clue 3: Broad agency scale (NEVER exact company!) + fuzzy stage-name length (NEVER initials!)
  const agencyBand = BIG4_AGENCIES.has(idol.agency)
    ? '대형(빅4 계열) 기획사 라인'
    : MID_TIER_AGENCIES.has(idol.agency)
      ? '중견·강호 기획사 라인'
      : '개성파·특화 기획사 라인';

  const cleanNameLen = String(idol.name || '').replace(/\s+/g, '').length;
  const nameLenBand = cleanNameLen <= 2 ? '활동명 2글자' : '활동명 3글자 이상';

  return [
    { icon: '✨', tag: '단서 1 · 활동 계보', text: `${eraBand} · ${sizeBand}` },
    { icon: '🎯', tag: '단서 2 · 무대 성향', text: `${primaryRole} · ${styleProfile}` },
    { icon: '🏢', tag: '단서 3 · 배경 힌트', text: `${agencyBand} · ${nameLenBand}` }
  ];
}

// 1) Independent AI Intelligence Difficulty (applies to ALL modes: Snake, 3R Reverse, Auction, Random + Trades!)
export const AI_DIFFICULTIES = {
  easy: {
    id: 'easy',
    label: '쉬움',
    badge: '🐣 AI 쉬움',
    shortBadge: '🐣 쉬움',
    desc: 'AI 스카우팅이 느슨하고 경매 입찰도 보수적이어서 높은 OVR 드림팀을 구성하기 수월합니다.',
    cardActive: 'border-emerald-400 bg-emerald-500/20 text-white shadow-[0_0_16px_rgba(52,211,153,0.25)]',
    badgeClass: 'border-emerald-400/50 bg-emerald-500/15 text-emerald-300'
  },
  normal: {
    id: 'normal',
    label: '보통',
    badge: '⚖️ AI 보통',
    shortBadge: '⚖️ 보통',
    desc: 'OVR·취약 포지션·시너지를 균형 있게 고려해 공정하게 경쟁하는 표준 AI 난이도입니다.',
    cardActive: 'border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_16px_rgba(34,211,238,0.25)]',
    badgeClass: 'border-cyan-400/50 bg-cyan-500/15 text-cyan-300'
  },
  hard: {
    id: 'hard',
    label: '어려움',
    badge: '🔥 AI 어려움',
    shortBadge: '🔥 어려움',
    desc: '고OVR 에이스 최우선 선점, 유저 히든 케미·약점 견제 픽(Deny), 프로 경매(미끼 호명·호가 압박)와 깐깐한 트레이드를 구사합니다.',
    cardActive: 'border-rose-400 bg-rose-500/20 text-white shadow-[0_0_18px_rgba(251,113,133,0.3)]',
    badgeClass: 'border-rose-400/60 bg-rose-500/20 text-rose-200'
  }
};

export function normalizeAiDifficulty(raw = 'normal') {
  if (raw === 'easy' || raw === 'small') return 'easy';
  if (raw === 'hard' || raw === 'major') return 'hard';
  return 'normal';
}

export function getAiDifficultyConfig(difficulty = 'normal') {
  return AI_DIFFICULTIES[normalizeAiDifficulty(difficulty)] || AI_DIFFICULTIES.normal;
}

// 2) Independent 3-Tier Agency Size Budget System (for Point Auction Mode C!)
export const AGENCY_BUDGET_TIERS = {
  small: {
    id: 'small',
    label: '중소 소속사',
    badge: '🌱 중소 소속사',
    shortBadge: '🌱 중소',
    budget: 800,
    desc: '초기 자본 800P · 알짜 가성비 픽으로 승부하는 언더독 기획사',
    cardActive: 'border-emerald-400 bg-emerald-500/20 text-white shadow-[0_0_14px_rgba(52,211,153,0.25)]',
    pillClass: 'border-emerald-400/45 bg-emerald-500/15 text-emerald-300'
  },
  mid: {
    id: 'mid',
    label: '중견 소속사',
    badge: '🏢 중견 소속사',
    shortBadge: '🏢 중견',
    budget: 1000,
    desc: '초기 자본 1,000P · 표준 균형 자본을 보유한 중견 기획사',
    cardActive: 'border-cyan-400 bg-cyan-500/20 text-white shadow-[0_0_14px_rgba(34,211,238,0.25)]',
    pillClass: 'border-cyan-400/45 bg-cyan-500/15 text-cyan-300'
  },
  major: {
    id: 'major',
    label: '대기업 소속사',
    badge: '👑 대기업 소속사',
    shortBadge: '👑 대기업',
    budget: 1300,
    desc: '초기 자본 1,300P · 빅4급 압도적 자본력으로 경매를 주도하는 대형 기획사',
    cardActive: 'border-amber-400 bg-amber-500/20 text-white shadow-[0_0_16px_rgba(251,191,36,0.3)]',
    pillClass: 'border-amber-400/55 bg-amber-500/20 text-amber-300'
  }
};

export function getAgencyTierConfig(tierId = 'mid') {
  return AGENCY_BUDGET_TIERS[tierId] || AGENCY_BUDGET_TIERS.mid;
}

const MAJOR_AGENCIES = new Set(['SM', 'JYP', 'YG', '어도어', '쏘스뮤직', '빌리프랩']);
const MID_AGENCIES = new Set(['스타쉽', '큐브', '웨이크원', '더블랙', '하이업', 'FNC', 'RBW', 'IST', 'WM']);

export function resolveAiAgencyTier(aiBudgetMode = 'mid', agencyId = '', index = 0) {
  if (aiBudgetMode === 'small' || aiBudgetMode === 'mid' || aiBudgetMode === 'major') {
    return aiBudgetMode;
  }
  // 'mixed': realistic K-POP ecosystem mix based on real agency scale (or rotating tiers)
  if (MAJOR_AGENCIES.has(agencyId)) return 'major';
  if (MID_AGENCIES.has(agencyId)) return 'mid';
  return ['major', 'mid', 'small'][index % 3];
}

export const DRAFT_MODES = {
  snake: {
    id: 'snake',
    code: 'A',
    name: '스네이크 드래프트',
    short: '스네이크',
    desc: '홀수 라운드 정순(1→N), 짝수 라운드 역순(N→1)으로 공정하게 지명합니다.'
  },
  reverse3: {
    id: 'reverse3',
    code: 'B',
    name: '3R 리버스 스네이크',
    short: '3R 리버스',
    desc: '1R 정순, 2R 역순, 3R도 역순으로 후순위 구단을 보정한 뒤 4R부터 스네이크로 진행합니다.'
  },
  auction: {
    id: 'auction',
    code: 'C',
    name: '포인트 경매 드래프트',
    short: '포인트 경매',
    desc: '초기 1,000P 예산으로 원하는 멤버를 실시간 입찰 경쟁해 영입합니다. (랜덤/직접 호명 지원)'
  },
  random: {
    id: 'random',
    code: 'D',
    name: '매 라운드 랜덤 순번',
    short: '매R 랜덤',
    desc: '매 라운드가 시작될 때마다 지명 순번이 새롭게 무작위 추첨되는 변수의 드래프트입니다.'
  }
};

export function shuffleArray(list) {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates full pick schedule (array of { pickNumber, round, slotInRound, teamId })
 * For non-auction modes (snake, reverse3, random)
 */
export function buildDraftSchedule(draftOrderTeamIds, rounds, draftMode, precomputedRoundOrders = null) {
  const schedule = [];
  const teamCount = draftOrderTeamIds.length;
  if (!teamCount || !rounds) return { schedule, roundOrders: [] };

  const roundOrders = [];
  let pickNumber = 1;

  for (let r = 1; r <= rounds; r += 1) {
    let order = [];
    if (draftMode === 'snake') {
      order = r % 2 === 1 ? [...draftOrderTeamIds] : [...draftOrderTeamIds].reverse();
    } else if (draftMode === 'reverse3') {
      // 1R 정순, 2R 역순, 3R 역순, 이후 4R 정순 / 5R 역순 ...
      if (r === 1) {
        order = [...draftOrderTeamIds];
      } else if (r === 2 || r === 3) {
        order = [...draftOrderTeamIds].reverse();
      } else {
        order = r % 2 === 0 ? [...draftOrderTeamIds] : [...draftOrderTeamIds].reverse();
      }
    } else if (draftMode === 'random') {
      if (precomputedRoundOrders && precomputedRoundOrders[r - 1]?.length === teamCount) {
        order = [...precomputedRoundOrders[r - 1]];
      } else {
        order = r === 1 ? [...draftOrderTeamIds] : shuffleArray(draftOrderTeamIds);
      }
    } else {
      order = [...draftOrderTeamIds];
    }

    roundOrders.push(order);

    order.forEach((teamId, idx) => {
      schedule.push({
        pickNumber,
        round: r,
        slotInRound: idx + 1,
        teamId
      });
      pickNumber += 1;
    });
  }

  return { schedule, roundOrders };
}

/**
 * Check if a team can draft an idol under same-group duplicate limit
 */
export function canTeamDraftIdol(team, idol, maxSameGroup = 0) {
  if (!team || !idol) return false;
  if (!maxSameGroup || maxSameGroup <= 0) return true;
  const count = (team.roster || []).reduce((sum, idolId) => {
    const member = IDOL_MAP[idolId];
    return member && member.group === idol.group ? sum + 1 : sum;
  }, 0);
  return count < maxSameGroup;
}

/**
 * Calculate maximum allowed bid for a team in auction mode so it can fill remaining slots (min 10P/slot)
 */
export function getMaxAllowedBid(team, totalRounds) {
  if (!team) return 0;
  const remainingAfterThis = Math.max(0, totalRounds - (team.roster?.length || 0) - 1);
  const reserve = remainingAfterThis * 10;
  return Math.max(0, (team.budget || 0) - reserve);
}

/**
 * Compute team stat averages & Team OVR
 */
export function computeTeamStats(rosterIds = []) {
  const members = rosterIds.map((id) => IDOL_MAP[id]).filter(Boolean);
  if (!members.length) {
    return {
      count: 0,
      ovr: 0,
      stats: { vocal: 0, dance: 0, visual: 0, perf: 0, variety: 0 },
      stdDev: 0
    };
  }

  const sums = { vocal: 0, dance: 0, visual: 0, perf: 0, variety: 0 };
  let ovrSum = 0;
  members.forEach((m) => {
    sums.vocal += m.stats.vocal;
    sums.dance += m.stats.dance;
    sums.visual += m.stats.visual;
    sums.perf += m.stats.perf;
    sums.variety += m.stats.variety;
    ovrSum += m.ovr;
  });

  const stats = {
    vocal: +(sums.vocal / members.length).toFixed(1),
    dance: +(sums.dance / members.length).toFixed(1),
    visual: +(sums.visual / members.length).toFixed(1),
    perf: +(sums.perf / members.length).toFixed(1),
    variety: +(sums.variety / members.length).toFixed(1)
  };

  const statVals = Object.values(stats);
  const mean = statVals.reduce((a, b) => a + b, 0) / statVals.length;
  const variance = statVals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / statVals.length;

  return {
    count: members.length,
    ovr: +(ovrSum / members.length).toFixed(1),
    stats,
    stdDev: +Math.sqrt(variance).toFixed(2)
  };
}

/**
 * Difficulty-aware Smart AI Draft Pick (easy / normal / hard — independent from budget!)
 * - easy: relaxed scouting, wider randomness (user can assemble high-OVR dream groups comfortably)
 * - normal: balanced OVR + weakest stat + synergy awareness
 * - hard: ruthless S-tier priority, exact synergy/Hidden-Chemistry simulation, AND anti-user Deny Picks!
 */
export function chooseAiPick(availableIdols, team, maxSameGroup = 0, options = {}) {
  const difficulty = normalizeAiDifficulty(options.difficulty);
  const { allTeams = [] } = options;
  const eligible = availableIdols.filter((idol) => canTeamDraftIdol(team, idol, maxSameGroup));
  const pool = eligible.length ? eligible : availableIdols;
  if (!pool.length) return null;

  const roster = team.roster || [];
  const teamStats = computeTeamStats(roster);
  const beforeSyn = roster.length > 0 ? computeTeamSynergies(roster) : { totalBonus: 0 };

  const sortedStats = [...STAT_META].sort(
    (a, b) => (teamStats.stats[a.key] || 0) - (teamStats.stats[b.key] || 0)
  );
  const weakestKey = teamStats.count > 0 ? sortedStats[0]?.key || 'visual' : 'visual';
  const secondWeakKey = teamStats.count > 0 ? sortedStats[1]?.key || 'vocal' : 'vocal';

  // EASY AI (쉬움): casual scouting, misses some top-tier aces
  if (difficulty === 'easy') {
    const scored = pool.map((idol) => {
      const needBonus = teamStats.count > 0 ? (idol.stats[weakestKey] || 80) * 0.14 : 0;
      const jitter = Math.random() * 11.5;
      return {
        idol,
        score: idol.ovr * 0.85 + needBonus + jitter
      };
    });
    scored.sort((a, b) => b.score - a.score);
    const topN = scored.slice(0, Math.min(7, scored.length));
    return topN[Math.floor(Math.random() * topN.length)].idol;
  }

  // Pre-compute human rival profiles for HARD AI anti-user Deny Picks!
  const humanTeams =
    difficulty === 'hard' ? (allTeams || []).filter((t) => !t.isAi && (t.roster?.length || 0) > 0) : [];
  const humanProfiles = humanTeams.map((ht) => {
    const hStats = computeTeamStats(ht.roster || []);
    const hSyn = computeTeamSynergies(ht.roster || []);
    const hWeak = [...STAT_META].sort(
      (a, b) => (hStats.stats[a.key] || 0) - (hStats.stats[b.key] || 0)
    )[0]?.key;
    return { team: ht, stats: hStats, syn: hSyn, weakKey: hWeak };
  });

  // Pre-filter top candidates by base score before running heavier synergy simulations
  const baseRanked = pool
    .map((idol) => {
      const needPrimary =
        teamStats.count > 0 ? (idol.stats[weakestKey] || 80) * (difficulty === 'hard' ? 0.42 : 0.28) : 0;
      const needSecondary =
        difficulty === 'hard' && teamStats.count >= 2
          ? (idol.stats[secondWeakKey] || 80) * 0.18
          : 0;
      const tierBoost =
        difficulty === 'hard'
          ? idol.ovr >= 92
            ? 4.2
            : idol.ovr >= 89
              ? 2.2
              : idol.ovr <= 82
                ? -3.0
                : 0
          : 0;
      const ovrWeight = difficulty === 'hard' ? 1.55 : 1.18;
      return {
        idol,
        base: idol.ovr * ovrWeight + needPrimary + needSecondary + tierBoost
      };
    })
    .sort((a, b) => b.base - a.base);

  const shortlist = baseRanked.slice(0, Math.min(difficulty === 'hard' ? 26 : 14, baseRanked.length));

  const finalScored = shortlist.map(({ idol, base }) => {
    let bonus = 0;

    // Exact synergy & Hidden Chemistry delta for AI's own roster
    if (roster.length > 0) {
      const afterSyn = computeTeamSynergies([...roster, idol.id]);
      const synDelta = Math.max(0, afterSyn.totalBonus - beforeSyn.totalBonus);
      bonus += synDelta * (difficulty === 'hard' ? 2.5 : 1.3);
    }

    // HARD AI: Anti-User Deny Pick (blocks user's Hidden Chemistries, weak-stat fixers & supergroup OVR!)
    if (difficulty === 'hard' && humanProfiles.length > 0) {
      let maxDeny = 0;
      humanProfiles.forEach(({ team: ht, stats: hStats, syn: hSyn, weakKey: hWeak }) => {
        if (!canTeamDraftIdol(ht, idol, maxSameGroup)) return;
        let deny = 0;
        if (idol.ovr >= 85) {
          const userAfterSyn = computeTeamSynergies([...(ht.roster || []), idol.id]);
          const userSynGain = userAfterSyn.totalBonus - hSyn.totalBonus;
          if (userSynGain >= 1.2) deny += Math.min(4.2, userSynGain * 1.65);
        }
        if (hWeak && (hStats.stats[hWeak] || 90) < 84 && (idol.stats[hWeak] || 0) >= 91) {
          deny += 2.2;
        }
        if (hStats.ovr >= 88.5 && idol.ovr >= 91) {
          deny += 2.6;
        }
        if (deny > maxDeny) maxDeny = deny;
      });
      bonus += maxDeny;
    }

    const jitter = difficulty === 'hard' ? Math.random() * 0.75 : Math.random() * 3.8;
    return { idol, score: base + bonus + jitter };
  });

  finalScored.sort((a, b) => b.score - a.score);

  if (difficulty === 'hard') {
    // Hard AI is razor-sharp: almost always snipes #1 optimal pick!
    return finalScored[0].idol;
  }

  const topN = finalScored.slice(0, Math.min(3, finalScored.length));
  return topN[Math.floor(Math.random() * topN.length)].idol;
}

/**
 * Difficulty-aware AI Auction Nomination
 * - hard: mixes own-ace nominations with "Budget Drain Traps" targeting idols the human player wants!
 */
export function chooseAiNomination(availableIdols, team, maxSameGroup = 0, options = {}) {
  const difficulty = normalizeAiDifficulty(options.difficulty);
  const { allTeams = [] } = options;

  if (difficulty === 'hard' && Math.random() < 0.45) {
    const richHumans = (allTeams || []).filter(
      (t) => !t.isAi && (t.budget || 0) >= 350 && (t.roster?.length || 0) < 9
    );
    if (richHumans.length > 0) {
      // Nominate a high-profile star (OVR 89+) that the human player will fiercely bid on to drain their budget!
      const baitPool = availableIdols
        .filter((i) => i.ovr >= 89)
        .sort((a, b) => b.ovr - a.ovr)
        .slice(0, 12);
      if (baitPool.length > 0) {
        const targetHuman = richHumans[0];
        const hSyn = computeTeamSynergies(targetHuman.roster || []);
        const scoredBait = baitPool.map((idol) => {
          const synGain =
            (targetHuman.roster?.length || 0) > 0
              ? computeTeamSynergies([...(targetHuman.roster || []), idol.id]).totalBonus -
                hSyn.totalBonus
              : 0;
          return { idol, score: idol.ovr + synGain * 3.2 + Math.random() * 2.5 };
        });
        scoredBait.sort((a, b) => b.score - a.score);
        return scoredBait[0].idol;
      }
    }
  }

  return chooseAiPick(availableIdols, team, maxSameGroup, options);
}

/**
 * Difficulty-aware AI Auction Valuation (independent from agency budget tier!)
 * - easy: conservative valuation, easier for user to win bargains
 * - normal: balanced market valuation with synergy consideration
 * - hard: scarcity-aware, synergy-precise, budget-disciplined, AND drives up prices when user tries to steal stars cheaply!
 */
export function computeAiBidTarget(idol, team, totalRounds, options = {}) {
  if (!idol || !team) return 0;
  const difficulty = normalizeAiDifficulty(options.difficulty);
  const {
    allTeams = [],
    availableIdols = [],
    currentBid = 10,
    highestBidderId = null,
    isBlind = false,
    isMystery = false
  } = options;

  const maxAllowed = getMaxAllowedBid(team, totalRounds);
  if (maxAllowed < 10) return 0;

  // In Mystery Idol Auction, AI cannot X-ray exact OVR — it guesses from noisy clue tier!
  const effectiveOvr = isMystery
    ? Math.max(
        77,
        Math.min(
          94,
          idol.ovr +
            (Math.random() - 0.5) * (difficulty === 'hard' ? 5.5 : difficulty === 'easy' ? 11 : 8.5)
        )
      )
    : idol.ovr;

  const roster = team.roster || [];
  const slotsLeft = Math.max(1, totalRounds - roster.length);
  const avgPerSlot = (team.budget || 0) / slotsLeft;

  // Compute exact synergy & weak-stat fit boost for this AI club (muted in Mystery mode since identity is hidden!)
  let fitMultiplier = 1.0;
  if (roster.length > 0 && !isMystery) {
    const beforeSyn = computeTeamSynergies(roster);
    const afterSyn = computeTeamSynergies([...roster, idol.id]);
    const synDelta = Math.max(0, afterSyn.totalBonus - beforeSyn.totalBonus);
    const tStats = computeTeamStats(roster);
    const weakestKey = [...STAT_META].sort(
      (a, b) => (tStats.stats[a.key] || 0) - (tStats.stats[b.key] || 0)
    )[0]?.key;
    const weakBonus = weakestKey && (idol.stats[weakestKey] || 0) >= 90 ? 0.12 : 0;
    fitMultiplier += Math.min(0.38, synDelta * (difficulty === 'hard' ? 0.14 : 0.08) + weakBonus);
  }

  if (difficulty === 'easy') {
    const tierFactor = Math.max(0.32, Math.min(1.85, 0.42 + (effectiveOvr - 79) * 0.11));
    const noise = 0.78 + Math.random() * 0.24;
    const rawTarget = Math.round((avgPerSlot * tierFactor * fitMultiplier * 0.84 * noise) / 10) * 10;
    return Math.max(10, Math.min(maxAllowed, rawTarget));
  }

  if (difficulty === 'normal') {
    const tierFactor = Math.max(0.35, Math.min(2.45, 0.46 + (effectiveOvr - 78) * 0.145));
    const noise = 0.88 + Math.random() * 0.24;
    const rawTarget = Math.round((avgPerSlot * tierFactor * fitMultiplier * noise) / 10) * 10;
    return Math.max(10, Math.min(maxAllowed, rawTarget));
  }

  // HARD AI (프로 경매 AI!)
  const totalOpenSlots = (allTeams || []).reduce(
    (sum, t) => sum + Math.max(0, totalRounds - (t.roster?.length || 0)),
    0
  );
  const eliteLeft = (availableIdols || []).filter((i) => i.ovr >= 91).length;
  const scarcityBoost =
    effectiveOvr >= 91 && totalOpenSlots > 0
      ? eliteLeft <= Math.max(3, totalOpenSlots * 0.45)
        ? 1.22
        : 1.1
      : 1.0;

  const tierFactor =
    effectiveOvr <= 83
      ? Math.max(0.28, 0.34 + (effectiveOvr - 78) * 0.05)
      : Math.max(0.65, Math.min(2.95, 0.62 + (effectiveOvr - 81) * 0.175));

  const noise = isBlind ? 0.96 + Math.random() * 0.18 : 0.94 + Math.random() * 0.14;
  let target = Math.round((avgPerSlot * tierFactor * fitMultiplier * scarcityBoost * noise) / 10) * 10;

  // Anti-Bargain Bid Driving: never let a human player steal an OVR 88+ ace for cheap!
  const highestTeam = (allTeams || []).find((t) => t.id === highestBidderId);
  if (highestTeam && !highestTeam.isAi && effectiveOvr >= 88) {
    const fairFloor = Math.round((avgPerSlot * (0.72 + (effectiveOvr - 87) * 0.22)) / 10) * 10;
    if (currentBid < fairFloor) {
      target = Math.max(target, fairFloor);
    }
  }

  if (isBlind && effectiveOvr >= 89) {
    target += Math.random() < 0.6 ? 20 : 10;
  }

  return Math.max(10, Math.min(maxAllowed, target));
}

/**
 * Auto-assign 6 Official KOR Positions for a team's roster
 * (센터, 메인보컬, 메인댄서, 메인래퍼, 예능 에이스, 리더)
 */
export function assignTeamPositions(rosterIds = []) {
  const members = rosterIds.map((id) => IDOL_MAP[id]).filter(Boolean);
  if (!members.length) return {};

  const roleDefs = [
    {
      role: '센터',
      badge: 'CENTER',
      color: 'from-pink-500 to-rose-500',
      score: (m) => m.stats.visual * 0.52 + m.stats.perf * 0.24 + m.ovr * 0.24
    },
    {
      role: '메인보컬',
      badge: 'MAIN VOCAL',
      color: 'from-sky-500 to-cyan-500',
      score: (m) => m.stats.vocal * 0.8 + m.ovr * 0.2
    },
    {
      role: '메인댄서',
      badge: 'MAIN DANCER',
      color: 'from-violet-500 to-purple-500',
      score: (m) => m.stats.dance * 0.8 + m.stats.perf * 0.2
    },
    {
      role: '메인래퍼',
      badge: 'MAIN RAPPER',
      color: 'from-amber-500 to-orange-500',
      score: (m) => m.stats.perf * 0.78 + m.stats.dance * 0.22
    },
    {
      role: '예능 에이스',
      badge: 'VARIETY ACE',
      color: 'from-emerald-500 to-teal-500',
      score: (m) => m.stats.variety * 0.82 + m.ovr * 0.18
    },
    {
      role: '리더',
      badge: 'LEADER',
      color: 'from-yellow-400 to-amber-500',
      score: (m) => m.ovr * 0.55 + m.stats.vocal * 0.15 + m.stats.variety * 0.15 + (6 - m.gen) * 1.4
    }
  ];

  const assignedMap = {}; // idolId -> roleObj
  const usedIds = new Set();

  roleDefs.forEach((def) => {
    const candidates = members.filter((m) => !usedIds.has(m.id));
    const pool = candidates.length ? candidates : members;
    const best = [...pool].sort((a, b) => def.score(b) - def.score(a))[0];
    if (best) {
      usedIds.add(best.id);
      if (!assignedMap[best.id]) {
        assignedMap[best.id] = def;
      }
    }
  });

  return assignedMap;
}

/**
 * Compute 7 Official KOR Awards (MAMA-Style Ceremony):
 * - 4 Individual Idol Awards: 비주얼 원탑상, 보컬 차력쇼상, 예능 치트키상, 최고의 가성비 픽상
 * - 2 Team Awards: 베스트 퍼포먼스 팀상, 밸런스 드림팀상
 * - 1 Grand Prize (Daesang, Team Award): KOR 2026 올해의 걸그룹 대상
 */
export function computeAwards(
  teams = [],
  picks = [],
  draftMode = 'snake',
  brandingMap = {},
  showResultsMap = {}
) {
  const enrichedTeams = teams.map((t) => {
    const computed = computeTeamStats(t.roster || []);
    const synergy = computeTeamSynergies(t.roster || []);
    const brand = brandingMap[t.id] || { groupName: t.name, conceptId: 'highteen' };
    const brandEval = evaluateGroupBranding(brand.groupName, brand.conceptId, computed);

    // Count music show wins & average broadcast score if shows were played
    let showWins = 0;
    let showScoreBonus = 0;
    Object.values(showResultsMap || {}).forEach((sr) => {
      if (sr?.winner?.team?.id === t.id) showWins += 1;
      const entry = sr?.entries?.find((e) => e.team.id === t.id);
      if (entry) showScoreBonus += entry.total / 4000;
    });

    const daesangScore = +(
      computed.ovr +
      synergy.totalBonus * 0.45 +
      brandEval.bonus * 0.6 +
      showWins * 0.9 +
      showScoreBonus * 0.25
    ).toFixed(2);

    return {
      ...t,
      displayName: brand.groupName?.trim() || t.name,
      conceptId: brand.conceptId || 'highteen',
      computed,
      synergy,
      brandEval,
      showWins,
      daesangScore
    };
  });

  const validTeams = enrichedTeams.filter((t) => t.computed.count > 0);
  if (!validTeams.length) return [];

  const teamLookup = enrichedTeams.reduce((acc, t) => {
    acc[t.id] = t;
    return acc;
  }, {});

  // Gather all drafted individual idols with their owning team
  const draftedMembers = [];
  validTeams.forEach((team) => {
    (team.roster || []).forEach((idolId) => {
      const idol = IDOL_MAP[idolId];
      if (idol) draftedMembers.push({ idol, team });
    });
  });

  // 4 Individual Awards
  const bestVisualInd = [...draftedMembers].sort(
    (a, b) => b.idol.stats.visual - a.idol.stats.visual || b.idol.ovr - a.idol.ovr
  )[0];
  const bestVocalInd = [...draftedMembers].sort(
    (a, b) => b.idol.stats.vocal - a.idol.stats.vocal || b.idol.ovr - a.idol.ovr
  )[0];
  const bestVarietyInd = [...draftedMembers].sort(
    (a, b) => b.idol.stats.variety - a.idol.stats.variety || b.idol.ovr - a.idol.ovr
  )[0];

  // Value Pick (Individual Idol Award)
  let bestValue = null;
  let bestValueScore = -Infinity;
  picks.forEach((p, idx) => {
    const idol = IDOL_MAP[p.idolId];
    const team = teamLookup[p.teamId];
    if (!idol || !team) return;
    let score = 0;
    let detail = '';
    if (draftMode === 'auction') {
      const price = Math.max(10, p.price || 10);
      score = (idol.ovr - 70) * 10 - price * 0.28;
      detail = `OVR ${idol.ovr} · ${price}P 초가성비 낙찰`;
    } else {
      const roundWeight = p.round || Math.floor(idx / Math.max(1, teams.length)) + 1;
      score = idol.ovr + roundWeight * 1.9;
      detail = `${roundWeight}R 지명 · OVR ${idol.ovr} 스틸 픽`;
    }
    if (score > bestValueScore) {
      bestValueScore = score;
      bestValue = { team, idol, detail };
    }
  });
  if (!bestValue && draftedMembers[0]) {
    bestValue = {
      team: draftedMembers[0].team,
      idol: draftedMembers[0].idol,
      detail: `OVR ${draftedMembers[0].idol.ovr} 핵심 영입`
    };
  }

  // 2 Team Awards
  const topPerfTeam = [...validTeams].sort(
    (a, b) =>
      b.computed.stats.dance +
      b.computed.stats.perf -
      (a.computed.stats.dance + a.computed.stats.perf)
  )[0];

  const topBalanceTeam = [...validTeams].sort(
    (a, b) =>
      b.computed.ovr - b.computed.stdDev * 1.6 - (a.computed.ovr - a.computed.stdDev * 1.6)
  )[0];

  // Grand Prize (MAMA-Style Daesang — Team Award)
  const daesangTeam = [...validTeams].sort((a, b) => b.daesangScore - a.daesangScore)[0];

  return [
    {
      id: 'visual',
      scope: 'individual',
      trophyType: 'tiara',
      title: '비주얼 원탑상',
      subtitle: 'BEST VISUAL ICON · 개인상',
      icon: '👑',
      accent: 'from-pink-500/25 to-rose-500/10 border-pink-400/60',
      winnerIdol: bestVisualInd?.idol,
      winnerTeam: bestVisualInd?.team,
      metric: `비주얼 ${bestVisualInd?.idol?.stats.visual} · OVR ${bestVisualInd?.idol?.ovr}`
    },
    {
      id: 'vocal',
      scope: 'individual',
      trophyType: 'mic',
      title: '보컬 차력쇼상',
      subtitle: 'BEST VOCALIST · 개인상',
      icon: '🎤',
      accent: 'from-sky-500/25 to-cyan-500/10 border-sky-400/60',
      winnerIdol: bestVocalInd?.idol,
      winnerTeam: bestVocalInd?.team,
      metric: `보컬 ${bestVocalInd?.idol?.stats.vocal} · OVR ${bestVocalInd?.idol?.ovr}`
    },
    {
      id: 'variety',
      scope: 'individual',
      trophyType: 'star',
      title: '예능 치트키상',
      subtitle: 'BEST ENTERTAINER · 개인상',
      icon: '✨',
      accent: 'from-emerald-500/25 to-teal-500/10 border-emerald-400/60',
      winnerIdol: bestVarietyInd?.idol,
      winnerTeam: bestVarietyInd?.team,
      metric: `예능/매력 ${bestVarietyInd?.idol?.stats.variety} · OVR ${bestVarietyInd?.idol?.ovr}`
    },
    {
      id: 'value',
      scope: 'individual',
      trophyType: 'gem',
      title: '최고의 가성비 픽상',
      subtitle: 'BEST VALUE STEAL · 개인상',
      icon: '💎',
      accent: 'from-cyan-500/25 to-indigo-500/10 border-cyan-400/60',
      winnerIdol: bestValue?.idol,
      winnerTeam: bestValue?.team,
      metric: bestValue?.detail || ''
    },
    {
      id: 'perf',
      scope: 'team',
      trophyType: 'flame',
      title: '베스트 퍼포먼스 팀상',
      subtitle: 'BEST PERFORMANCE GROUP · 팀상',
      icon: '🔥',
      accent: 'from-orange-500/25 to-amber-500/10 border-orange-400/60',
      winnerTeam: topPerfTeam,
      metric: `팀 댄스+퍼포먼스 ${((topPerfTeam.computed.stats.dance + topPerfTeam.computed.stats.perf) / 2).toFixed(1)}`
    },
    {
      id: 'balance',
      scope: 'team',
      trophyType: 'scales',
      title: '밸런스 드림팀상',
      subtitle: 'BEST BALANCED ROSTER · 팀상',
      icon: '⚖️',
      accent: 'from-violet-500/25 to-purple-500/10 border-violet-400/60',
      winnerTeam: topBalanceTeam,
      metric: `팀 OVR ${topBalanceTeam.computed.ovr} · 5대 스탯 편차 ${topBalanceTeam.computed.stdDev}`
    },
    {
      id: 'daesang',
      scope: 'daesang',
      trophyType: 'daesang',
      title: 'KOR 2026 올해의 걸그룹 대상',
      subtitle: 'ARTIST OF THE YEAR · GRAND PRIZE (DAESANG)',
      icon: '🏆',
      accent: 'from-amber-400/35 via-yellow-500/20 to-pink-500/20 border-amber-300',
      winnerTeam: daesangTeam,
      metric: `종합 지수 ${daesangTeam.daesangScore} · 팀 OVR ${daesangTeam.computed.ovr}${
        daesangTeam.showWins > 0 ? ` · 음방 ${daesangTeam.showWins}관왕` : ''
      }`
    }
  ];
}

/**
 * Compute Active & Upcoming Team Synergies / Chemistry Bonuses (1-1)
 */
export function computeTeamSynergies(rosterIds = []) {
  const members = rosterIds.map((id) => IDOL_MAP[id]).filter(Boolean);
  const active = [];
  const near = [];

  if (!members.length) {
    return { active, near, totalBonus: 0 };
  }

  // 1) Agency Chemistry (same agency 3+ or 5+)
  const agencyCounts = {};
  members.forEach((m) => {
    agencyCounts[m.agency] = (agencyCounts[m.agency] || 0) + 1;
  });
  const topAgency = Object.entries(agencyCounts).sort((a, b) => b[1] - a[1])[0];
  if (topAgency) {
    const [ag, cnt] = topAgency;
    if (cnt >= 5) {
      active.push({
        id: 'agency_5',
        icon: '🏢',
        title: `${ag} 패밀리십`,
        desc: `${ag} 소속 ${cnt}인 결집`,
        bonus: 2.2
      });
    } else if (cnt >= 3) {
      active.push({
        id: 'agency_3',
        icon: '🏢',
        title: `${ag} 소속사 케미`,
        desc: `${ag} 소속 ${cnt}인 조합`,
        bonus: 1.4
      });
    } else if (cnt === 2) {
      near.push(`${ag} 1명 더 영입 시 소속사 케미 (+1.4)`);
    }
  }

  // 2) All-Generation Synergy (2, 3, 4, 5 all present)
  const gens = new Set(members.map((m) => m.gen));
  if (gens.size === 4) {
    active.push({
      id: 'all_gen',
      icon: '🌈',
      title: '올제너레이션',
      desc: '2~5세대 전원 보유',
      bonus: 2.0
    });
  } else if (gens.size === 3) {
    const missingGen = [2, 3, 4, 5].find((g) => !gens.has(g));
    if (missingGen) near.push(`${missingGen}세대 1명 추가 시 올제너레이션 (+2.0)`);
  }

  // 3) Same Group Duo / Trio
  const groupCounts = {};
  members.forEach((m) => {
    groupCounts[m.group] = (groupCounts[m.group] || 0) + 1;
  });
  const topGroup = Object.entries(groupCounts).sort((a, b) => b[1] - a[1])[0];
  if (topGroup && topGroup[1] >= 2) {
    const [grp, cnt] = topGroup;
    active.push({
      id: 'group_duo',
      icon: '💞',
      title: `${grp} 찐케미`,
      desc: `원조 ${grp} ${cnt}인 동반 합류`,
      bonus: cnt >= 3 ? 1.6 : 1.0
    });
  }

  // 4) Vocal Powerhouse (2+ members with vocal >= 92)
  const vocalAces = members.filter((m) => m.stats.vocal >= 92).length;
  if (vocalAces >= 2) {
    active.push({
      id: 'vocal_duo',
      icon: '🎤',
      title: '화음 폭격기',
      desc: `보컬 92+ 에이스 ${vocalAces}인`,
      bonus: 1.2
    });
  } else if (vocalAces === 1) {
    near.push('보컬 92+ 1명 더 영입 시 화음 폭격기 (+1.2)');
  }

  // 5) Knife-Like Dance Avengers (2+ members with dance >= 92)
  const danceAces = members.filter((m) => m.stats.dance >= 92).length;
  if (danceAces >= 2) {
    active.push({
      id: 'dance_duo',
      icon: '⚡',
      title: '칼군무 어벤져스',
      desc: `댄스 92+ 에이스 ${danceAces}인`,
      bonus: 1.2
    });
  }

  // 6) Visual Shock (2+ members with visual >= 95)
  const visualAces = members.filter((m) => m.stats.visual >= 95).length;
  if (visualAces >= 2) {
    active.push({
      id: 'visual_shock',
      icon: '👑',
      title: '비주얼 쇼크',
      desc: `비주얼 95+ 센터급 ${visualAces}인`,
      bonus: 1.2
    });
  }

  // 7) Variety Squad (2+ members with variety >= 92)
  const varAces = members.filter((m) => m.stats.variety >= 92).length;
  if (varAces >= 2) {
    active.push({
      id: 'variety_squad',
      icon: '✨',
      title: '예능 치트키단',
      desc: `예능 92+ 멤버 ${varAces}인`,
      bonus: 1.0
    });
  }

  // 8) 3-3 Iconic Real K-POP Duo/Trio Hidden Chemistries!
  const hiddenChems = detectHiddenChemistries(rosterIds);
  hiddenChems.forEach((chem) => {
    active.push({
      id: chem.id,
      icon: '🌟',
      title: chem.title,
      desc: '히든 레전드 케미 발동!',
      bonus: chem.bonus,
      isHiddenChem: true
    });
  });

  const totalBonus = +active.reduce((s, x) => s + x.bonus, 0).toFixed(1);
  return { active, near: near.slice(0, 3), hiddenChems, totalBonus };
}

/**
 * Dream Girl Group Concept & Branding System (3-1)
 * Custom group name + concept actually affects effective team rating & music show battles!
 */
export const CONCEPT_PRESETS = [
  {
    id: 'highteen',
    label: '🌊 청량 하이틴',
    primaryStat: 'visual',
    secondaryStat: 'vocal',
    keywords: ['블루', '서머', '샤인', '러브', '하트', '드림', '별', '스타', '블룸', '청량', '스카이', '선', '키스', 'bloom', 'love', 'dream', 'star', 'sky', 'shine', 'heart', 'pure', 'sunny', 'youth', 'pink']
  },
  {
    id: 'girlcrush',
    label: '🔥 걸크러시 · 쇠맛',
    primaryStat: 'perf',
    secondaryStat: 'dance',
    keywords: ['블랙', '네온', '노바', '크러시', '파이어', '레드', '퀸', '크라운', '아이언', '메탈', '다크', '스파크', 'black', 'neon', 'nova', 'crush', 'fire', 'queen', 'crown', 'dark', 'x', 'velvet', 'savage', 'cyber', 'vibe']
  },
  {
    id: 'vocaldiva',
    label: '🎤 보컬 디바 · 몽환',
    primaryStat: 'vocal',
    secondaryStat: 'visual',
    keywords: ['소울', '보이스', '하모니', '멜로디', '문', '루나', '실버', '엔젤', '벨벳', '디바', '아리아', '오라', 'soul', 'voice', 'harmony', 'melody', 'moon', 'luna', 'angel', 'diva', 'aria', 'aura', 'muse', 'echo']
  },
  {
    id: 'kitschpop',
    label: '✨ 키치 · 예능돌',
    primaryStat: 'variety',
    secondaryStat: 'dance',
    keywords: ['팝', '키치', '펀', '해피', '캔디', '버블', '스위트', '윙크', '팡', '비타민', '피치', '베리', 'pop', 'kitsch', 'fun', 'happy', 'candy', 'bubble', 'sweet', 'wink', 'peach', 'berry', 'hi', 'zzang', 'kor']
  }
];

export function evaluateGroupBranding(groupName = '', conceptId = 'highteen', teamStats = null) {
  const cleanName = (groupName || '').trim();
  const concept = CONCEPT_PRESETS.find((c) => c.id === conceptId) || CONCEPT_PRESETS[0];
  const stats = teamStats?.stats || { vocal: 88, dance: 88, visual: 88, perf: 88, variety: 88 };

  let bonus = 0;
  const reasons = [];

  // 1) Roster-to-Concept Fit (+0.4 ~ +1.1) calibrated to realistic 72..95 stat scale
  const fitAvg = (stats[concept.primaryStat] * 0.65 + stats[concept.secondaryStat] * 0.35);
  if (fitAvg >= 88.5) {
    bonus += 1.1;
    reasons.push(`로스터-콘셉트 최상 매칭 (+1.1)`);
  } else if (fitAvg >= 83.5) {
    bonus += 0.8;
    reasons.push(`로스터-콘셉트 우수 매칭 (+0.8)`);
  } else {
    bonus += 0.4;
    reasons.push(`콘셉트 기본 시너지 (+0.4)`);
  }

  // 2) Group Name Quality & Keyword Resonance (+0.2 ~ +0.9)
  if (cleanName.length >= 2) {
    const lower = cleanName.toLowerCase();
    const matchedConcept = CONCEPT_PRESETS.find((c) =>
      c.keywords.some((kw) => lower.includes(kw))
    );
    if (matchedConcept && matchedConcept.id === concept.id) {
      bonus += 0.9;
      reasons.push(`그룹명 '${cleanName}' × ${concept.label} 찰떡 네이밍 (+0.9)`);
    } else if (matchedConcept) {
      bonus += 0.5;
      reasons.push(`그룹명 '${cleanName}' 개성 키워드 (+0.5)`);
    } else if (cleanName.length >= 2 && cleanName.length <= 14) {
      // Short, catchy K-POP group name bonus (e.g. IVE, AESPA, LE SSERAFIM, KOR-X)
      const hasAlphaOrNum = /[a-zA-Z0-9]/.test(cleanName);
      const nameBonus = hasAlphaOrNum ? 0.6 : 0.4;
      bonus += nameBonus;
      reasons.push(`임팩트 그룹 네이밍 (+${nameBonus})`);
    }
  }

  return {
    concept,
    groupName: cleanName,
    bonus: +Math.min(2.0, bonus).toFixed(1),
    reasons
  };
}

/**
 * Generate a roster-aware, non-repeating K-POP Debut Group Name for AI clubs
 * Inspects drafted members (agencies, original groups, concept, generations, center)
 * so AI team names feel connected to their roster and avoid repetition.
 */
const AI_NAME_POOLS = {
  highteen: [
    'BLOOM STAR', 'SKY RIBBON', 'DEAR YOUTH', 'SUNNY WAVE', 'PURE HEARTS',
    'CLOUD NINE', 'CHERRY BLOOM', 'DREAMY SKY', 'SUMMER KISS', 'SHINING US',
    'PASTEL DAY', 'STARRY LOVE', 'BLUE BREEZE', 'PEARL BLOOM'
  ],
  girlcrush: [
    'NEON NOVA', 'BLACK CROWN', 'CYBER VIBE', 'CRIMSON X', 'SAVAGE QUEEN',
    'METAL PULSE', 'DARK FLAME', 'IRON VELVET', 'APEX SPARK', 'OBSIDIAN',
    'RED ECLIPSE', 'VORTEX NINE', 'CHROME SIREN', 'ZERO LIMIT'
  ],
  vocaldiva: [
    'LUNA HARMONY', 'ARIA SOL', 'VELVET AURA', 'SILVER ECHO', 'ANGEL VOICE',
    'SERAPHIM MOON', 'MELODY MUSE', 'CELESTIA', 'NOCTURNE', 'GOLDEN CHORD',
    'DREAM DIVA', 'AETHER SOUL', 'SOLARIS', 'IVORY NOTE'
  ],
  kitschpop: [
    'KITSCH POP', 'CANDY WINK', 'BUBBLE FIZZ', 'PEACH PANG', 'HAPPY BERRY',
    'VITAMIN HI', 'POPCORN CLUB', 'SWEET ZING', 'LUCKY CHARM', 'FIZZY STAR',
    'NEON CANDY', 'WINKY POP', 'SUGAR RUSH', 'SPARKLE FUN'
  ]
};

const AGENCY_PREFIX_NAMES = {
  SM: ['KWANGYA NOVA', 'AETHER VELVET', 'PINK BLOOD', 'COSMIC MUSE'],
  YG: ['BLACK MONSTER', 'CHROME FLAME', 'CROWN SAVAGE', 'GOLD PULSE'],
  JYP: ['GROOVE STAR', 'PULSE WONDER', 'APEX DREAM', 'SHINING WAVE'],
  스타쉽: ['ROYAL IVY', 'STARLIGHT CROWN', 'COSMIC BLOOM', 'VELVET SKY'],
  어도어: ['BLUE JEANS', 'RETRO BLOOM', 'PASTEL WAVE', 'PURE MEMORY'],
  쏘스뮤직: ['FEARLESS NOVA', 'SERAPHIM X', 'FLAME GRACE', 'CRIMSON WINGS'],
  빌리프랩: ['MAGNETIC STAR', 'DREAMY LUNA', 'CHERISH POP', 'RIBBON DREAM'],
  큐브: ['QUEEN NEVER', 'RED LIONESS', 'NEON STAGE', 'SUPER LADY'],
  더블랙: ['MEOW CROWN', 'MIDNIGHT VIBE', 'VELVET SPARK', 'DARK AURA']
};

export function generateAiGroupName(team, conceptId = 'highteen', usedNames = new Set()) {
  const members = (team?.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean);
  const conceptPool = AI_NAME_POOLS[conceptId] || AI_NAME_POOLS.highteen;

  // Deterministic roster fingerprint from actual drafted members!
  let seed = 17;
  members.forEach((m, idx) => {
    for (let i = 0; i < m.id.length; i += 1) {
      seed = (seed * 31 + m.id.charCodeAt(i) + idx * 7) >>> 0;
    }
  });
  seed = (seed + (team?.id?.charCodeAt(team.id.length - 1) || 0) * 13) >>> 0;

  // Check if roster has a dominant agency (2+ members) or 2nd-gen legend bias
  const agencyCounts = {};
  const genCounts = {};
  members.forEach((m) => {
    agencyCounts[m.agency] = (agencyCounts[m.agency] || 0) + 1;
    genCounts[m.gen] = (genCounts[m.gen] || 0) + 1;
  });
  const topAg = Object.entries(agencyCounts).sort((a, b) => b[1] - a[1])[0];

  const candidates = [];
  // 1) Roster-agency inspired names first if 2+ members share an agency
  if (topAg && topAg[1] >= 2 && AGENCY_PREFIX_NAMES[topAg[0]]) {
    const agList = AGENCY_PREFIX_NAMES[topAg[0]];
    for (let i = 0; i < agList.length; i += 1) {
      candidates.push(agList[(seed + i) % agList.length]);
    }
  }
  // 2) Concept-matched pool rotated by roster seed
  for (let i = 0; i < conceptPool.length; i += 1) {
    candidates.push(conceptPool[(seed + i) % conceptPool.length]);
  }
  // 3) Fallback with member count suffix (e.g. LUNA 4, NOVA 5)
  const countNum = Math.max(4, members.length || 5);
  candidates.push(`STELLA ${countNum}`, `AURA ${countNum}`, `PRISM ${countNum}`);

  const normalizedUsed = new Set(Array.from(usedNames).map((n) => String(n).trim().toUpperCase()));
  const chosen =
    candidates.find((name) => !normalizedUsed.has(name.toUpperCase())) ||
    `${conceptPool[seed % conceptPool.length]} ${countNum}`;

  usedNames.add(chosen);
  return chosen;
}

/**
 * 4 Official Korean Music Shows (뮤직뱅크, 쇼! 음악중심, 인기가요, 엠카운트다운)
 * Uses real 5-category Korean broadcast scoring: 음원, 음반, 동영상/SNS, 방송, 투표(사전/실시간)
 * Each show has unique broadcast weights & concept affinity (100% deterministic — NO random jitter!)
 */
export const MUSIC_SHOWS = [
  {
    id: 'musicbank',
    name: '뮤직뱅크',
    channel: 'KBS',
    badge: 'MUSIC BANK',
    themeColor: 'from-sky-500 to-blue-600',
    accentText: 'text-sky-300',
    borderGlow: 'border-sky-400/70',
    weights: { digital: 50, album: 10, sns: 10, broadcast: 20, vote: 10 },
    conceptAffinity: { highteen: 1.04, girlcrush: 0.99, vocaldiva: 1.05, kitschpop: 1.01 }
  },
  {
    id: 'musiccore',
    name: '쇼! 음악중심',
    channel: 'MBC',
    badge: 'MUSIC CORE',
    themeColor: 'from-pink-500 to-sky-500',
    accentText: 'text-pink-300',
    borderGlow: 'border-pink-400/70',
    weights: { digital: 50, album: 10, sns: 15, broadcast: 10, vote: 15 },
    conceptAffinity: { highteen: 1.05, girlcrush: 1.0, vocaldiva: 1.02, kitschpop: 1.04 }
  },
  {
    id: 'inkigayo',
    name: '인기가요',
    channel: 'SBS',
    badge: 'INKIGAYO',
    themeColor: 'from-fuchsia-500 via-pink-500 to-cyan-500',
    accentText: 'text-fuchsia-300',
    borderGlow: 'border-fuchsia-400/70',
    weights: { digital: 50, album: 10, sns: 20, broadcast: 10, vote: 10 },
    conceptAffinity: { highteen: 1.03, girlcrush: 1.05, vocaldiva: 1.0, kitschpop: 1.03 }
  },
  {
    id: 'mcountdown',
    name: '엠카운트다운',
    channel: 'Mnet',
    badge: 'M COUNTDOWN',
    themeColor: 'from-lime-500 to-emerald-600',
    accentText: 'text-lime-300',
    borderGlow: 'border-lime-400/70',
    weights: { digital: 45, album: 15, sns: 15, broadcast: 10, vote: 15 },
    conceptAffinity: { highteen: 1.0, girlcrush: 1.06, vocaldiva: 0.99, kitschpop: 1.04 }
  }
];

export const SCORE_CATEGORIES = [
  { key: 'digital', label: '음원' },
  { key: 'album', label: '음반' },
  { key: 'sns', label: '동영상/SNS' },
  { key: 'broadcast', label: '방송' },
  { key: 'vote', label: '투표(사전/실시간)' }
];

// Real K-POP market reference sets for authentic Korean music show differentiation!
const DIGITAL_CHART_MONSTERS = new Set([
  '아이브', '뉴진스', '에스파', '(여자)아이들', '블랙핑크', '소녀시대',
  '트와이스', '레드벨벳', '마마무', '아일릿', '르세라핌', 'QWER',
  '오마이걸', '여자친구', '씨스타', '원더걸스', '2NE1', '티아라', '피프티피프티'
]);

const GLOBAL_SNS_QUEENS = new Set([
  '블랙핑크', '베이비몬스터', '에스파', '르세라핌', '뉴진스', '아이브',
  '트와이스', '있지', '아일릿', '키스오브라이프', '미야오', '엔믹스', '(여자)아이들'
]);

const BIG_ALBUM_AGENCIES = new Set([
  'SM', 'JYP', 'YG', '스타쉽', '어도어', '쏘스뮤직', '빌리프랩', '큐브', '더블랙'
]);

/**
 * Realistic Korean Music Show Scoring Engine (100% Deterministic — NO Math.random()!)
 * Models real KBS/MBC/SBS/Mnet relative 1st-place normalization & exponential chart curves:
 * - Category #1 earns near-max points (like real Inkigayo/Music Bank), while trailing teams
 *   drop sharply based on actual stat, synergy, agency, generation, group name, concept & vote gaps!
 */
export function simulateSingleMusicShow(
  showId,
  teams = [],
  brandingMap = {},
  votes = {},
  teamSongsMap = {},
  stageBonusMap = {},
  extraContext = {}
) {
  const { promoBuffsMap = {}, partFitMap = {}, missionBonusMap = {} } = extraContext || {};
  const show = MUSIC_SHOWS.find((s) => s.id === showId) || MUSIC_SHOWS[2];
  const voteTallies = {};
  Object.values(votes || {}).forEach((tid) => {
    voteTallies[tid] = (voteTallies[tid] || 0) + 1;
  });
  const totalCastVotes = Object.values(voteTallies).reduce((a, b) => a + b, 0);

  // Step 1: Compute authentic raw category power for every team
  const teamRaw = teams.map((team) => {
    const tStats = computeTeamStats(team.roster || []);
    const syn = computeTeamSynergies(team.roster || []);
    const brand = brandingMap[team.id] || { groupName: team.name, conceptId: 'highteen' };
    const brandEval = evaluateGroupBranding(brand.groupName, brand.conceptId, tStats);
    const members = (team.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean);
    const n = Math.max(1, members.length);

    const conceptId = brand.conceptId || 'highteen';
    const affinity = show.conceptAffinity?.[conceptId] || 1.0;
    // Additive show-concept fit bonus (-0.4 to +2.4 pts) so concept matters clearly without dwarfing real member stats!
    const affinityBonus = (affinity - 1) * 40;

    // Real K-POP market roster shares (0..1)
    const digitalQueenRatio =
      members.filter((m) => DIGITAL_CHART_MONSTERS.has(m.group)).length / n;
    const snsQueenRatio = members.filter((m) => GLOBAL_SNS_QUEENS.has(m.group)).length / n;
    const bigAgencyRatio = members.filter((m) => BIG_ALBUM_AGENCIES.has(m.agency)).length / n;
    const avgGen = members.reduce((s, m) => s + (m.gen || 4), 0) / n;
    const maxAceOvr = Math.max(...members.map((m) => m.ovr), 85);

    // Concept category strengths (makes choosing the right concept matter hugely!)
    const conceptDigital =
      conceptId === 'highteen' ? 2.4 : conceptId === 'vocaldiva' ? 2.8 : conceptId === 'kitschpop' ? 1.1 : 0.4;
    const conceptAlbum =
      conceptId === 'girlcrush' ? 2.5 : conceptId === 'highteen' ? 1.6 : conceptId === 'vocaldiva' ? 1.2 : 0.8;
    const conceptSns =
      conceptId === 'girlcrush' ? 3.2 : conceptId === 'kitschpop' ? 2.7 : conceptId === 'highteen' ? 1.5 : 0.3;
    const conceptBroadcast =
      conceptId === 'kitschpop' ? 3.0 : conceptId === 'vocaldiva' ? 2.1 : conceptId === 'highteen' ? 1.8 : 0.6;

    // Group Name quality & branding chemistry impact
    const cleanName = (brand.groupName || '').trim();
    const nameImpact =
      cleanName.length >= 2
        ? brandEval.bonus * 1.45 + (cleanName.length <= 12 ? 0.55 : 0.15)
        : -1.5;

    // Roster balance (low stat stdDev = stronger live broadcast & public trust)
    const balanceScore = Math.max(-1.0, 2.2 - tStats.stdDev * 0.42);

    // Generation market reality: 2~3G legacy public digital power vs 4~5G physical album & SNS shorts power
    const genDigital = avgGen <= 3.2 ? 2.6 : avgGen <= 4.0 ? 1.4 : 0.4;
    const genAlbum = avgGen >= 4.0 ? 2.5 : avgGen >= 3.3 ? 1.2 : 0.3;
    const genSns = avgGen >= 4.1 ? 2.9 : avgGen >= 3.5 ? 1.5 : 0.3;

    // Show-specific emphasis boosts so 4 music shows genuinely produce different winners!
    const showDigitalBoost = show.id === 'musiccore' ? 1.2 : show.id === 'musicbank' ? 0.9 : 0;
    const showAlbumBoost = show.id === 'mcountdown' ? 1.6 : 0;
    const showSnsBoost = show.id === 'inkigayo' ? 1.7 : show.id === 'mcountdown' ? 1.1 : 0;
    const showBroadcastBoost = show.id === 'musicbank' ? 1.9 : 0;

    // Song-to-Concept match + 1-1 Part Fit + 1-2 Promo Schedule Buffs!
    const chosenSong = teamSongsMap?.[team.id] || null;
    const songConceptMatched = Boolean(chosenSong && chosenSong.conceptId === conceptId);
    const songFitBoost = songConceptMatched ? 0.95 : 0.25;
    const partFit = partFitMap?.[team.id]?.fitBonus || 0;
    const promoBuff = promoBuffsMap?.[team.id] || {};

    // 1) 음원 (Digital)
    const digitalRaw =
      tStats.stats.vocal * 0.48 +
      tStats.ovr * 0.36 +
      tStats.stats.visual * 0.16 +
      digitalQueenRatio * 3.6 +
      genDigital +
      conceptDigital +
      nameImpact * 1.25 +
      balanceScore * 0.7 +
      showDigitalBoost +
      songFitBoost +
      partFit * 0.75 +
      (promoBuff.digital || 0) +
      affinityBonus;

    // 2) 음반 (Physical Album / 초동 화력)
    const albumRaw =
      tStats.stats.visual * 0.42 +
      maxAceOvr * 0.32 +
      tStats.ovr * 0.26 +
      bigAgencyRatio * 3.8 +
      syn.totalBonus * 2.1 +
      genAlbum +
      conceptAlbum +
      brandEval.bonus * 1.1 +
      showAlbumBoost +
      (promoBuff.album || 0) +
      affinityBonus * 0.8;

    // 3) 동영상/SNS (YouTube MV · Fancam · TikTok/Shorts)
    const snsRaw =
      tStats.stats.dance * 0.36 +
      tStats.stats.perf * 0.36 +
      tStats.stats.visual * 0.28 +
      snsQueenRatio * 3.8 +
      genSns +
      conceptSns +
      nameImpact * 1.45 +
      showSnsBoost +
      partFit * 0.9 +
      (promoBuff.sns || 0) +
      affinityBonus;

    // 4) 방송 (Broadcast: Variety + Live Vocal + Team Chemistry + Balance)
    const broadcastRaw =
      tStats.stats.variety * 0.56 +
      tStats.stats.vocal * 0.24 +
      tStats.stats.perf * 0.2 +
      syn.totalBonus * 1.85 +
      balanceScore * 1.35 +
      conceptBroadcast +
      showBroadcastBoost +
      (promoBuff.broadcast || 0) +
      affinityBonus;

    // 5) 투표 (사전/실시간: User Championship Votes + Visual/Variety Fandom + Branding)
    const teamVotes = voteTallies[team.id] || 0;
    const voteShareBoost =
      totalCastVotes > 0
        ? (teamVotes / totalCastVotes) * 9.5 - (teamVotes === 0 ? 2.2 : 0)
        : 0;
    const voteRaw =
      tStats.stats.visual * 0.44 +
      tStats.stats.variety * 0.34 +
      maxAceOvr * 0.22 +
      bigAgencyRatio * 1.8 +
      brandEval.bonus * 1.6 +
      syn.totalBonus * 1.1 +
      voteShareBoost +
      (promoBuff.vote || 0) +
      affinityBonus * 0.75;

    // Stage Center / MVP idol
    const mvp =
      [...members].sort(
        (a, b) =>
          b.stats.visual * 0.5 + b.ovr * 0.5 - (a.stats.visual * 0.5 + a.ovr * 0.5)
      )[0] || null;

    return {
      team,
      displayName: cleanName || team.name,
      conceptId,
      conceptLabel: brandEval.concept.label,
      brandBonus: brandEval.bonus,
      synergyBonus: syn.totalBonus,
      affinityPct: Math.round((affinity - 1) * 100),
      song: chosenSong,
      songConceptMatched,
      raw: {
        digital: digitalRaw,
        album: albumRaw,
        sns: snsRaw,
        broadcast: broadcastRaw,
        vote: voteRaw
      },
      mvp
    };
  });

  // Step 2: Realistic Korean Broadcast Relative 1st-Place Normalization + Sharp Decay Curves!
  const categorySteepness = {
    digital: 0.145, // 음원: clear 1,000~2,500pt gaps between digital monsters & non-digital teams
    album: 0.235, // 음반: steep 초동 fandom gap (like real 1,000 vs 240 vs 85!)
    sns: 0.195, // 동영상/SNS: sharp viral MV/fancam spread (like real 2,000 vs 780!)
    broadcast: 0.215, // 방송: strong variety/live broadcast differentiation
    vote: 0.205 // 투표: big real-time fan vote swing
  };

  const bestRaw = {};
  SCORE_CATEGORIES.forEach(({ key }) => {
    bestRaw[key] = Math.max(...teamRaw.map((t) => t.raw[key]), 1);
  });

  const entries = teamRaw.map((item) => {
    const scores = {};
    SCORE_CATEGORIES.forEach(({ key }) => {
      const maxPts = show.weights[key] * 100;
      const topVal = bestRaw[key];
      const gap = Math.max(0, topVal - item.raw[key]);

      // Top team earns 78%..99% of category max depending on absolute strength (realistic 82..105 scale)
      const topFill = Math.max(0.74, Math.min(0.992, 0.78 + (topVal - 88) * 0.014));
      // Exponential chart decay creates authentic, decisive separation between ranks!
      const decay = Math.exp(-gap * (categorySteepness[key] || 0.18));
      const finalRatio = Math.max(0.04, topFill * decay);

      scores[key] = Math.round(maxPts * finalRatio);
    });

    const baseTotal = scores.digital + scores.album + scores.sns + scores.broadcast + scores.vote;
    const bonusPayload = stageBonusMap?.[item.team.id] || { events: [], totalBonus: 0 };
    const stageBonus = bonusPayload.totalBonus || 0;
    const missionBonus = missionBonusMap?.[item.team.id] || 0;
    const total = baseTotal + stageBonus + missionBonus;

    return {
      team: item.team,
      displayName: item.displayName,
      conceptId: item.conceptId,
      conceptLabel: item.conceptLabel,
      brandBonus: item.brandBonus,
      synergyBonus: item.synergyBonus,
      affinityPct: item.affinityPct,
      song: item.song,
      songConceptMatched: item.songConceptMatched,
      scores,
      baseTotal,
      stageBonus,
      missionBonus,
      bonusEvents: bonusPayload.events || [],
      total,
      mvp: item.mvp
    };
  });

  entries.sort((a, b) => b.total - a.total);

  // Compute per-category #1 score so UI can highlight who won each category!
  const categoryMaxScores = {};
  SCORE_CATEGORIES.forEach(({ key }) => {
    categoryMaxScores[key] = Math.max(...entries.map((e) => e.scores[key]), 0);
  });

  return {
    show,
    winner: entries[0] || null,
    entries,
    categoryMaxScores
  };
}

/**
 * Evaluate a 1:1 Post-Draft Trade Proposal from the Target Club's (teamB) perspective!
 * Used by AI clubs to realistically ACCEPT fair/beneficial trades and REJECT losing ones.
 */
export function evaluateTradeOffer(teamA, memberAId, teamB, memberBId, rawDifficulty = 'normal') {
  const difficulty = normalizeAiDifficulty(rawDifficulty);
  const memberA = IDOL_MAP[memberAId]; // Incoming to teamB
  const memberB = IDOL_MAP[memberBId]; // Outgoing from teamB
  if (!teamA || !teamB || !memberA || !memberB) {
    return {
      accepted: false,
      netScore: -99,
      ovrDiff: 0,
      effGain: 0,
      verdictLabel: '제안 오류',
      aiQuote: '유효하지 않은 트레이드 제안입니다.'
    };
  }

  const rosterB = teamB.roster || [];
  const nextRosterB = rosterB.map((id) => (id === memberBId ? memberAId : id));

  const beforeStats = computeTeamStats(rosterB);
  const afterStats = computeTeamStats(nextRosterB);
  const beforeSyn = computeTeamSynergies(rosterB);
  const afterSyn = computeTeamSynergies(nextRosterB);

  const ovrDiff = memberA.ovr - memberB.ovr;
  const beforeEff = beforeStats.ovr + beforeSyn.totalBonus;
  const afterEff = afterStats.ovr + afterSyn.totalBonus;
  const effGain = +(afterEff - beforeEff).toFixed(2);
  const synGain = +(afterSyn.totalBonus - beforeSyn.totalBonus).toFixed(1);

  // Weakest stat need check for teamB
  const sortedStatsB = [...STAT_META].sort(
    (a, b) => (beforeStats.stats[a.key] || 0) - (beforeStats.stats[b.key] || 0)
  );
  const weakestKey = sortedStatsB[0]?.key || 'vocal';
  const weakestLabel = sortedStatsB[0]?.label || '전력';
  const needDelta = (memberA.stats[weakestKey] || 0) - (memberB.stats[weakestKey] || 0);
  const needBonus = needDelta >= 4 ? 0.9 : needDelta >= 2 ? 0.45 : needDelta <= -4 ? -0.75 : 0;

  // Franchise Ace protection: AI is strongly reluctant to trade away its #1 highest-OVR ace for a downgrade
  const teamBMembers = rosterB.map((id) => IDOL_MAP[id]).filter(Boolean);
  const maxOvrB = Math.max(...teamBMembers.map((m) => m.ovr), 0);
  const aceThreshold = difficulty === 'hard' ? 86 : 88;
  const isAceOutgoing = memberB.ovr >= maxOvrB && memberB.ovr >= aceThreshold;
  const acePenalty = isAceOutgoing && ovrDiff < 0 ? (difficulty === 'hard' ? -2.8 : -1.9) : 0;

  const netScore = +(ovrDiff * 0.55 + effGain * 1.15 + needBonus + acePenalty).toFixed(2);

  // Difficulty-scaled acceptance threshold!
  const minThreshold = difficulty === 'easy' ? -1.15 : difficulty === 'hard' ? 0.45 : -0.45;
  const accepted =
    netScore >= minThreshold &&
    !(isAceOutgoing && ovrDiff <= -1 && synGain < (difficulty === 'hard' ? 1.8 : 1.0));

  let aiQuote = '';
  let verdictLabel = '';

  if (accepted) {
    verdictLabel = '수락 유력';
    if (synGain >= 0.8) {
      aiQuote = `🤝 [${teamB.name}] 수락: "${memberA.name} 합류로 팀 시너지가 +${synGain} 올라가네요! 좋은 거래입니다."`;
    } else if (needDelta >= 3) {
      aiQuote = `🤝 [${teamB.name}] 수락: "부족했던 ${weakestLabel} 전력 보강에 딱 맞아요! 트레이드 성사!"`;
    } else if (ovrDiff > 0) {
      aiQuote = `🤝 [${teamB.name}] 수락: "${memberA.name}(OVR ${memberA.ovr}) 영입 제안이라면 기꺼이 수락하겠습니다!"`;
    } else {
      aiQuote = `🤝 [${teamB.name}] 수락: "서로 윈윈할 수 있는 공정한 1:1 트레이드네요. 수락합니다!"`;
    }
  } else {
    verdictLabel = '거절 유력';
    if (difficulty === 'hard' && netScore >= -0.45 && netScore < 0.45) {
      aiQuote = `🔥 [${teamB.name} · AI 어려움] 거절: "비슷한 교환엔 관심 없습니다. 확실한 전력 상승 카드를 가져오세요."`;
    } else if (isAceOutgoing && ovrDiff < 0) {
      aiQuote = `🙅‍♂️ [${teamB.name}] 거절: "${memberB.name}(OVR ${memberB.ovr})는 우리 구단 핵심 에이스입니다! 더 높은 가치의 멤버를 제안해 주세요."`;
    } else if (synGain <= -0.8) {
      aiQuote = `🙅‍♂️ [${teamB.name}] 거절: "${memberB.name}를 보내면 우리 팀 시너지(${synGain})가 깨져서 손해가 큽니다."`;
    } else if (ovrDiff <= -2) {
      aiQuote = `🙅‍♂️ [${teamB.name}] 거절: "OVR 격차(${ovrDiff})가 커서 받아들이기 어렵습니다. 비슷한 티어로 다시 제안해 주세요."`;
    } else {
      aiQuote = `🙅‍♂️ [${teamB.name}] 거절: "구단 분석 결과 전력 손실(가치 ${netScore})이 예상되어 제안을 정중히 거절합니다."`;
    }
  }

  return {
    accepted,
    netScore,
    ovrDiff,
    effGain,
    synGain,
    verdictLabel,
    aiQuote
  };
}

/**
 * Format a team's final roster into a clean shareable KOR text block
 */
export function formatRosterText(team, branding = null) {
  const stats = computeTeamStats(team.roster || []);
  const roles = assignTeamPositions(team.roster || []);
  const syn = computeTeamSynergies(team.roster || []);
  const groupTitle = branding?.groupName?.trim() || team.name;
  const lines = [
    `[IDOL DRAFT ARENA · KOR 2026 공식 로스터]`,
    `그룹명: ${groupTitle} (${team.name} · ${team.agency}) | 팀 OVR ${stats.ovr}${syn.totalBonus > 0 ? ` (+시너지 ${syn.totalBonus})` : ''}`,
    `보컬 ${stats.stats.vocal} · 댄스 ${stats.stats.dance} · 비주얼 ${stats.stats.visual} · 퍼포먼스 ${stats.stats.perf} · 예능 ${stats.stats.variety}`,
    syn.active.length ? `시너지: ${syn.active.map((s) => `${s.icon}${s.title}(+${s.bonus})`).join(', ')}` : '',
    `----------------------------------------`
  ].filter(Boolean);
  (team.roster || []).forEach((id, i) => {
    const m = IDOL_MAP[id];
    if (!m) return;
    const roleTag = roles[m.id] ? ` [${roles[m.id].role}]` : '';
    lines.push(`${i + 1}. ${m.name} (${m.group} · ${m.gen}세대 · '${m.song}') OVR ${m.ovr}${roleTag}`);
  });
  return lines.join('\n');
}
