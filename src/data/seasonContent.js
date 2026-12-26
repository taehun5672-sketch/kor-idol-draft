/**
 * IDOL DRAFT ARENA (KOR 2026) — Season Expansion Content Engine
 * Powers:
 *  - 1-1: Part Allocation (Killing Part, High Note, Dance Break, Ending Fairy)
 *  - 1-2: Special Promo Schedules (Variety, Shorts Challenge, Global Festival, Live Radio)
 *  - 2-2: Toggleable Secret Mission Cards (Hidden Bonuses)
 *  - 2-3: Hall of Fame Storage & All-Star Championship Presets
 *  - 3-1: Live Entertainment News & Fandom Community Reactions Feed
 *  - 3-2: 1st Place Music Show Encore Pledges
 *  - 3-3: Iconic Real K-POP Duo/Trio Hidden Chemistries & Stage Dialogues
 */

import { IDOL_MAP } from './idols';

// ============================================================================
// 1-1. PART ALLOCATION (파트 배분: 킬링파트 / 고음 / 댄스브레이크 / 엔딩요정)
// ============================================================================
export const PART_SLOTS = [
  {
    key: 'killing',
    label: '🎯 킬링파트',
    short: '킬링파트',
    desc: '비주얼·무대 장악력 핵심 구간',
    scoreFn: (m) => (m?.stats?.visual || 0) * 0.5 + (m?.stats?.perf || 0) * 0.5
  },
  {
    key: 'highnote',
    label: '🎤 고음 애드리브',
    short: '고음 파트',
    desc: '클라이맥스 폭발 보컬 구간',
    scoreFn: (m) => (m?.stats?.vocal || 0) * 0.85 + (m?.stats?.perf || 0) * 0.15
  },
  {
    key: 'dancebreak',
    label: '⚡ 댄스브레이크',
    short: '댄스브레이크',
    desc: '센터 솔로 칼군무 구간',
    scoreFn: (m) => (m?.stats?.dance || 0) * 0.65 + (m?.stats?.perf || 0) * 0.35
  },
  {
    key: 'ending',
    label: '💘 엔딩요정',
    short: '엔딩요정',
    desc: '마지막 클로즈업 심쿵 컷',
    scoreFn: (m) => (m?.stats?.visual || 0) * 0.6 + (m?.stats?.variety || 0) * 0.4
  }
];

export function autoAssignParts(rosterIds = []) {
  const members = rosterIds.map((id) => IDOL_MAP[id]).filter(Boolean);
  if (!members.length) return {};
  const assigned = {};
  const used = new Set();

  PART_SLOTS.forEach((slot) => {
    const candidates = members.filter((m) => !used.has(m.id));
    const pool = candidates.length ? candidates : members;
    const best = [...pool].sort((a, b) => slot.scoreFn(b) - slot.scoreFn(a))[0];
    if (best) {
      assigned[slot.key] = best.id;
      used.add(best.id);
    }
  });
  return assigned;
}

export function evaluatePartAllocation(parts = {}, rosterIds = []) {
  const members = rosterIds.map((id) => IDOL_MAP[id]).filter(Boolean);
  if (!members.length) {
    return { grades: {}, sCount: 0, fitBonus: 0, bonusChanceBoost: 0 };
  }

  const grades = {};
  let sCount = 0;
  let totalScore = 0;

  PART_SLOTS.forEach((slot) => {
    const picked = IDOL_MAP[parts?.[slot.key]] || members[0];
    const bestPossible = Math.max(...members.map((m) => slot.scoreFn(m)), 1);
    const val = slot.scoreFn(picked);
    const ratio = val / bestPossible;

    let grade = 'B';
    if (val >= 91 || ratio >= 0.985) {
      grade = 'S';
      sCount += 1;
      totalScore += 0.4;
    } else if (val >= 84 || ratio >= 0.92) {
      grade = 'A';
      totalScore += 0.22;
    } else {
      totalScore += 0.05;
    }
    grades[slot.key] = { grade, score: Math.round(val), idol: picked };
  });

  // Penalize slightly if same single idol carries 3+ parts (stamina realism!)
  const counts = {};
  Object.values(parts || {}).forEach((id) => {
    if (id) counts[id] = (counts[id] || 0) + 1;
  });
  const overloaded = Object.values(counts).some((c) => c >= 3);
  const fitBonus = +Math.max(0, totalScore - (overloaded ? 0.35 : 0)).toFixed(2);
  const bonusChanceBoost = +(sCount * 0.032 - (overloaded ? 0.03 : 0)).toFixed(3);

  return { grades, sCount, fitBonus, bonusChanceBoost, overloaded };
}

// ============================================================================
// 1-2. SPECIAL PROMO SCHEDULES (스페셜 스케줄: 예능 / 틱톡 / 해외투어 / 라디오)
// ============================================================================
export const PROMO_SCHEDULES = [
  {
    id: 'variety_show',
    icon: '📺',
    title: '인기 예능 출격',
    subtitle: '지구오락실·워크돌 스타일 버라이어티 출연',
    statKey: 'variety',
    buffLabel: '방송·투표 ↑',
    categoryBoosts: { broadcast: 2.8, vote: 1.9, digital: 0.5 },
    headlines: {
      S: '{group}, 예능 출연 방송 직후 실검 1위… "{ace} 예능감 미쳤다" 폭소 레전드!',
      A: '{group}, 유쾌한 입담으로 대중 호감도 급상승… 방송·투표 화력 ↑',
      B: '{group}, 풋풋한 신인 예능 신고식 완료! 팬덤 유입 시작'
    }
  },
  {
    id: 'tiktok_challenge',
    icon: '📱',
    title: '숏폼 챌린지 대유행',
    subtitle: '틱톡·릴스 포인트 안무 바이럴 프로모션',
    statKey: 'dance',
    secondKey: 'visual',
    buffLabel: 'SNS·음원 ↑',
    categoryBoosts: { sns: 3.1, digital: 1.6, vote: 0.7 },
    headlines: {
      S: '{group} 신곡 챌린지 5,000만 뷰 돌파!! 글로벌 틱톡 음원 역주행 신드롬!',
      A: '{group} "{ace}" 챌린지 영상 화제… SNS 조회수 수직 상승!',
      B: '{group} 포인트 안무 숏폼 공개, 팬들 사이 챌린지 입소문 확산'
    }
  },
  {
    id: 'global_festival',
    icon: '🌍',
    title: '해외 페스티벌 · 월드투어',
    subtitle: '코첼라·도쿄돔 스타일 대형 해외 무대 출격',
    statKey: 'perf',
    secondKey: 'vocal',
    buffLabel: '음반·SNS ↑',
    categoryBoosts: { album: 3.2, sns: 2.2, vote: 1.1 },
    headlines: {
      S: '[외신 극찬] {group}, 해외 대형 페스티벌 떼창 장악! 글로벌 초동 음반 폭주!',
      A: '{group}, 파워풀한 글로벌 라이브 무대로 해외 팬덤 대거 흡수!',
      B: '{group}, 첫 해외 페스티벌 무대 성황리 마무리… 글로벌 존재감 각인'
    }
  },
  {
    id: 'radio_live',
    icon: '🎙️',
    title: '라디오 생목 라이브',
    subtitle: '킬링보이스·라디오 무반주 라이브 실력 증명',
    statKey: 'vocal',
    buffLabel: '음원·방송 ↑',
    categoryBoosts: { digital: 2.9, broadcast: 1.9, album: 0.6 },
    headlines: {
      S: '"{ace} CD 삼켰다!!" {group} 생목 라이브 영상 300만 뷰… 멜론 차트 급상승!',
      A: '{group}, 탄탄한 라이브 화음으로 "믿고 듣는 걸그룹" 호평 쇄도!',
      B: '{group}, 감성 가득한 라디오 어쿠스틱 라이브로 리스너 호평'
    }
  }
];

export function resolvePromoSchedule(scheduleId, team, groupName = '') {
  const sched = PROMO_SCHEDULES.find((s) => s.id === scheduleId) || PROMO_SCHEDULES[0];
  const members = (team?.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean);
  const n = Math.max(1, members.length);

  const statVal = (m) =>
    sched.secondKey
      ? (m.stats?.[sched.statKey] || 80) * 0.6 + (m.stats?.[sched.secondKey] || 80) * 0.4
      : m.stats?.[sched.statKey] || 80;

  const avgStat = members.reduce((s, m) => s + statVal(m), 0) / n;
  const ace = [...members].sort((a, b) => statVal(b) - statVal(a))[0] || members[0];

  // Blend real roster capability + slight luck roll for excitement!
  const luck = (Math.random() - 0.35) * 6;
  const score = avgStat + luck;

  let grade = 'B';
  let mult = 0.65;
  if (score >= 88.5) {
    grade = 'S';
    mult = 1.28;
  } else if (score >= 82.5) {
    grade = 'A';
    mult = 0.95;
  }

  const appliedBoosts = {};
  Object.entries(sched.categoryBoosts).forEach(([k, v]) => {
    appliedBoosts[k] = +(v * mult).toFixed(2);
  });

  const displayGroup = groupName || team?.name || 'KOR 걸그룹';
  const headline = sched.headlines[grade]
    .replace('{group}', displayGroup)
    .replace('{ace}', ace?.name || '센터');

  return {
    id: `promo_${scheduleId}_${Date.now()}`,
    scheduleId: sched.id,
    icon: sched.icon,
    title: sched.title,
    grade,
    aceName: ace?.name || '',
    buffLabel: sched.buffLabel,
    appliedBoosts,
    headline
  };
}

// ============================================================================
// 2-2. TOGGLEABLE SECRET MISSION CARDS (비밀 미션 카드 — ON/OFF 가능!)
// ============================================================================
export const MISSION_POOL = [
  {
    id: 'm_multigen',
    icon: '🌈',
    title: '세대 대통합 드림팀',
    desc: '2~5세대 중 3개 이상 세대 멤버 영입',
    bonusPts: 340,
    check: (members) => {
      const gens = new Set(members.map((m) => m.gen));
      return { done: gens.size >= 3, progress: `${gens.size}/3 세대` };
    }
  },
  {
    id: 'm_vocal_gods',
    icon: '🎤',
    title: '고음 차력쇼 특공대',
    desc: '보컬 93+ 멤버 2명 이상 영입',
    bonusPts: 360,
    check: (members) => {
      const cnt = members.filter((m) => (m.stats?.vocal || 0) >= 93).length;
      return { done: cnt >= 2, progress: `${cnt}/2명` };
    }
  },
  {
    id: 'm_dance_line',
    icon: '⚡',
    title: '초절정 칼군무단',
    desc: '댄스 93+ 멤버 2명 이상 영입',
    bonusPts: 360,
    check: (members) => {
      const cnt = members.filter((m) => (m.stats?.dance || 0) >= 93).length;
      return { done: cnt >= 2, progress: `${cnt}/2명` };
    }
  },
  {
    id: 'm_visual_gods',
    icon: '👑',
    title: '비주얼 천상계 라인',
    desc: '비주얼 96+ 멤버 2명 이상 영입',
    bonusPts: 350,
    check: (members) => {
      const cnt = members.filter((m) => (m.stats?.visual || 0) >= 96).length;
      return { done: cnt >= 2, progress: `${cnt}/2명` };
    }
  },
  {
    id: 'm_variety_ace',
    icon: '✨',
    title: '예능 치트키 결성',
    desc: '예능 92+ 멤버 2명 이상 영입',
    bonusPts: 340,
    check: (members) => {
      const cnt = members.filter((m) => (m.stats?.variety || 0) >= 92).length;
      return { done: cnt >= 2, progress: `${cnt}/2명` };
    }
  },
  {
    id: 'm_same_agency',
    icon: '🏢',
    title: '소속사 패밀리십',
    desc: '같은 소속사 멤버 2명 이상 확보',
    bonusPts: 300,
    check: (members) => {
      const counts = {};
      members.forEach((m) => {
        counts[m.agency] = (counts[m.agency] || 0) + 1;
      });
      const maxC = Math.max(0, ...Object.values(counts));
      return { done: maxC >= 2, progress: `${maxC}/2명` };
    }
  },
  {
    id: 'm_rookie_scout',
    icon: '🌱',
    title: '5세대 루키 발굴단',
    desc: '5세대 멤버 2명 이상 영입',
    bonusPts: 380,
    check: (members) => {
      const cnt = members.filter((m) => m.gen === 5).length;
      return { done: cnt >= 2, progress: `${cnt}/2명` };
    }
  },
  {
    id: 'm_legend_return',
    icon: '🏆',
    title: '2·3세대 레전드의 귀환',
    desc: '2세대 또는 3세대 멤버 2명 이상 영입',
    bonusPts: 330,
    check: (members) => {
      const cnt = members.filter((m) => m.gen === 2 || m.gen === 3).length;
      return { done: cnt >= 2, progress: `${cnt}/2명` };
    }
  },
  {
    id: 'm_allrounder',
    icon: '💎',
    title: '구멍 없는 정예 라인업',
    desc: '로스터 전원 종합 OVR 83 이상',
    bonusPts: 350,
    check: (members) => {
      if (!members.length) return { done: false, progress: '0명' };
      const ok = members.filter((m) => (m.ovr || 0) >= 83).length;
      return { done: ok === members.length && members.length >= 4, progress: `${ok}/${members.length}명` };
    }
  }
];

export function assignSecretMissions(teams = []) {
  const shuffled = [...MISSION_POOL].sort(() => Math.random() - 0.5);
  const map = {};
  teams.forEach((t, idx) => {
    map[t.id] = shuffled[idx % shuffled.length].id;
  });
  return map;
}

export function evaluateSecretMission(missionId, rosterIds = []) {
  const mission = MISSION_POOL.find((m) => m.id === missionId);
  if (!mission) return null;
  const members = rosterIds.map((id) => IDOL_MAP[id]).filter(Boolean);
  const res = mission.check(members);
  return {
    ...mission,
    done: res.done,
    progress: res.progress,
    earnedPts: res.done ? mission.bonusPts : 0
  };
}

// ============================================================================
// 3-3. FAMOUS K-POP DUO/TRIO HIDDEN CHEMISTRIES & STAGE DIALOGUES
// ============================================================================
export const HIDDEN_CHEMISTRIES = [
  {
    id: 'chem_annyeongz',
    title: '💖 안녕즈 출격!',
    members: ['g4_wonyoung', 'g4_yujin'],
    bonus: 1.3,
    stageLines: [
      '안녕즈 투샷 잡혔다!! 장원영×안유진 무대 찢어!! 💖',
      '역시 안녕즈 케미는 국룰이지!! 비주얼 폭발 ✨'
    ]
  },
  {
    id: 'chem_jiminjeong',
    title: '⚡ 지민정 케미!',
    members: ['g4_karina', 'g4_winter'],
    bonus: 1.3,
    stageLines: [
      '지민정 출격!! 카리나×윈터 쇠맛 완벽 호흡 ⚡',
      '윈터야 고음 올려!! 내가 센터 찢을게!! 🔥'
    ]
  },
  {
    id: 'chem_jenlisa',
    title: '🖤 젠리 글로벌 듀오',
    members: ['g3_jennie', 'g3_lisa'],
    bonus: 1.3,
    stageLines: [
      '제니×리사 투톱 등장!! 글로벌 찢었다 🖤🔥',
      '월드클래스 스웨그 보여줄 시간!! 👑'
    ]
  },
  {
    id: 'chem_ssamkku',
    title: '🌸 쌈꾸 베테랑 케미',
    members: ['g4_chaewon', 'g4_sakura'],
    bonus: 1.1,
    stageLines: [
      '쌈꾸 케미 발동!! 무대 위 완벽 호흡 🌸',
      '채원×사쿠라 투샷이면 직캠 100만 각!! 📸'
    ]
  },
  {
    id: 'chem_bbangsaz',
    title: '🎧 빵사즈 청량 케미',
    members: ['g4_hanni', 'g4_minji'],
    bonus: 1.2,
    stageLines: [
      '빵사즈 출격!! 하니×민지 청량 그 자체 🎧💙',
      '우리 호흡 완전 찰떡이지?! 팬분들 소리 질러~!!'
    ]
  },
  {
    id: 'chem_jirock',
    title: '🤣 지구오락실즈!',
    members: ['g4_yujin', 'g3_mimi'],
    bonus: 1.2,
    stageLines: [
      '지구오락실즈 합체!! 예능도 무대도 다 찢어!! 🤣🔥',
      '나영석 PD님 보고 계시죠?! 무대 1위 갑니다!! ✨'
    ]
  },
  {
    id: 'chem_seolhae',
    title: '💎 설해 비주얼·보컬즈',
    members: ['g4_sullyoon', 'g4_haewon'],
    bonus: 1.2,
    stageLines: [
      '설윤×해원 합체!! 얼굴 천재 + 보컬 예능 천재 💎',
      '엔믹스 케미로 라이브 찢어버리자!! 🎤'
    ]
  },
  {
    id: 'chem_taeyoon',
    title: '👑 소시 레전드 태윤',
    members: ['g2_taeyeon', 'g2_yoona'],
    bonus: 1.3,
    stageLines: [
      '소녀시대 레전드 태연×윤아 등장!! 클래스를 보여줄게 👑',
      '지금은 소녀시대! 보컬×비주얼 신계 조합 ✨'
    ]
  },
  {
    id: 'chem_seulwen',
    title: '🦋 레드벨벳 슬웬',
    members: ['g3_seulgi', 'g3_wendy'],
    bonus: 1.2,
    stageLines: [
      '슬기×웬디 94즈 출격!! SM 실력 끝판왕 🦋',
      '댄스+보컬 완벽 하모니 소름 돋지?! 🎤⚡'
    ]
  },
  {
    id: 'chem_nasa',
    title: '🍬 트와이스 나사즈',
    members: ['g3_nayeon', 'g3_sana'],
    bonus: 1.1,
    stageLines: [
      '나연×사나 상큼 폭발!! 입덕 요정 듀오 🍬🩷',
      '샤샤샤~ 오늘 무대도 과즙미 200%!!'
    ]
  },
  {
    id: 'chem_mamadiva',
    title: '🔥 마마무 디바 듀오',
    members: ['g3_solar', 'g3_hwasa'],
    bonus: 1.2,
    stageLines: [
      '솔라×화사 성량 폭발!! 마이크 찢어진다 🔥🎤',
      '믿듣맘무 텐션으로 객석 뒤집어 놓자!!'
    ]
  },
  {
    id: 'chem_itzytop',
    title: '⚡ 있지 댄스 투톱',
    members: ['g4_yeji', 'g4_ryujin'],
    bonus: 1.1,
    stageLines: [
      '예지×류진 칼군무 투톱!! 무대 부숴버려 ⚡🔥',
      '어깨춤 장전 완료!! 시선 올킬 간다!'
    ]
  },
  {
    id: 'chem_gidle',
    title: '👑 아이들 천재 케미',
    members: ['g4_soyeon', 'g4_miyeon'],
    bonus: 1.1,
    stageLines: [
      '소연 프로듀싱 × 미연 비주얼!! 퀸카 그 자체 👑',
      '우리 곡 우리가 찢는다!! 🎤✨'
    ]
  },
  {
    id: 'chem_babymon',
    title: '🐉 베몬 보컬 괴물즈',
    members: ['g5_ahyeon', 'g5_rami'],
    bonus: 1.2,
    stageLines: [
      '아현×라미 5세대 라이브 최강 조합!! 🐉🔥',
      '고음 뚫고 천장 날려버리자!! 🎤'
    ]
  },
  {
    id: 'chem_qwer',
    title: '🎸 QWER 밴드 스피릿',
    members: ['g5_chodan', 'g5_siyeon'],
    bonus: 1.1,
    stageLines: [
      'QWER 밴드 라이브 텐션 폭발!! 다 같이 뛰어!! 🎸🔥',
      '고민중독 떼창 가보자고!! 🤘'
    ]
  },
  {
    id: 'chem_hyemiri',
    title: '🎀 혜미리예채파 케미',
    members: ['g2_hyeri', 'g4_chaewon'],
    bonus: 1.0,
    stageLines: [
      '혜리×채원 예능 찐자매 케미!! 텐션 미쳤다 🎀✨',
      '오늘 방송 분량 우리가 다 가져간다!!'
    ]
  },
  {
    id: 'chem_sistar',
    title: '🌊 서머퀸 씨스타',
    members: ['g2_hyolyn', 'g2_soyou'],
    bonus: 1.2,
    stageLines: [
      '효린×소유 서머퀸 강림!! 무대 온도 상승 🌊🔥',
      '역대급 보컬 케미로 차트 올킬!!'
    ]
  }
];

export function detectHiddenChemistries(rosterIds = []) {
  const idSet = new Set(rosterIds);
  const found = [];
  HIDDEN_CHEMISTRIES.forEach((chem) => {
    if (chem.members.every((id) => idSet.has(id))) {
      found.push(chem);
    }
  });
  return found;
}

// ============================================================================
// 3-2. 1ST PLACE MUSIC SHOW ENCORE PLEDGES (음방 1위 앵콜 공약!)
// ============================================================================
export const ENCORE_PLEDGES = [
  {
    id: 'bow',
    icon: '🙇',
    title: '큰절 감동 앵콜',
    desc: '팬덤에게 90도 큰절 + 눈물의 감사 앵콜',
    banner: '🙇 1위 공약 실행: 팬덤 향한 감동의 큰절 앵콜!!',
    lines: [
      '팬 여러분 덕분에 1위 했어요!! 큰절 받으세요 🙇😭',
      '이 트로피는 우리 팬덤 거예요!! 사랑해요!! 🏆💖',
      '앞으로 더 열심히 할게요!! 영원히 함께해요 ✨'
    ]
  },
  {
    id: 'partswitch',
    icon: '🔀',
    title: '파트 체인지 앵콜',
    desc: '메인보컬↔래퍼 서로 파트 바꿔 폭소 앵콜',
    banner: '🔀 1위 공약 실행: 대환장 파트 체인지 앵콜!!',
    lines: [
      '잠깐 내 고음 파트 왜 네가 불러?! ㅋㅋㅋ 🤣',
      '오늘만 메인래퍼 접수합니다!! 랩 찢어볼게 🎤🔥',
      '팬분들 웃음소리 여기까지 들려요!! 최고!! 😂🩷'
    ]
  },
  {
    id: 'acapella',
    icon: '🎤',
    title: 'MR 제거 생목 라이브',
    desc: '반주 끄고 CD 삼킨 듯한 역대급 생목 앵콜',
    banner: '🎤 1위 공약 실행: 무반주 생목 라이브 앵콜!!',
    lines: [
      'MR 꺼주세요!! 생목 라이브로 보답할게요!! 🎤💎',
      '화음 소름 돋지?! 음원보다 라이브가 더 찢었다 🔥',
      '떼창 같이 불러요!! 하나 둘 셋!! 🎶✨'
    ]
  }
];

// ============================================================================
// 3-1. REAL-TIME ENTERTAINMENT NEWS & FANDOM COMMUNITY REACTIONS
// ============================================================================
export function createMediaFeedItem(type, payload = {}) {
  const now = new Date().toLocaleTimeString('ko-KR', { hour: '2-digit', minute: '2-digit' });
  const id = `news_${type}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;

  if (type === 'debut') {
    const { groupName, songTitle, centerName, conceptLabel } = payload;
    return {
      id,
      time: now,
      tag: '속보 · 데뷔',
      tagColor: 'bg-pink-500/25 text-pink-200 border-pink-400/50',
      headline: `[공식] 초대형 드림 걸그룹 '${groupName}', 타이틀곡 '${songTitle}'로 전격 데뷔!`,
      comments: [
        `ㅇㅇ: ${centerName} 센터 비주얼 미쳤다;; ${conceptLabel} 콘셉트 찰떡이네 ㄹㅇ`,
        `케이팝덕후: 데뷔곡 '${songTitle}' 비트 듣자마자 플레이리스트 박제함 ㄷㄷ`
      ]
    };
  }

  if (type === 'comeback') {
    const { groupName, songTitle, conceptLabel } = payload;
    return {
      id,
      time: now,
      tag: '시즌2 컴백',
      tagColor: 'bg-violet-500/25 text-violet-200 border-violet-400/50',
      headline: `[단독] '${groupName}', 파격 ${conceptLabel} 변신! 2집 타이틀곡 '${songTitle}' 초고속 컴백!`,
      comments: [
        `ㅇㅇ: 1집이랑 완전 다른 매력 미쳤다;; 이번 '${songTitle}' 대상 굳히기 각`,
        `팬덤총공: 2집 스밍 총공 가즈아!! 음방 올킬 다시 찍자 🔥`
      ]
    };
  }

  if (type === 'promo') {
    const { headline, grade, title, aceName } = payload;
    return {
      id,
      time: now,
      tag: `스케줄 ${grade}등급`,
      tagColor:
        grade === 'S'
          ? 'bg-amber-500/25 text-amber-200 border-amber-400/60'
          : 'bg-cyan-500/20 text-cyan-200 border-cyan-400/50',
      headline,
      comments: [
        `ㅇㅇ: 방금 ${title} 클립 보고 바로 입덕함 ㅋㅋ ${aceName} 매력 장난 아니네`,
        `실시간반응: 이번 주 음방 점수 떡상 예약이다 ㄹㅇ`
      ]
    };
  }

  if (type === 'show_win') {
    const { showName, groupName, total, stageBonus, mvpName, songTitle } = payload;
    return {
      id,
      time: now,
      tag: `${showName} 1위`,
      tagColor: 'bg-amber-500/25 text-amber-200 border-amber-400/60',
      headline: `[종합] '${groupName}', ${showName} ${total.toLocaleString()}점으로 1위 트로피! '${songTitle}' 신드롬`,
      comments: [
        stageBonus >= 400
          ? `ㅇㅇ: 오늘 무대 보너스 +${stageBonus}점 터질 때 소름 돋음 ㅋㅋ ${mvpName} 직캠 500만 뷰 각!`
          : `ㅇㅇ: ${mvpName} 엔딩요정 원샷 진짜 레전드였다… 1위 축하해!! 🏆`,
        `음방시청자: 앵콜 라이브까지 완벽하네 진짜 괴물 걸그룹 탄생 ㄷㄷ`
      ]
    };
  }

  if (type === 'trade') {
    const { text } = payload;
    return {
      id,
      time: now,
      tag: '이적 속보',
      tagColor: 'bg-emerald-500/20 text-emerald-200 border-emerald-400/50',
      headline: `[긴급] 대형 1:1 트레이드 성사! ${text}`,
      comments: [
        `ㅇㅇ: 헐 이 트레이드 진짜 대박인데?? 판도 완전히 뒤집히겠다 ㄷㄷ`,
        `단장갤: 양 팀 다 부족한 포지션 채웠네 꿀잼 ㅋㅋ`
      ]
    };
  }

  return {
    id,
    time: now,
    tag: 'KOR 뉴스',
    tagColor: 'bg-slate-700 text-slate-200 border-slate-500',
    headline: payload.headline || 'KOR 2026 시즌이 뜨겁게 진행 중입니다!',
    comments: ['ㅇㅇ: 이번 시즌 역대급 명승부네 ㅋㅋ']
  };
}

// ============================================================================
// 2-3. HALL OF FAME (명예의 전당 저장 & 역대 걸그룹 왕중왕전!)
// ============================================================================
const HOF_STORAGE_KEY = 'kor_hall_of_fame_v1';

export function loadHallOfFame() {
  try {
    const raw = localStorage.getItem(HOF_STORAGE_KEY);
    const parsed = JSON.parse(raw || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveToHallOfFame(entry) {
  const prev = loadHallOfFame();
  const filtered = prev.filter((item) => item.id !== entry.id);
  const next = [{ ...entry, savedAt: Date.now() }, ...filtered].slice(0, 24);
  try {
    localStorage.setItem(HOF_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

export function deleteHallOfFameEntry(id) {
  const next = loadHallOfFame().filter((item) => item.id !== id);
  try {
    localStorage.setItem(HOF_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
}

// Curated All-Star Legend Rival Clubs when the user wants to challenge with 1~3 saved groups!
export const LEGEND_ALLSTAR_PRESETS = [
  {
    id: 'legend_queens',
    groupName: 'ETERNAL CROWN',
    clubName: '전설의 디바 올스타',
    agency: 'SM',
    conceptId: 'vocaldiva',
    songId: 'song_vd_horizon',
    roster: ['g2_taeyeon', 'g2_hyolyn', 'g3_wendy', 'g4_winter', 'g4_sullyoon'],
    crowns: 4,
    daesang: true,
    isPresetLegend: true
  },
  {
    id: 'legend_crush',
    groupName: 'BLACK SUPERNOVA',
    clubName: '글로벌 쇠맛 올스타',
    agency: 'YG',
    conceptId: 'girlcrush',
    songId: 'song_gc_nova',
    roster: ['g3_jennie', 'g3_lisa', 'g4_karina', 'g4_soyeon', 'g5_ahyeon'],
    crowns: 4,
    daesang: true,
    isPresetLegend: true
  },
  {
    id: 'legend_highteen',
    groupName: 'DIAMOND YOUTH',
    clubName: '청량 센터 올스타',
    agency: '스타쉽',
    conceptId: 'highteen',
    songId: 'song_ht_wave',
    roster: ['g4_wonyoung', 'g4_yujin', 'g4_hanni', 'g4_minji', 'g3_nayeon'],
    crowns: 3,
    daesang: false,
    isPresetLegend: true
  }
];
