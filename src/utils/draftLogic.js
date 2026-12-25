import { IDOL_MAP, STAT_META } from '../data/idols';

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
 * Smart AI draft pick: prioritizes high OVR + fills weakest stat category + respects same-group limit
 */
export function chooseAiPick(availableIdols, team, maxSameGroup = 0) {
  const eligible = availableIdols.filter((idol) => canTeamDraftIdol(team, idol, maxSameGroup));
  const pool = eligible.length ? eligible : availableIdols;
  if (!pool.length) return null;

  const teamStats = computeTeamStats(team.roster || []);
  let weakestKey = 'visual';
  if (teamStats.count > 0) {
    let minVal = Infinity;
    STAT_META.forEach(({ key }) => {
      if (teamStats.stats[key] < minVal) {
        minVal = teamStats.stats[key];
        weakestKey = key;
      }
    });
  }

  const scored = pool.map((idol) => {
    const needBonus = teamStats.count > 0 ? idol.stats[weakestKey] * 0.28 : 0;
    const jitter = Math.random() * 4.5;
    return {
      idol,
      score: idol.ovr * 1.15 + needBonus + jitter
    };
  });

  scored.sort((a, b) => b.score - a.score);
  const topN = scored.slice(0, Math.min(3, scored.length));
  return topN[Math.floor(Math.random() * topN.length)].idol;
}

/**
 * AI Auction Nomination: picks an attractive high-value idol to nominate
 */
export function chooseAiNomination(availableIdols, team, maxSameGroup = 0) {
  return chooseAiPick(availableIdols, team, maxSameGroup);
}

/**
 * AI Valuation for an idol on the auction block
 */
export function computeAiBidTarget(idol, team, totalRounds) {
  if (!idol || !team) return 0;
  const maxAllowed = getMaxAllowedBid(team, totalRounds);
  if (maxAllowed < 10) return 0;

  const slotsLeft = Math.max(1, totalRounds - (team.roster?.length || 0));
  const avgPerSlot = (team.budget || 0) / slotsLeft;

  // Base valuation based on OVR relative to 88~96 scale
  const tierFactor = Math.max(0.45, Math.min(2.35, 0.5 + (idol.ovr - 88) * 0.24));
  const noise = 0.86 + Math.random() * 0.28;
  const rawTarget = Math.round((avgPerSlot * tierFactor * noise) / 10) * 10;

  return Math.max(10, Math.min(maxAllowed, rawTarget));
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
      score = (idol.ovr - 84) * 14 - price * 0.25;
      detail = `OVR ${idol.ovr} · ${price}P 초가성비 낙찰`;
    } else {
      const roundWeight = p.round || Math.floor(idx / Math.max(1, teams.length)) + 1;
      score = idol.ovr + roundWeight * 1.45;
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

  // 4) Vocal Powerhouse (2+ members with vocal >= 95)
  const vocalAces = members.filter((m) => m.stats.vocal >= 95).length;
  if (vocalAces >= 2) {
    active.push({
      id: 'vocal_duo',
      icon: '🎤',
      title: '화음 폭격기',
      desc: `보컬 95+ 에이스 ${vocalAces}인`,
      bonus: 1.2
    });
  } else if (vocalAces === 1) {
    near.push('보컬 95+ 1명 더 영입 시 화음 폭격기 (+1.2)');
  }

  // 5) Knife-Like Dance Avengers (2+ members with dance >= 95)
  const danceAces = members.filter((m) => m.stats.dance >= 95).length;
  if (danceAces >= 2) {
    active.push({
      id: 'dance_duo',
      icon: '⚡',
      title: '칼군무 어벤져스',
      desc: `댄스 95+ 에이스 ${danceAces}인`,
      bonus: 1.2
    });
  }

  // 6) Visual Shock (2+ members with visual >= 97)
  const visualAces = members.filter((m) => m.stats.visual >= 97).length;
  if (visualAces >= 2) {
    active.push({
      id: 'visual_shock',
      icon: '👑',
      title: '비주얼 쇼크',
      desc: `비주얼 97+ 센터급 ${visualAces}인`,
      bonus: 1.2
    });
  }

  // 7) Variety Squad (2+ members with variety >= 95)
  const varAces = members.filter((m) => m.stats.variety >= 95).length;
  if (varAces >= 2) {
    active.push({
      id: 'variety_squad',
      icon: '✨',
      title: '예능 치트키단',
      desc: `예능 95+ 멤버 ${varAces}인`,
      bonus: 1.0
    });
  }

  const totalBonus = +active.reduce((s, x) => s + x.bonus, 0).toFixed(1);
  return { active, near: near.slice(0, 3), totalBonus };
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

  // 1) Roster-to-Concept Fit (+0.4 ~ +1.1)
  const fitAvg = (stats[concept.primaryStat] * 0.65 + stats[concept.secondaryStat] * 0.35);
  if (fitAvg >= 94) {
    bonus += 1.1;
    reasons.push(`로스터-콘셉트 최상 매칭 (+1.1)`);
  } else if (fitAvg >= 91.5) {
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

/**
 * Deterministic Music Show Simulation (100% stat + synergy + group name + concept + votes driven!)
 * NO Math.random() — every point reflects roster strength, balance, synergies, debut name & concept fit.
 */
export function simulateSingleMusicShow(showId, teams = [], brandingMap = {}, votes = {}) {
  const show = MUSIC_SHOWS.find((s) => s.id === showId) || MUSIC_SHOWS[2];
  const voteTallies = {};
  Object.values(votes || {}).forEach((tid) => {
    voteTallies[tid] = (voteTallies[tid] || 0) + 1;
  });
  const totalCastVotes = Object.values(voteTallies).reduce((a, b) => a + b, 0);

  const rawList = teams.map((team) => {
    const tStats = computeTeamStats(team.roster || []);
    const syn = computeTeamSynergies(team.roster || []);
    const brand = brandingMap[team.id] || { groupName: team.name, conceptId: 'highteen' };
    const brandEval = evaluateGroupBranding(brand.groupName, brand.conceptId, tStats);
    const members = (team.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean);

    // Concept × Show broadcast affinity multiplier (e.g. GirlCrush shines on Mnet/Inkigayo, VocalDiva on MusicBank)
    const affinity = show.conceptAffinity?.[brand.conceptId] || 1.0;

    // Group Name specific polish factor (length 2..14, distinct memorable name, keyword match)
    const cleanName = (brand.groupName || '').trim();
    const nameFactor =
      cleanName.length >= 2
        ? Math.min(2.2, brandEval.bonus * 0.85 + (cleanName.length <= 12 ? 0.35 : 0.15))
        : 0;

    // Roster generation spread bonus (2nd/3rd gen public recognition vs 4th/5th gen SNS viral power)
    const avgGen = members.length
      ? members.reduce((s, m) => s + (m.gen || 4), 0) / members.length
      : 4;
    const legacyDigitalBoost = avgGen <= 3.3 ? 1.1 : avgGen <= 4.0 ? 0.6 : 0.2;
    const trendSnsBoost = avgGen >= 4.2 ? 1.2 : avgGen >= 3.6 ? 0.7 : 0.25;

    // Balance bonus (low stdDev rewards well-rounded teams on broadcast & digital)
    const balanceBonus = Math.max(0, 1.4 - tStats.stdDev * 0.25);

    // Smooth non-saturating scale across 78..112 so even 95+ OVR super-teams get distinct, realistic scores!
    const norm = (val) => Math.max(0.22, Math.min(0.992, (val - 78) / 34));

    // 1) 음원 (Digital): Vocal + OVR + Group Name Catchiness + Legacy Appeal + Concept Affinity
    const digitalPower =
      (tStats.stats.vocal * 0.42 +
        tStats.ovr * 0.43 +
        tStats.stats.visual * 0.15 +
        nameFactor * 1.45 +
        legacyDigitalBoost * 1.2 +
        balanceBonus * 0.8) *
      affinity;

    // 2) 음반 (Album): Visual + Core Fandom (OVR) + Agency/Group Synergies + Concept Fit
    const albumPower =
      (tStats.stats.visual * 0.44 +
        tStats.ovr * 0.36 +
        tStats.stats.perf * 0.2 +
        syn.totalBonus * 1.6 +
        brandEval.bonus * 1.15) *
      affinity;

    // 3) 동영상/SNS: Dance + Performance + Visual + 4th/5th Gen Viral + Group Name Impact
    const snsPower =
      (tStats.stats.dance * 0.34 +
        tStats.stats.perf * 0.34 +
        tStats.stats.visual * 0.32 +
        trendSnsBoost * 1.35 +
        nameFactor * 1.65) *
      affinity;

    // 4) 방송 (Broadcast): Variety + Performance + Vocal Live + Team Synergies + Balance
    const broadcastPower =
      (tStats.stats.variety * 0.48 +
        tStats.stats.perf * 0.27 +
        tStats.stats.vocal * 0.25 +
        syn.totalBonus * 1.25 +
        balanceBonus * 1.15) *
      affinity;

    // 5) 투표(사전/실시간): Visual + Variety + Group Branding + Real User Championship Votes!
    const voteShareBonus =
      totalCastVotes > 0 ? ((voteTallies[team.id] || 0) / totalCastVotes) * 6.5 : 0;
    const votePower =
      (tStats.stats.visual * 0.45 +
        tStats.stats.variety * 0.35 +
        tStats.ovr * 0.2 +
        brandEval.bonus * 1.45 +
        syn.totalBonus * 0.8 +
        voteShareBonus) *
      affinity;

    const scores = {
      digital: Math.round(show.weights.digital * 100 * norm(digitalPower)),
      album: Math.round(show.weights.album * 100 * norm(albumPower)),
      sns: Math.round(show.weights.sns * 100 * norm(snsPower)),
      broadcast: Math.round(show.weights.broadcast * 100 * norm(broadcastPower)),
      vote: Math.round(show.weights.vote * 100 * norm(votePower))
    };

    const total = scores.digital + scores.album + scores.sns + scores.broadcast + scores.vote;

    // Stage Center / MVP idol (highest visual + ovr blend)
    const mvp =
      [...members].sort(
        (a, b) =>
          b.stats.visual * 0.5 + b.ovr * 0.5 - (a.stats.visual * 0.5 + a.ovr * 0.5)
      )[0] || null;

    return {
      team,
      displayName: cleanName || team.name,
      conceptId: brand.conceptId || 'highteen',
      conceptLabel: brandEval.concept.label,
      brandBonus: brandEval.bonus,
      synergyBonus: syn.totalBonus,
      affinityPct: Math.round((affinity - 1) * 100),
      scores,
      total,
      mvp
    };
  });

  rawList.sort((a, b) => b.total - a.total);
  return {
    show,
    winner: rawList[0] || null,
    entries: rawList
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
