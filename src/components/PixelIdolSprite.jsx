import React, { useEffect, useMemo, useRef, useState } from 'react';
import { resolvePhotoSource } from './PhotoCard';

// ============================================================================
// AUTHENTIC 16-BIT CHIBI PIXEL-ART ENGINE (40x46 Grid + 1px Dark Ink Outline)
// Rich per-idol visual differentiation:
//  - 12 Hairstyles (long_straight, long_wavy, twintails, braids, bob, ponytail,
//    halfup, hime, spacebuns, wolfcut, lowbun, curly)
//  - 6 Bangs Styles (full, parted, side, air, curtain, choppy)
//  - 5 Eye Shapes (cat, puppy, doll, chic, bright)
//  - 5 Facial Marks (mole_eye, mole_cheek, mole_nose, sparkle_blush, freckles)
//  - 16 Iconic K-POP Trademarks (cat_ears, bunny_ears, puppy_ears, fox_ears,
//    butterfly, angel_halo, crown_mini, beret, headphones, sunglasses, flower,
//    guitar_star, cherry, ribbon_big, swan_pearl, lightning)
//  - Personal Signature Accent Color tailored onto each idol's concept outfit!
// ============================================================================

const HAIR_PALETTES = {
  jetblack: { base: '#282538', dark: '#161322', light: '#5a5578', eye: '#3b3752' },
  espresso: { base: '#4a3025', dark: '#2b1a14', light: '#7d5542', eye: '#5c3b2e' },
  chestnut: { base: '#804c31', dark: '#4f2c1a', light: '#ba7a54', eye: '#6b3e26' },
  honey: { base: '#bf823b', dark: '#80511c', light: '#f0bc6e', eye: '#8f5a1e' },
  blonde: { base: '#f4d369', dark: '#c49633', light: '#fff6bf', eye: '#3b82f6' },
  ashgold: { base: '#d9c69e', dark: '#9e8860', light: '#faf0d7', eye: '#64748b' },
  rosepink: { base: '#f07da6', dark: '#ba4471', light: '#ffc7dc', eye: '#db2777' },
  crimson: { base: '#b0273c', dark: '#701223', light: '#eb6074', eye: '#9f1239' },
  silver: { base: '#b8c5db', dark: '#7785a3', light: '#f0f5ff', eye: '#6366f1' },
  midnight: { base: '#2c3e78', dark: '#18224a', light: '#5c78c4', eye: '#2563eb' },
  orange: { base: '#e87338', dark: '#a64317', light: '#ffad7a', eye: '#b45309' },
  mintash: { base: '#5aa69d', dark: '#306b65', light: '#99e0d7', eye: '#0f766e' }
};

// Curated iconic visual traits & K-POP trademarks for recognizable idols!
const IDOL_TRAIT_OVERRIDES = {
  // === aespa ===
  카리나: { hair: 'jetblack', style: 'long_straight', bangs: 'parted', eye: 'cat', mark: 'mole_cheek', tm: 'butterfly', sig: '#3b82f6' },
  윈터: { hair: 'blonde', style: 'wolfcut', bangs: 'air', eye: 'puppy', mark: 'sparkle_blush', tm: 'puppy_ears', sig: '#38bdf8' },
  닝닝: { hair: 'crimson', style: 'braids', bangs: 'side', eye: 'cat', mark: 'mole_eye', tm: 'cat_ears', sig: '#ec4899' },
  지젤: { hair: 'chestnut', style: 'long_wavy', bangs: 'side', eye: 'chic', mark: 'none', tm: 'sunglasses', sig: '#a855f7' },

  // === IVE ===
  장원영: { hair: 'espresso', style: 'long_wavy', bangs: 'parted', eye: 'doll', mark: 'mole_eye', tm: 'ribbon_big', sig: '#f472b6' },
  안유진: { hair: 'jetblack', style: 'ponytail', bangs: 'parted', eye: 'puppy', mark: 'none', tm: 'puppy_ears', sig: '#0ea5e9' },
  레이: { hair: 'jetblack', style: 'spacebuns', bangs: 'full', eye: 'bright', mark: 'sparkle_blush', tm: 'cherry', sig: '#fb7185' },
  리즈: { hair: 'blonde', style: 'long_wavy', bangs: 'full', eye: 'doll', mark: 'sparkle_blush', tm: 'beret', sig: '#38bdf8' },
  가을: { hair: 'chestnut', style: 'bob', bangs: 'side', eye: 'chic', mark: 'none', tm: 'swan_pearl', sig: '#6366f1' },
  이서: { hair: 'espresso', style: 'halfup', bangs: 'air', eye: 'bright', mark: 'sparkle_blush', tm: 'cherry', sig: '#f59e0b' },

  // === LE SSERAFIM ===
  김채원: { hair: 'jetblack', style: 'bob', bangs: 'full', eye: 'puppy', mark: 'none', tm: 'beret', sig: '#fb7185' },
  사쿠라: { hair: 'rosepink', style: 'long_wavy', bangs: 'air', eye: 'doll', mark: 'sparkle_blush', tm: 'flower', sig: '#f472b6' },
  카즈하: { hair: 'espresso', style: 'lowbun', bangs: 'curtain', eye: 'chic', mark: 'none', tm: 'swan_pearl', sig: '#e2e8f0' },
  허윤진: { hair: 'orange', style: 'long_wavy', bangs: 'parted', eye: 'bright', mark: 'freckles', tm: 'sunglasses', sig: '#f97316' },
  홍은채: { hair: 'chestnut', style: 'twintails', bangs: 'full', eye: 'bright', mark: 'sparkle_blush', tm: 'cherry', sig: '#facc15' },

  // === NewJeans ===
  민지: { hair: 'jetblack', style: 'long_straight', bangs: 'curtain', eye: 'puppy', mark: 'mole_nose', tm: 'headphones', sig: '#3b82f6' },
  하니: { hair: 'jetblack', style: 'bob', bangs: 'full', eye: 'bright', mark: 'sparkle_blush', tm: 'headphones', sig: '#ec4899' },
  다니엘: { hair: 'honey', style: 'curly', bangs: 'parted', eye: 'doll', mark: 'freckles', tm: 'flower', sig: '#facc15' },
  해린: { hair: 'jetblack', style: 'hime', bangs: 'parted', eye: 'cat', mark: 'none', tm: 'cat_ears', sig: '#22c55e' },
  혜인: { hair: 'jetblack', style: 'long_straight', bangs: 'full', eye: 'chic', mark: 'none', tm: 'beret', sig: '#a855f7' },

  // === (G)I-DLE ===
  미연: { hair: 'espresso', style: 'halfup', bangs: 'parted', eye: 'doll', mark: 'mole_nose', tm: 'crown_mini', sig: '#22c55e' },
  민니: { hair: 'jetblack', style: 'hime', bangs: 'full', eye: 'cat', mark: 'mole_eye', tm: 'flower', sig: '#a855f7' },
  소연: { hair: 'blonde', style: 'bob', bangs: 'choppy', eye: 'cat', mark: 'none', tm: 'lightning', sig: '#f43f5e' },
  우기: { hair: 'orange', style: 'curly', bangs: 'choppy', eye: 'puppy', mark: 'freckles', tm: 'puppy_ears', sig: '#f97316' },
  슈화: { hair: 'jetblack', style: 'long_straight', bangs: 'parted', eye: 'chic', mark: 'none', tm: 'swan_pearl', sig: '#f8fafc' },

  // === ITZY ===
  예지: { hair: 'jetblack', style: 'ponytail', bangs: 'side', eye: 'cat', mark: 'none', tm: 'fox_ears', sig: '#f97316' },
  류진: { hair: 'midnight', style: 'wolfcut', bangs: 'side', eye: 'chic', mark: 'none', tm: 'headphones', sig: '#38bdf8' },
  유나: { hair: 'crimson', style: 'long_wavy', bangs: 'parted', eye: 'bright', mark: 'sparkle_blush', tm: 'crown_mini', sig: '#f43f5e' },
  리아: { hair: 'espresso', style: 'halfup', bangs: 'curtain', eye: 'bright', mark: 'none', tm: 'ribbon_big', sig: '#fbbf24' },
  채령: { hair: 'chestnut', style: 'long_straight', bangs: 'parted', eye: 'fox', mark: 'none', tm: 'butterfly', sig: '#e879f9' },

  // === NMIXX ===
  설윤: { hair: 'espresso', style: 'long_wavy', bangs: 'parted', eye: 'doll', mark: 'mole_cheek', tm: 'butterfly', sig: '#60a5fa' },
  해원: { hair: 'jetblack', style: 'hime', bangs: 'parted', eye: 'puppy', mark: 'none', tm: 'beret', sig: '#f8fafc' },
  릴리: { hair: 'rosepink', style: 'bob', bangs: 'choppy', eye: 'bright', mark: 'freckles', tm: 'guitar_star', sig: '#f472b6' },
  배이: { hair: 'blonde', style: 'wolfcut', bangs: 'choppy', eye: 'bright', mark: 'none', tm: 'headphones', sig: '#facc15' },
  지우: { hair: 'chestnut', style: 'long_wavy', bangs: 'air', eye: 'puppy', mark: 'sparkle_blush', tm: 'puppy_ears', sig: '#fb7185' },
  규진: { hair: 'jetblack', style: 'ponytail', bangs: 'air', eye: 'cat', mark: 'none', tm: 'cat_ears', sig: '#ec4899' },

  // === 5th Gen (ILLIT, BABYMONSTER, MEOVV, KISS OF LIFE, QWER, A2O LITE, etc.) ===
  아현: { hair: 'espresso', style: 'long_wavy', bangs: 'parted', eye: 'cat', mark: 'none', tm: 'lightning', sig: '#f43f5e' },
  라미: { hair: 'blonde', style: 'long_straight', bangs: 'air', eye: 'doll', mark: 'none', tm: 'guitar_star', sig: '#fbbf24' },
  로라: { hair: 'jetblack', style: 'halfup', bangs: 'parted', eye: 'doll', mark: 'none', tm: 'angel_halo', sig: '#c084fc' },
  아사: { hair: 'espresso', style: 'braids', bangs: 'full', eye: 'cat', mark: 'mole_eye', tm: 'butterfly', sig: '#f472b6' },
  치키타: { hair: 'crimson', style: 'twintails', bangs: 'full', eye: 'bright', mark: 'freckles', tm: 'cherry', sig: '#ef4444' },
  원희: { hair: 'espresso', style: 'halfup', bangs: 'air', eye: 'puppy', mark: 'sparkle_blush', tm: 'ribbon_big', sig: '#f9a8d4' },
  민주: { hair: 'jetblack', style: 'long_straight', bangs: 'curtain', eye: 'doll', mark: 'none', tm: 'bunny_ears', sig: '#a5b4fc' },
  윤아: { hair: 'espresso', style: 'long_wavy', bangs: 'parted', eye: 'doll', mark: 'none', tm: 'flower', sig: '#fde047' },
  모카: { hair: 'chestnut', style: 'spacebuns', bangs: 'air', eye: 'bright', mark: 'sparkle_blush', tm: 'cherry', sig: '#fb923c' },
  이로하: { hair: 'jetblack', style: 'hime', bangs: 'full', eye: 'cat', mark: 'none', tm: 'lightning', sig: '#38bdf8' },
  나린: { hair: 'ashgold', style: 'long_wavy', bangs: 'side', eye: 'cat', mark: 'none', tm: 'cat_ears', sig: '#fbbf24' },
  가원: { hair: 'espresso', style: 'long_straight', bangs: 'parted', eye: 'chic', mark: 'none', tm: 'fox_ears', sig: '#94a3b8' },
  수인: { hair: 'jetblack', style: 'bob', bangs: 'side', eye: 'chic', mark: 'none', tm: 'sunglasses', sig: '#22d3ee' },
  안나: { hair: 'jetblack', style: 'long_straight', bangs: 'parted', eye: 'doll', mark: 'none', tm: 'angel_halo', sig: '#f8fafc' },
  엘라: { hair: 'chestnut', style: 'long_wavy', bangs: 'curtain', eye: 'doll', mark: 'sparkle_blush', tm: 'cat_ears', sig: '#f472b6' },
  나띠: { hair: 'espresso', style: 'ponytail', bangs: 'side', eye: 'cat', mark: 'none', tm: 'sunglasses', sig: '#f43f5e' },
  벨: { hair: 'rosepink', style: 'curly', bangs: 'parted', eye: 'doll', mark: 'sparkle_blush', tm: 'crown_mini', sig: '#ec4899' },
  쥴리: { hair: 'blonde', style: 'long_wavy', bangs: 'side', eye: 'chic', mark: 'none', tm: 'sunglasses', sig: '#fbbf24' },
  하늘: { hair: 'jetblack', style: 'halfup', bangs: 'air', eye: 'puppy', mark: 'none', tm: 'ribbon_big', sig: '#38bdf8' },
  쵸단: { hair: 'jetblack', style: 'ponytail', bangs: 'air', eye: 'bright', mark: 'none', tm: 'guitar_star', sig: '#f43f5e' },
  마젠타: { hair: 'rosepink', style: 'long_wavy', bangs: 'air', eye: 'doll', mark: 'sparkle_blush', tm: 'guitar_star', sig: '#ec4899' },
  히나: { hair: 'espresso', style: 'twintails', bangs: 'full', eye: 'cat', mark: 'none', tm: 'guitar_star', sig: '#38bdf8' },
  시연: { hair: 'chestnut', style: 'halfup', bangs: 'air', eye: 'bright', mark: 'none', tm: 'guitar_star', sig: '#22c55e' },
  오아: { hair: 'jetblack', style: 'long_wavy', bangs: 'parted', eye: 'cat', mark: 'none', tm: 'lightning', sig: '#38bdf8' },
  아이찡: { hair: 'rosepink', style: 'twintails', bangs: 'full', eye: 'doll', mark: 'sparkle_blush', tm: 'ribbon_big', sig: '#f472b6' },
  시리: { hair: 'blonde', style: 'halfup', bangs: 'air', eye: 'bright', mark: 'none', tm: 'guitar_star', sig: '#fbbf24' },
  아윤: { hair: 'espresso', style: 'ponytail', bangs: 'air', eye: 'puppy', mark: 'sparkle_blush', tm: 'cherry', sig: '#a855f7' },

  // === BLACKPINK / TWICE / Red Velvet / MAMAMOO / 2nd-3rd Gen Legends ===
  제니: { hair: 'jetblack', style: 'braids', bangs: 'parted', eye: 'cat', mark: 'mole_eye', tm: 'cat_ears', sig: '#e11d48' },
  로제: { hair: 'blonde', style: 'curly', bangs: 'side', eye: 'chic', mark: 'none', tm: 'flower', sig: '#f9a8d4' },
  리사: { hair: 'ashgold', style: 'bob', bangs: 'full', eye: 'doll', mark: 'none', tm: 'sunglasses', sig: '#facc15' },
  지수: { hair: 'jetblack', style: 'halfup', bangs: 'parted', eye: 'doll', mark: 'none', tm: 'beret', sig: '#a855f7' },
  아이린: { hair: 'jetblack', style: 'halfup', bangs: 'parted', eye: 'doll', mark: 'none', tm: 'angel_halo', sig: '#f472b6' },
  슬기: { hair: 'espresso', style: 'ponytail', bangs: 'side', eye: 'cat', mark: 'none', tm: 'fox_ears', sig: '#fbbf24' },
  웬디: { hair: 'chestnut', style: 'wolfcut', bangs: 'air', eye: 'bright', mark: 'none', tm: 'butterfly', sig: '#38bdf8' },
  조이: { hair: 'crimson', style: 'long_wavy', bangs: 'parted', eye: 'bright', mark: 'sparkle_blush', tm: 'flower', sig: '#22c55e' },
  예리: { hair: 'blonde', style: 'spacebuns', bangs: 'air', eye: 'bright', mark: 'none', tm: 'cherry', sig: '#a855f7' },
  나연: { hair: 'chestnut', style: 'ponytail', bangs: 'air', eye: 'bright', mark: 'sparkle_blush', tm: 'bunny_ears', sig: '#38bdf8' },
  사나: { hair: 'honey', style: 'curly', bangs: 'air', eye: 'puppy', mark: 'sparkle_blush', tm: 'fox_ears', sig: '#c084fc' },
  모모: { hair: 'jetblack', style: 'hime', bangs: 'full', eye: 'doll', mark: 'none', tm: 'cherry', sig: '#f472b6' },
  지효: { hair: 'espresso', style: 'long_wavy', bangs: 'parted', eye: 'doll', mark: 'none', tm: 'crown_mini', sig: '#fbbf24' },
  미나: { hair: 'jetblack', style: 'lowbun', bangs: 'side', eye: 'chic', mark: 'mole_nose', tm: 'swan_pearl', sig: '#5eead4' },
  쯔위: { hair: 'espresso', style: 'long_straight', bangs: 'curtain', eye: 'doll', mark: 'none', tm: 'angel_halo', sig: '#3b82f6' },
  다현: { hair: 'silver', style: 'ponytail', bangs: 'side', eye: 'bright', mark: 'none', tm: 'angel_halo', sig: '#ffffff' },
  채영: { hair: 'blonde', style: 'bob', bangs: 'choppy', eye: 'cat', mark: 'mole_cheek', tm: 'cherry', sig: '#ef4444' },
  정연: { hair: 'midnight', style: 'wolfcut', bangs: 'side', eye: 'chic', mark: 'none', tm: 'headphones', sig: '#84cc16' },
  태연: { hair: 'blonde', style: 'curly', bangs: 'air', eye: 'doll', mark: 'none', tm: 'butterfly', sig: '#c084fc' },
  수영: { hair: 'espresso', style: 'long_wavy', bangs: 'side', eye: 'bright', mark: 'none', tm: 'sunglasses', sig: '#f472b6' },
  유리: { hair: 'espresso', style: 'ponytail', bangs: 'parted', eye: 'chic', mark: 'none', tm: 'swan_pearl', sig: '#38bdf8' },
  서현: { hair: 'espresso', style: 'lowbun', bangs: 'curtain', eye: 'doll', mark: 'none', tm: 'swan_pearl', sig: '#e2e8f0' },
  티파니: { hair: 'rosepink', style: 'long_wavy', bangs: 'side', eye: 'bright', mark: 'sparkle_blush', tm: 'ribbon_big', sig: '#ec4899' },
  효연: { hair: 'blonde', style: 'bob', bangs: 'side', eye: 'chic', mark: 'none', tm: 'lightning', sig: '#facc15' },
  효린: { hair: 'honey', style: 'curly', bangs: 'curtain', eye: 'cat', mark: 'none', tm: 'sunglasses', sig: '#f59e0b' },
  보라: { hair: 'chestnut', style: 'ponytail', bangs: 'air', eye: 'bright', mark: 'none', tm: 'lightning', sig: '#a855f7' },
  소유: { hair: 'chestnut', style: 'long_wavy', bangs: 'side', eye: 'chic', mark: 'none', tm: 'flower', sig: '#fb7185' },
  솔라: { hair: 'blonde', style: 'ponytail', bangs: 'parted', eye: 'bright', mark: 'none', tm: 'crown_mini', sig: '#fbbf24' },
  화사: { hair: 'jetblack', style: 'long_wavy', bangs: 'side', eye: 'cat', mark: 'mole_cheek', tm: 'sunglasses', sig: '#dc2626' },
  휘인: { hair: 'chestnut', style: 'bob', bangs: 'air', eye: 'puppy', mark: 'none', tm: 'butterfly', sig: '#38bdf8' },
  문별: { hair: 'silver', style: 'wolfcut', bangs: 'side', eye: 'chic', mark: 'none', tm: 'headphones', sig: '#6366f1' },
  초아: { hair: 'blonde', style: 'bob', bangs: 'air', eye: 'cat', mark: 'none', tm: 'cat_ears', sig: '#fde047' },
  설현: { hair: 'espresso', style: 'long_straight', bangs: 'curtain', eye: 'fox', mark: 'none', tm: 'fox_ears', sig: '#f43f5e' },
  소진: { hair: 'chestnut', style: 'long_wavy', bangs: 'parted', eye: 'bright', mark: 'none', tm: 'flower', sig: '#f59e0b' },
  혜리: { hair: 'espresso', style: 'bob', bangs: 'air', eye: 'bright', mark: 'sparkle_blush', tm: 'puppy_ears', sig: '#fb923c' },
  크리스탈: { hair: 'espresso', style: 'long_straight', bangs: 'side', eye: 'chic', mark: 'none', tm: 'swan_pearl', sig: '#93c5fd' },
  루나: { hair: 'blonde', style: 'ponytail', bangs: 'air', eye: 'bright', mark: 'none', tm: 'butterfly', sig: '#fbbf24' },
  아린: { hair: 'espresso', style: 'bob', bangs: 'air', eye: 'puppy', mark: 'sparkle_blush', tm: 'bunny_ears', sig: '#f9a8d4' },
  유아: { hair: 'honey', style: 'curly', bangs: 'full', eye: 'doll', mark: 'sparkle_blush', tm: 'butterfly', sig: '#f472b6' },
  은하: { hair: 'jetblack', style: 'bob', bangs: 'full', eye: 'puppy', mark: 'mole_cheek', tm: 'bunny_ears', sig: '#f472b6' },
  신비: { hair: 'ashgold', style: 'long_straight', bangs: 'side', eye: 'cat', mark: 'none', tm: 'lightning', sig: '#38bdf8' },
  선미: { hair: 'crimson', style: 'long_wavy', bangs: 'parted', eye: 'cat', mark: 'none', tm: 'butterfly', sig: '#e11d48' },
  하니_exid: { hair: 'mintash', style: 'long_wavy', bangs: 'air', eye: 'cat', mark: 'none', tm: 'sunglasses', sig: '#2dd4bf' }
};

const STYLES_LIST = [
  'long_straight', 'long_wavy', 'twintails', 'braids', 'bob', 'ponytail',
  'halfup', 'hime', 'spacebuns', 'wolfcut', 'lowbun', 'curly'
];
const BANGS_LIST = ['full', 'parted', 'side', 'air', 'curtain', 'choppy'];
const EYES_LIST = ['cat', 'puppy', 'doll', 'chic', 'bright'];
const MARKS_LIST = ['none', 'none', 'mole_eye', 'mole_cheek', 'sparkle_blush', 'freckles'];
const TM_LIST = [
  'cat_ears', 'bunny_ears', 'puppy_ears', 'fox_ears', 'butterfly', 'angel_halo',
  'crown_mini', 'beret', 'headphones', 'sunglasses', 'flower', 'guitar_star',
  'cherry', 'ribbon_big', 'swan_pearl', 'lightning'
];
const SIG_COLORS = [
  '#f472b6', '#38bdf8', '#fbbf24', '#a855f7', '#22c55e',
  '#f43f5e', '#2dd4bf', '#fb923c', '#818cf8', '#facc15'
];

function hashString(str = '') {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function getIdolTraits(idol) {
  if (!idol) {
    return {
      hair: 'jetblack',
      style: 'long_straight',
      bangs: 'parted',
      eye: 'doll',
      mark: 'none',
      tm: 'ribbon_big',
      sig: '#f472b6'
    };
  }
  if (idol.name === '하니' && idol.group === 'EXID') {
    return IDOL_TRAIT_OVERRIDES.하니_exid;
  }
  if (IDOL_TRAIT_OVERRIDES[idol.name]) {
    return IDOL_TRAIT_OVERRIDES[idol.name];
  }

  // Deterministic rich traits based on idol identity + stats!
  const h = hashString(`${idol.id || ''}_${idol.name}_${idol.group}`);
  const weightedHair = [
    'jetblack', 'espresso', 'chestnut', 'honey', 'blonde',
    'ashgold', 'rosepink', 'crimson', 'midnight', 'orange', 'silver', 'espresso'
  ];

  // Stat-influenced trademark hint for uncurated idols so their visual matches their role!
  let tm = TM_LIST[(h >> 7) % TM_LIST.length];
  if (idol.group === 'QWER') tm = 'guitar_star';
  else if ((idol.stats?.visual || 0) >= 95) tm = h % 2 === 0 ? 'crown_mini' : 'butterfly';
  else if ((idol.stats?.perf || 0) >= 94) tm = h % 2 === 0 ? 'lightning' : 'sunglasses';

  return {
    hair: weightedHair[h % weightedHair.length],
    style: STYLES_LIST[(h >> 2) % STYLES_LIST.length],
    bangs: BANGS_LIST[(h >> 5) % BANGS_LIST.length],
    eye: EYES_LIST[(h >> 8) % EYES_LIST.length],
    mark: MARKS_LIST[(h >> 11) % MARKS_LIST.length],
    tm,
    sig: SIG_COLORS[(h >> 13) % SIG_COLORS.length]
  };
}

function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  return '#' + [clamp(r), clamp(g), clamp(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

function shiftRgb(r, g, b, delta) {
  return rgbToHex(r + delta, g + delta, b + delta);
}

// Concept stage outfits (tailored per idol using their personal `sig` accent!)
const CONCEPT_OUTFITS = {
  highteen: {
    top: '#38bdf8',
    topShade: '#0284c7',
    collar: '#ffffff',
    skirt: '#1e3a8a',
    skirtStripe: '#bae6fd',
    socks: '#ffffff',
    boots: '#f8fafc',
    bootsShade: '#94a3b8'
  },
  girlcrush: {
    top: '#1f2937',
    topShade: '#0f172a',
    collar: '#f43f5e',
    skirt: '#111827',
    skirtStripe: '#e11d48',
    socks: '#1e293b',
    boots: '#f8fafc',
    bootsShade: '#64748b'
  },
  vocaldiva: {
    top: '#6b21a8',
    topShade: '#4c1d95',
    collar: '#fde68a',
    skirt: '#581c87',
    skirtStripe: '#fbbf24',
    socks: '#fef3c7',
    boots: '#eab308',
    bootsShade: '#a16207'
  },
  kitschpop: {
    top: '#ec4899',
    topShade: '#be185d',
    collar: '#fef08a',
    skirt: '#facc15',
    skirtStripe: '#f472b6',
    socks: '#ffffff',
    boots: '#f472b6',
    bootsShade: '#db2777'
  }
};

// ============================================================================
// PIXEL BUFFER (40 wide x 46 tall) + AUTOMATIC 1px DARK INK OUTLINE PASS!
// Extra top headroom (hy = 10) for bunny ears, cat ears, berets, halos & auras!
// ============================================================================
const W = 40;
const H = 46;
const INK = '#161022';
const SKIN = '#ffe2cc';
const SKIN_SHADE = '#ebb99b';
const BLUSH = '#ff8da3';

function createBuffer() {
  return Array.from({ length: H }, () => Array(W).fill(null));
}

function px(buf, x, y, color) {
  if (x >= 0 && x < W && y >= 0 && y < H && color) {
    buf[y][x] = color;
  }
}

function rect(buf, x, y, w, h, color) {
  for (let yy = y; yy < y + h; yy += 1) {
    for (let xx = x; xx < x + w; xx += 1) {
      px(buf, xx, yy, color);
    }
  }
}

function applyOutline(buf, outlineColor = INK) {
  const out = createBuffer();
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      if (buf[y][x]) {
        out[y][x] = buf[y][x];
      } else {
        const hasNeighbor =
          (y > 0 && buf[y - 1][x]) ||
          (y < H - 1 && buf[y + 1][x]) ||
          (x > 0 && buf[y][x - 1]) ||
          (x < W - 1 && buf[y][x + 1]);
        if (hasNeighbor) {
          out[y][x] = outlineColor;
        }
      }
    }
  }
  return out;
}

/**
 * Draw full Differentiated Chibi Pixel Idol onto a 40x46 buffer
 */
function buildIdolBuffer({ hairPal, traits, outfit, mode, frame, bonusActive = false }) {
  const buf = createBuffer();
  const f8 = ((frame % 8) + 8) % 8;
  const f = f8 % 4;
  const sig = traits.sig || '#f472b6';
  const style = traits.style || 'long_straight';
  const bangs = traits.bangs || 'parted';
  const eyeType = traits.eye || 'doll';
  const mark = traits.mark || 'none';
  const tm = traits.tm || 'ribbon_big';

  // Rich 8-beat K-POP choreography vertical bounce & body sway!
  const bobY =
    mode === 'dance'
      ? f8 === 6
        ? -2 // Climax jump!
        : f8 === 1 || f8 === 3 || f8 === 5
          ? -1
          : 0
      : mode === 'walk'
        ? f % 2 === 1
          ? -1
          : 0
        : mode === 'trophy'
          ? f === 1 || f === 2
            ? -1
            : 0
          : 0;
  const sway =
    mode === 'dance'
      ? f8 === 1 || f8 === 5
        ? -1
        : f8 === 3 || f8 === 7
          ? 1
          : 0
      : 0;

  const cx = 2; // Center shift for 40px width (previously 36px -> +2px)
  const hy = 10 + bobY; // Head top anchor (leaves 10px headroom for bunny ears / beret / halo!)
  const by = 26 + bobY; // Body top anchor

  const hb = hairPal.base;
  const hd = hairPal.dark;
  const hl = hairPal.light;

  // -------------------------------------------------------------------------
  // 1) BACK HAIR LAYER (12 Distinct Silhouettes!)
  // -------------------------------------------------------------------------
  if (style === 'long_straight') {
    rect(buf, cx + 10 + sway, hy + 8, 16, 19, hd);
    rect(buf, cx + 11 + sway, hy + 8, 14, 17, hb);
    rect(buf, cx + 12 + sway, hy + 19, 2, 5, hd);
    rect(buf, cx + 22 + sway, hy + 19, 2, 5, hd);
  } else if (style === 'long_wavy') {
    rect(buf, cx + 9 + sway, hy + 8, 18, 18, hd);
    rect(buf, cx + 10 + sway, hy + 8, 16, 16, hb);
    rect(buf, cx + 8 + sway, hy + 15, 3, 10, hb);
    rect(buf, cx + 25 + sway, hy + 15, 3, 10, hb);
    rect(buf, cx + 9 + sway, hy + 22, 3, 4, hd);
    rect(buf, cx + 24 + sway, hy + 22, 3, 4, hd);
    rect(buf, cx + 11 + sway, hy + 17, 2, 2, hl);
    rect(buf, cx + 23 + sway, hy + 17, 2, 2, hl);
  } else if (style === 'curly') {
    // Voluminous bouncy fluffy curls!
    rect(buf, cx + 8 + sway, hy + 6, 20, 19, hd);
    rect(buf, cx + 9 + sway, hy + 7, 18, 17, hb);
    rect(buf, cx + 6 + sway, hy + 11, 4, 12, hb);
    rect(buf, cx + 26 + sway, hy + 11, 4, 12, hb);
    rect(buf, cx + 7 + sway, hy + 13, 2, 3, hl);
    rect(buf, cx + 27 + sway, hy + 13, 2, 3, hl);
    rect(buf, cx + 8 + sway, hy + 21, 4, 4, hd);
    rect(buf, cx + 24 + sway, hy + 21, 4, 4, hd);
  } else if (style === 'twintails') {
    const ts = f === 1 ? -1 : f === 3 ? 1 : 0;
    rect(buf, cx + 5, hy + 5, 5, 5, hb);
    rect(buf, cx + 4 + ts, hy + 9, 5, 13, hb);
    rect(buf, cx + 5 + ts, hy + 19, 4, 5, hd);
    rect(buf, cx + 6 + ts, hy + 11, 2, 3, hl);
    rect(buf, cx + 26, hy + 5, 5, 5, hb);
    rect(buf, cx + 27 + ts, hy + 9, 5, 13, hb);
    rect(buf, cx + 27 + ts, hy + 19, 4, 5, hd);
    rect(buf, cx + 28 + ts, hy + 11, 2, 3, hl);
    rect(buf, cx + 9, hy + 6, 2, 2, sig);
    rect(buf, cx + 25, hy + 6, 2, 2, sig);
  } else if (style === 'spacebuns') {
    // Iconic Pucca Double Buns!
    rect(buf, cx + 7, hy - 2, 6, 6, hb);
    rect(buf, cx + 8, hy - 1, 2, 2, hl);
    rect(buf, cx + 23, hy - 2, 6, 6, hb);
    rect(buf, cx + 24, hy - 1, 2, 2, hl);
    rect(buf, cx + 10, hy + 3, 2, 2, sig);
    rect(buf, cx + 24, hy + 3, 2, 2, sig);
    rect(buf, cx + 10, hy + 7, 16, 10, hd);
  } else if (style === 'braids') {
    rect(buf, cx + 8, hy + 1, 5, 4, hb);
    rect(buf, cx + 23, hy + 1, 5, 4, hb);
    rect(buf, cx + 9, hy + 2, 2, 1, hl);
    rect(buf, cx + 24, hy + 2, 2, 1, hl);
    for (let i = 0; i < 7; i += 1) {
      const zig = i % 2 === 0 ? 0 : 1;
      rect(buf, cx + 7 + zig, hy + 8 + i * 2, 3, 2, i % 2 === 0 ? hb : hd);
      rect(buf, cx + 26 - zig, hy + 8 + i * 2, 3, 2, i % 2 === 0 ? hb : hd);
    }
    rect(buf, cx + 8, hy + 22, 2, 2, sig);
    rect(buf, cx + 26, hy + 22, 2, 2, sig);
  } else if (style === 'ponytail') {
    const pt = f === 1 ? 1 : f === 3 ? -1 : 0;
    rect(buf, cx + 15, hy - 2, 6, 3, hb);
    rect(buf, cx + 21 + pt, hy + 1, 7, 14, hb);
    rect(buf, cx + 23 + pt, hy + 11, 5, 8, hd);
    rect(buf, cx + 22 + pt, hy + 4, 2, 4, hl);
    rect(buf, cx + 17, hy, 3, 2, sig);
  } else if (style === 'lowbun') {
    // Elegant ballerina low bun!
    rect(buf, cx + 10, hy + 7, 16, 10, hd);
    rect(buf, cx + 23, hy + 12, 6, 6, hb);
    rect(buf, cx + 24, hy + 13, 2, 2, hl);
    rect(buf, cx + 22, hy + 13, 2, 3, sig);
  } else if (style === 'wolfcut') {
    // Edgy layered wolf/hush cut with flared tips!
    rect(buf, cx + 9, hy + 7, 18, 11, hd);
    rect(buf, cx + 10, hy + 7, 16, 10, hb);
    rect(buf, cx + 7, hy + 15, 4, 4, hb);
    rect(buf, cx + 25, hy + 15, 4, 4, hb);
    px(buf, cx + 6, hy + 18, hd);
    px(buf, cx + 29, hy + 18, hd);
  } else if (style === 'halfup') {
    rect(buf, cx + 9 + sway, hy + 7, 18, 17, hd);
    rect(buf, cx + 10 + sway, hy + 8, 16, 15, hb);
    rect(buf, cx + 12 + sway, hy + 19, 2, 3, hl);
    rect(buf, cx + 22 + sway, hy + 19, 2, 3, hl);
  } else if (style === 'hime') {
    rect(buf, cx + 10, hy + 7, 16, 17, hd);
    rect(buf, cx + 11, hy + 8, 14, 15, hb);
  } else {
    // sleek bob
    rect(buf, cx + 9, hy + 7, 18, 10, hd);
    rect(buf, cx + 10, hy + 7, 16, 9, hb);
  }

  // -------------------------------------------------------------------------
  // 2) LEGS & BOOTS (Animated stepping!)
  // -------------------------------------------------------------------------
  let leftLegX = cx + 14;
  let rightLegX = cx + 19;
  let leftFootY = by + 13;
  let rightFootY = by + 13;

  if (mode === 'walk') {
    if (f === 1) {
      leftLegX = cx + 13;
      leftFootY = by + 12;
      rightLegX = cx + 20;
    } else if (f === 3) {
      leftLegX = cx + 15;
      rightLegX = cx + 21;
      rightFootY = by + 12;
    }
  } else if (mode === 'dance') {
    // 8-beat detailed K-POP footwork: side steps, kicks, cross-step & highlight jump!
    if (f8 === 1) {
      leftLegX = cx + 12;
      leftFootY = by + 11;
      rightLegX = cx + 20;
    } else if (f8 === 2) {
      leftLegX = cx + 13;
      rightLegX = cx + 21;
    } else if (f8 === 3) {
      leftLegX = cx + 13;
      rightLegX = cx + 21;
      rightFootY = by + 11;
    } else if (f8 === 4) {
      // Crisp center snap stance
      leftLegX = cx + 15;
      rightLegX = cx + 18;
    } else if (f8 === 5) {
      // Dynamic hip-turn step
      leftLegX = cx + 12;
      rightLegX = cx + 19;
      leftFootY = by + 12;
    } else if (f8 === 6) {
      // Highlight V-Jump! Both boots lifted!
      leftLegX = cx + 12;
      rightLegX = cx + 21;
      leftFootY = by + 11;
      rightFootY = by + 11;
    } else if (f8 === 7) {
      // Sassy pose kick
      leftLegX = cx + 14;
      rightLegX = cx + 21;
      rightFootY = by + 12;
    }
  }

  rect(buf, leftLegX, by + 9, 3, 5, SKIN);
  rect(buf, rightLegX, by + 9, 3, 5, SKIN);
  rect(buf, leftLegX, by + 12, 3, 2, outfit.socks);
  rect(buf, rightLegX, by + 12, 3, 2, outfit.socks);
  rect(buf, leftLegX - 1, leftFootY, 4, 3, outfit.boots);
  rect(buf, leftLegX - 1, leftFootY + 2, 4, 1, outfit.bootsShade);
  px(buf, leftLegX, leftFootY, sig); // Signature boot lace accent!
  rect(buf, rightLegX, rightFootY, 4, 3, outfit.boots);
  rect(buf, rightLegX, rightFootY + 2, 4, 1, outfit.bootsShade);
  px(buf, rightLegX + 2, rightFootY, sig);

  // -------------------------------------------------------------------------
  // 3) SKIRT & TORSO (Concept Uniform Tailored with Idol's Signature Color!)
  // -------------------------------------------------------------------------
  const skSway = mode === 'dance' ? sway : 0;
  rect(buf, cx + 12 + skSway, by + 5, 12, 5, outfit.skirt);
  rect(buf, cx + 11 + skSway, by + 7, 14, 3, outfit.skirt);
  rect(buf, cx + 11 + skSway, by + 9, 14, 1, sig); // Tailored signature hem stripe!
  px(buf, cx + 14 + skSway, by + 7, outfit.topShade);
  px(buf, cx + 18 + skSway, by + 7, outfit.topShade);
  px(buf, cx + 21 + skSway, by + 7, outfit.topShade);

  rect(buf, cx + 13, by, 10, 6, outfit.top);
  rect(buf, cx + 13, by + 4, 10, 2, outfit.topShade);
  rect(buf, cx + 15, by, 6, 2, outfit.collar);
  // Signature color ribbon / emblem bow on chest
  rect(buf, cx + 17, by + 1, 2, 3, sig);
  px(buf, cx + 16, by + 2, sig);
  px(buf, cx + 19, by + 2, sig);
  rect(buf, cx + 16, by - 2, 4, 2, SKIN_SHADE);

  // -------------------------------------------------------------------------
  // 4) ARMS + CHOREOGRAPHY POSES / MIC / GOLDEN TROPHY
  // -------------------------------------------------------------------------
  if (mode === 'trophy') {
    rect(buf, cx + 10, by, 3, 2, outfit.top);
    rect(buf, cx + 8, by - 2, 3, 3, SKIN);
    rect(buf, cx + 23, by, 3, 2, outfit.top);
    rect(buf, cx + 25, by - 2, 3, 3, SKIN);
    // 16-bit Golden Trophy
    const ty = by - 9;
    rect(buf, cx + 24, ty, 7, 4, '#fbbf24');
    rect(buf, cx + 25, ty + 1, 2, 2, '#fef9c3');
    px(buf, cx + 23, ty + 1, '#f59e0b');
    px(buf, cx + 31, ty + 1, '#f59e0b');
    rect(buf, cx + 26, ty + 4, 3, 2, '#f59e0b');
    rect(buf, cx + 25, ty + 6, 5, 1, '#d97706');
  } else if (mode === 'ending') {
    rect(buf, cx + 10, by, 3, 3, outfit.top);
    rect(buf, cx + 11, by - 2, 3, 3, SKIN);
    rect(buf, cx + 23, by, 3, 3, outfit.top);
    rect(buf, cx + 22, by - 2, 3, 3, SKIN);
    // Floating pixel heart in idol's signature color!
    px(buf, cx + 28, hy + 4, sig);
    px(buf, cx + 30, hy + 4, sig);
    rect(buf, cx + 28, hy + 5, 3, 1, sig);
    px(buf, cx + 29, hy + 6, '#f43f5e');
  } else if (mode === 'dance') {
    // 8-step detailed K-POP idol choreography poses!
    if (f8 === 0) {
      // 1) Custom mic hold + groove bounce
      rect(buf, cx + 10, by + 1, 3, 3, outfit.top);
      rect(buf, cx + 10, by + 4, 2, 2, SKIN);
      rect(buf, cx + 23, by, 3, 2, outfit.top);
      rect(buf, cx + 25, by - 1, 2, 3, SKIN);
      rect(buf, cx + 26, by - 4, 2, 2, sig);
      rect(buf, cx + 26, by - 2, 1, 3, '#475569');
    } else if (f8 === 1) {
      // 2) Left high diagonal point-dance!
      rect(buf, cx + 9, by - 1, 4, 2, outfit.top);
      rect(buf, cx + 7, by - 4, 3, 4, SKIN);
      rect(buf, cx + 23, by + 1, 3, 2, outfit.top);
      rect(buf, cx + 25, by + 2, 2, 2, SKIN);
    } else if (f8 === 2) {
      // 3) Wide wing wave (shoulders out!)
      rect(buf, cx + 8, by + 1, 5, 2, outfit.top);
      rect(buf, cx + 6, by, 3, 2, SKIN);
      rect(buf, cx + 23, by + 1, 5, 2, outfit.top);
      rect(buf, cx + 27, by, 3, 2, SKIN);
    } else if (f8 === 3) {
      // 4) Right high wave + sparkle!
      rect(buf, cx + 10, by + 1, 3, 2, outfit.top);
      rect(buf, cx + 9, by + 3, 2, 2, SKIN);
      rect(buf, cx + 23, by - 1, 4, 2, outfit.top);
      rect(buf, cx + 26, by - 4, 3, 4, SKIN);
    } else if (f8 === 4) {
      // 5) Sync chest cross / center clap point!
      rect(buf, cx + 11, by + 1, 4, 2, outfit.top);
      rect(buf, cx + 15, by + 2, 2, 2, SKIN);
      rect(buf, cx + 21, by + 1, 4, 2, outfit.top);
      rect(buf, cx + 19, by + 2, 2, 2, SKIN);
    } else if (f8 === 5) {
      // 6) Sassy hip-hand + salute point!
      rect(buf, cx + 9, by + 2, 3, 2, outfit.top);
      rect(buf, cx + 10, by + 4, 2, 2, SKIN);
      rect(buf, cx + 23, by - 1, 3, 3, outfit.top);
      rect(buf, cx + 24, by - 3, 2, 3, SKIN);
    } else if (f8 === 6) {
      // 7) Both arms HIGH V-JUMP climax!
      rect(buf, cx + 9, by - 1, 4, 2, outfit.top);
      rect(buf, cx + 7, by - 4, 3, 3, SKIN);
      rect(buf, cx + 23, by - 1, 4, 2, outfit.top);
      rect(buf, cx + 26, by - 4, 3, 3, SKIN);
      px(buf, cx + 6, by - 6, '#fde047');
      px(buf, cx + 29, by - 6, '#fde047');
    } else {
      // 8) Cheek heart / camera wink pose!
      rect(buf, cx + 10, by, 3, 3, outfit.top);
      rect(buf, cx + 11, by - 2, 3, 3, SKIN);
      rect(buf, cx + 23, by + 1, 3, 2, outfit.top);
      rect(buf, cx + 25, by + 2, 2, 2, SKIN);
      px(buf, cx + 28, hy + 5, sig);
      px(buf, cx + 30, hy + 5, sig);
      rect(buf, cx + 28, hy + 6, 3, 1, '#f43f5e');
    }
  } else if (mode === 'walk') {
    const swing = f === 1 ? -1 : f === 3 ? 1 : 0;
    rect(buf, cx + 10, by + 1 + swing, 3, 3, outfit.top);
    rect(buf, cx + 10, by + 4 + swing, 2, 2, SKIN);
    rect(buf, cx + 23, by + 1 - swing, 3, 3, outfit.top);
    rect(buf, cx + 24, by + 4 - swing, 2, 2, SKIN);
  } else {
    rect(buf, cx + 10, by + 1, 3, 3, outfit.top);
    rect(buf, cx + 10, by + 4, 2, 2, SKIN);
    rect(buf, cx + 23, by + 1, 3, 3, outfit.top);
    rect(buf, cx + 24, by + 4, 2, 2, SKIN);
  }

  // -------------------------------------------------------------------------
  // 5) CHIBI HEAD, 5 DISTINCT EYE SHAPES & FACIAL BEAUTY MARKS!
  // -------------------------------------------------------------------------
  rect(buf, cx + 11, hy + 4, 14, 11, SKIN);
  rect(buf, cx + 12, hy + 14, 12, 2, SKIN);
  rect(buf, cx + 13, hy + 15, 10, 1, SKIN_SHADE);
  rect(buf, cx + 10, hy + 9, 1, 3, SKIN_SHADE);
  rect(buf, cx + 25, hy + 9, 1, 3, SKIN_SHADE);

  // Cheeks & Facial Trademarks
  rect(buf, cx + 12, hy + 12, 2, 1, BLUSH);
  rect(buf, cx + 22, hy + 12, 2, 1, BLUSH);
  if (mark === 'sparkle_blush') {
    px(buf, cx + 12, hy + 12, '#ff6b8b');
    px(buf, cx + 13, hy + 12, '#fff1f2');
    px(buf, cx + 22, hy + 12, '#fff1f2');
    px(buf, cx + 23, hy + 12, '#ff6b8b');
  } else if (mark === 'mole_eye') {
    px(buf, cx + 14, hy + 12, '#3b241d'); // Iconic under-eye beauty mark!
  } else if (mark === 'mole_cheek') {
    px(buf, cx + 21, hy + 13, '#3b241d'); // Iconic cheek/lip beauty mole!
  } else if (mark === 'mole_nose') {
    px(buf, cx + 18, hy + 11, '#4a2e25');
  } else if (mark === 'freckles') {
    px(buf, cx + 12, hy + 11, '#c98265');
    px(buf, cx + 14, hy + 12, '#c98265');
    px(buf, cx + 21, hy + 12, '#c98265');
    px(buf, cx + 23, hy + 11, '#c98265');
  }

  // Expressive Eyes tailored by `eyeType`!
  const isWinking = (mode === 'dance' && f === 2) || mode === 'ending';
  const isHappyClosed = (mode === 'trophy' && f === 2) || (eyeType === 'bright' && mode === 'dance' && f === 1);
  const iris = hairPal.eye;

  const drawEye = (ex, isLeft) => {
    if ((isHappyClosed) || (!isLeft && isWinking)) {
      rect(buf, ex, hy + 10, 3, 1, INK);
      px(buf, ex - 1, hy + 11, INK);
      px(buf, ex + 3, hy + 11, INK);
      return;
    }
    if (eyeType === 'cat' || eyeType === 'fox') {
      // Sharp upturned feline/fox eye with wing lash!
      rect(buf, ex, hy + 8, 3, 1, INK);
      px(buf, isLeft ? ex - 1 : ex + 3, hy + 7, INK); // upturned cat wing!
      rect(buf, ex, hy + 9, 3, 2, iris);
      px(buf, ex + 1, hy + 9, '#181426');
      px(buf, ex, hy + 9, '#ffffff');
      px(buf, ex + 2, hy + 10, sig); // subtle colored iris sparkle!
    } else if (eyeType === 'doll') {
      // Huge sparkling doll eyes with double catchlights!
      rect(buf, ex, hy + 7, 3, 1, INK);
      px(buf, isLeft ? ex - 1 : ex + 3, hy + 8, INK);
      rect(buf, ex, hy + 8, 3, 4, iris);
      rect(buf, ex + (isLeft ? 0 : 1), hy + 9, 2, 2, '#181426');
      px(buf, ex, hy + 8, '#ffffff');
      px(buf, ex + 2, hy + 11, '#ffffff');
    } else if (eyeType === 'chic') {
      // Cool half-lidded chic eyes
      rect(buf, ex, hy + 8, 3, 1, INK);
      rect(buf, ex, hy + 9, 3, 2, iris);
      px(buf, ex + 1, hy + 9, '#161322');
      px(buf, ex, hy + 9, '#ffffff');
    } else {
      // Puppy / Bright round adorable eyes
      rect(buf, ex, hy + 8, 3, 1, INK);
      rect(buf, ex, hy + 9, 3, 3, iris);
      rect(buf, ex + (isLeft ? 0 : 1), hy + 9, 2, 2, '#181426');
      px(buf, ex, hy + 9, '#ffffff');
      px(buf, ex + 2, hy + 11, '#ffffff');
    }
  };

  drawEye(cx + 13, true);
  drawEye(cx + 20, false);

  // Mouth
  if ((mode === 'dance' && (f === 0 || f === 2)) || mode === 'trophy' || mode === 'ending') {
    rect(buf, cx + 17, hy + 13, 2, 2, '#f43f5e');
    px(buf, cx + 17, hy + 13, '#fda4af');
  } else {
    rect(buf, cx + 17, hy + 13, 2, 1, '#be123c');
  }

  // -------------------------------------------------------------------------
  // 6) FRONT HAIR, 6 DISTINCT BANGS STYLES & SIDE LOCKS
  // -------------------------------------------------------------------------
  rect(buf, cx + 12, hy, 12, 2, hb);
  rect(buf, cx + 10, hy + 2, 16, 4, hb);
  rect(buf, cx + 11, hy + 1, 14, 1, hb);
  // Glossy hair highlight arc
  rect(buf, cx + 13, hy + 2, 3, 1, hl);
  rect(buf, cx + 18, hy + 2, 5, 1, hl);

  if (bangs === 'full') {
    // Full straight blunt idol bangs!
    rect(buf, cx + 11, hy + 5, 14, 3, hb);
    rect(buf, cx + 11, hy + 7, 14, 1, hd);
    px(buf, cx + 15, hy + 6, hl);
    px(buf, cx + 20, hy + 6, hl);
  } else if (bangs === 'parted') {
    // Goddess 5:5 center-parted bangs showing forehead!
    rect(buf, cx + 10, hy + 5, 5, 3, hb);
    rect(buf, cx + 21, hy + 5, 5, 3, hb);
    px(buf, cx + 15, hy + 5, hb);
    px(buf, cx + 20, hy + 5, hb);
  } else if (bangs === 'side') {
    // Sleek asymmetrical side-swept bangs
    rect(buf, cx + 11, hy + 5, 9, 2, hb);
    rect(buf, cx + 11, hy + 7, 5, 1, hd);
    rect(buf, cx + 22, hy + 5, 3, 3, hb);
  } else if (bangs === 'curtain') {
    // Soft curtain bangs curving outward
    rect(buf, cx + 10, hy + 5, 6, 2, hb);
    rect(buf, cx + 20, hy + 5, 6, 2, hb);
    rect(buf, cx + 10, hy + 7, 3, 2, hb);
    rect(buf, cx + 23, hy + 7, 3, 2, hb);
  } else if (bangs === 'choppy') {
    // Trendy choppy playful bangs!
    rect(buf, cx + 11, hy + 5, 14, 2, hb);
    px(buf, cx + 12, hy + 7, hb);
    px(buf, cx + 16, hy + 7, hb);
    px(buf, cx + 20, hy + 7, hb);
    px(buf, cx + 23, hy + 7, hb);
  } else {
    // Air / see-through bangs
    rect(buf, cx + 11, hy + 5, 4, 3, hb);
    rect(buf, cx + 17, hy + 5, 2, 3, hb);
    rect(buf, cx + 21, hy + 5, 4, 3, hb);
  }

  // Side locks framing face
  const lockLen = style === 'hime' ? 10 : style === 'bob' ? 7 : 10;
  rect(buf, cx + 9, hy + 5, 2, lockLen, hb);
  rect(buf, cx + 25, hy + 5, 2, lockLen, hb);
  if (style === 'hime') {
    // Signature crisp hime-cut horizontal cheek shelves!
    rect(buf, cx + 9, hy + 13, 3, 2, hd);
    rect(buf, cx + 24, hy + 13, 3, 2, hd);
  }

  // -------------------------------------------------------------------------
  // 7) 16 ICONIC IDOL TRADEMARKS & PROPS (Instantly Recognizable Silhouettes!)
  // -------------------------------------------------------------------------
  if (tm === 'cat_ears') {
    // Cute Cat Ears! (Haerin, Jennie, Yeji, Ningning, Narin...)
    rect(buf, cx + 10, hy - 3, 4, 4, hb);
    px(buf, cx + 11, hy - 4, hb);
    rect(buf, cx + 11, hy - 2, 2, 2, '#fda4af');
    rect(buf, cx + 22, hy - 3, 4, 4, hb);
    px(buf, cx + 24, hy - 4, hb);
    rect(buf, cx + 23, hy - 2, 2, 2, '#fda4af');
  } else if (tm === 'bunny_ears') {
    // Tall Adorable Bunny Ears! (Wonyoung, Nayeon, Arin, Eunha...)
    rect(buf, cx + 11, hy - 7, 3, 8, '#ffffff');
    rect(buf, cx + 12, hy - 6, 1, 5, '#f9a8d4');
    rect(buf, cx + 22, hy - 7, 3, 8, '#ffffff');
    rect(buf, cx + 23, hy - 6, 1, 5, '#f9a8d4');
  } else if (tm === 'puppy_ears') {
    // Floppy Cute Puppy Ears! (An Yujin, Winter, Yuqi, Jiwoo...)
    rect(buf, cx + 7, hy + 1, 4, 6, hb);
    rect(buf, cx + 6, hy + 4, 3, 4, hd);
    rect(buf, cx + 25, hy + 1, 4, 6, hb);
    rect(buf, cx + 27, hy + 4, 3, 4, hd);
  } else if (tm === 'fox_ears') {
    // Pointy Fox Ears with white tips! (Yeji, Seulgi, Sana, Gawon...)
    rect(buf, cx + 9, hy - 4, 4, 5, '#fb923c');
    px(buf, cx + 10, hy - 5, '#ffffff');
    rect(buf, cx + 10, hy - 2, 2, 2, '#fed7aa');
    rect(buf, cx + 23, hy - 4, 4, 5, '#fb923c');
    px(buf, cx + 25, hy - 5, '#ffffff');
    rect(buf, cx + 24, hy - 2, 2, 2, '#fed7aa');
  } else if (tm === 'beret') {
    // Chic Parisian Idol Beret! (Chaewon, Jisoo, Liz, Haewon...)
    rect(buf, cx + 10, hy - 4, 17, 5, sig);
    rect(buf, cx + 12, hy - 5, 12, 2, sig);
    rect(buf, cx + 17, hy - 6, 2, 1, INK); // beret stem
    rect(buf, cx + 12, hy - 3, 5, 1, '#ffffff');
  } else if (tm === 'headphones') {
    // Y2K Idol Headphones! (Hanni, Minji, Ryujin, Bae, Moonbyul...)
    rect(buf, cx + 10, hy - 2, 16, 2, '#e2e8f0');
    rect(buf, cx + 8, hy, 2, 9, '#cbd5e1');
    rect(buf, cx + 26, hy, 2, 9, '#cbd5e1');
    rect(buf, cx + 6, hy + 7, 4, 6, sig);
    rect(buf, cx + 26, hy + 7, 4, 6, sig);
    rect(buf, cx + 7, hy + 8, 2, 4, '#ffffff');
    rect(buf, cx + 27, hy + 8, 2, 4, '#ffffff');
  } else if (tm === 'sunglasses') {
    // Stylish Shades Resting on Hair! (Hwasa, Lisa, Hyolyn, Yunjin, Giselle...)
    rect(buf, cx + 11, hy + 1, 6, 4, '#09090b');
    rect(buf, cx + 19, hy + 1, 6, 4, '#09090b');
    rect(buf, cx + 17, hy + 2, 2, 1, '#fbbf24');
    px(buf, cx + 12, hy + 2, sig);
    px(buf, cx + 20, hy + 2, sig);
  } else if (tm === 'angel_halo') {
    // Glowing Angel Halo Above Head! (Irene, Tzuyu, Dahyun, Anna, Rora...)
    const hFloat = f % 2 === 0 ? 0 : -1;
    rect(buf, cx + 13, hy - 5 + hFloat, 10, 2, '#fde047');
    rect(buf, cx + 15, hy - 5 + hFloat, 6, 1, '#ffffff');
  } else if (tm === 'crown_mini') {
    // Princess / Queen Golden Tiara! (Miyeon, Yuna, Jihyo, Belle, Solar...)
    rect(buf, cx + 14, hy - 3, 8, 3, '#fbbf24');
    px(buf, cx + 14, hy - 4, '#fde047');
    px(buf, cx + 18, hy - 5, '#fde047');
    px(buf, cx + 21, hy - 4, '#fde047');
    px(buf, cx + 18, hy - 2, sig);
  } else if (tm === 'ribbon_big') {
    // Giant Princess Bow on Top! (Wonyoung, Wonhee, Tiffany, Lia...)
    rect(buf, cx + 12, hy - 4, 5, 4, sig);
    rect(buf, cx + 19, hy - 4, 5, 4, sig);
    rect(buf, cx + 17, hy - 3, 2, 3, '#ffffff');
    px(buf, cx + 13, hy - 3, '#ffffff');
    px(buf, cx + 22, hy - 3, '#ffffff');
  } else if (tm === 'flower') {
    // Blooming Flower Clip! (Sakura, Rosé, Joy, Yoona, Danielle...)
    rect(buf, cx + 22, hy + 1, 5, 5, sig);
    px(buf, cx + 24, hy + 3, '#fde047');
    px(buf, cx + 22, hy + 1, '#ffffff');
    px(buf, cx + 26, hy + 5, '#22c55e');
  } else if (tm === 'cherry') {
    // Twin Cherry Hairpin! (Rei, Eunchae, Yeri, Momo, Moka...)
    rect(buf, cx + 22, hy + 3, 2, 2, '#ef4444');
    rect(buf, cx + 25, hy + 4, 2, 2, '#ef4444');
    px(buf, cx + 23, hy + 2, '#22c55e');
    px(buf, cx + 25, hy + 2, '#22c55e');
    px(buf, cx + 24, hy + 1, '#22c55e');
  } else if (tm === 'butterfly') {
    // Floating Pixel Butterfly Aura! (Karina, Taeyeon, Sullyoon, YooA, Sunmi...)
    const bf = f % 2 === 0 ? 0 : -1;
    rect(buf, cx + 27, hy - 3 + bf, 2, 3, sig);
    rect(buf, cx + 30, hy - 3 + bf, 2, 3, sig);
    px(buf, cx + 29, hy - 2 + bf, '#ffffff');
    px(buf, cx + 28, hy - 1 + bf, '#fde047');
  } else if (tm === 'guitar_star') {
    // Floating Rock-Star Emblem! (QWER, Lily, Rami, Siri...)
    const sf = f % 2 === 0 ? 0 : -1;
    rect(buf, cx + 27, hy - 3 + sf, 3, 3, '#fde047');
    px(buf, cx + 28, hy - 4 + sf, '#fde047');
    px(buf, cx + 28, hy + sf, '#fde047');
    px(buf, cx + 26, hy - 2 + sf, '#fde047');
    px(buf, cx + 30, hy - 2 + sf, '#fde047');
    px(buf, cx + 28, hy - 2 + sf, sig);
  } else if (tm === 'lightning') {
    // Electric Girl-Crush Spark! (Soyeon, Ahyeon, SinB, Bora, Hyoyeon...)
    const lf = f % 2 === 0 ? 0 : -1;
    rect(buf, cx + 28, hy - 4 + lf, 3, 2, '#fde047');
    rect(buf, cx + 27, hy - 2 + lf, 3, 2, sig);
    rect(buf, cx + 28, hy + lf, 2, 2, '#fde047');
  } else if (tm === 'swan_pearl') {
    // Elegant Pearl Headband! (Kazuha, Mina, Seohyun, Shuhua, Krystal...)
    px(buf, cx + 12, hy + 1, '#ffffff');
    px(buf, cx + 15, hy, '#ffffff');
    px(buf, cx + 18, hy, '#f8fafc');
    px(buf, cx + 21, hy, '#ffffff');
    px(buf, cx + 24, hy + 1, '#ffffff');
  }

  // Extra golden sparkle pixels when this idol triggers a Live Stage Bonus!
  if (bonusActive) {
    const sp = f % 2 === 0 ? 0 : -1;
    px(buf, cx + 4, hy + 2 + sp, '#fde047');
    px(buf, cx + 3, hy + 3 + sp, '#ffffff');
    px(buf, cx + 5, hy + 3 + sp, '#ffffff');
    px(buf, cx + 4, hy + 4 + sp, '#fde047');
    px(buf, cx + 32, hy + 1 - sp, '#fde047');
    px(buf, cx + 31, hy + 2 - sp, '#ffffff');
    px(buf, cx + 33, hy + 2 - sp, '#ffffff');
    px(buf, cx + 32, hy + 3 - sp, '#fde047');
  }

  return applyOutline(buf, INK);
}

/**
 * Draw Tuxedo Awards MC Pixel Character (40x46)
 */
function buildMcBuffer({ pose = 'announce', holdingTrophy = true, frame = 0 }) {
  const buf = createBuffer();
  const f = frame % 4;
  const cx = 2;
  const hy = 9;
  const by = 25;

  // Tuxedo Shoes & Pants
  rect(buf, cx + 13, by + 10, 4, 6, '#1e293b');
  rect(buf, cx + 19, by + 10, 4, 6, '#1e293b');
  rect(buf, cx + 12, by + 15, 5, 2, '#09090b');
  rect(buf, cx + 19, by + 15, 5, 2, '#09090b');

  // Tuxedo Jacket & Crisp White Shirt + Red/Gold Bowtie
  rect(buf, cx + 12, by, 12, 11, '#0f172a');
  rect(buf, cx + 16, by, 4, 9, '#f8fafc');
  rect(buf, cx + 14, by + 1, 2, 5, '#334155');
  rect(buf, cx + 20, by + 1, 2, 5, '#334155');
  rect(buf, cx + 16, by + 1, 4, 2, '#e11d48');
  px(buf, cx + 17, by + 1, '#fbbf24');
  rect(buf, cx + 16, by - 2, 4, 2, SKIN_SHADE);

  if (pose === 'handoff') {
    rect(buf, cx + 9, by + 1, 3, 6, '#0f172a');
    rect(buf, cx + 9, by + 7, 2, 2, SKIN);
    rect(buf, cx + 24, by + 1, 5, 3, '#0f172a');
    rect(buf, cx + 28, by + 1, 3, 3, SKIN);
    if (holdingTrophy) {
      rect(buf, cx + 27, by - 5, 7, 4, '#fbbf24');
      rect(buf, cx + 28, by - 4, 2, 2, '#fef9c3');
      rect(buf, cx + 29, by - 1, 3, 2, '#f59e0b');
      rect(buf, cx + 28, by + 1, 5, 1, '#d97706');
    }
  } else if (pose === 'clap') {
    const cOff = f % 2 === 0 ? 0 : 1;
    rect(buf, cx + 10 + cOff, by + 2, 4, 3, '#0f172a');
    rect(buf, cx + 14 + cOff, by + 3, 3, 2, SKIN);
    rect(buf, cx + 22 - cOff, by + 2, 4, 3, '#0f172a');
    rect(buf, cx + 19 - cOff, by + 3, 3, 2, SKIN);
  } else {
    rect(buf, cx + 9, by + 1, 3, 5, '#0f172a');
    rect(buf, cx + 8, by + 4, 3, 3, SKIN);
    rect(buf, cx + 5, by + 1, 5, 6, '#fbbf24');
    rect(buf, cx + 6, by + 2, 3, 4, '#fef08a');
    rect(buf, cx + 24, by + 1, 3, 4, '#0f172a');
    rect(buf, cx + 25, by + 2, 2, 3, SKIN);
    rect(buf, cx + 26, by - 1, 2, 2, '#e2e8f0');
    rect(buf, cx + 26, by + 1, 1, 3, '#475569');
  }

  // Head & Face
  rect(buf, cx + 12, hy + 4, 12, 11, SKIN);
  rect(buf, cx + 13, hy + 14, 10, 2, SKIN);
  rect(buf, cx + 14, hy + 9, 2, 3, '#1e293b');
  px(buf, cx + 14, hy + 9, '#ffffff');
  rect(buf, cx + 20, hy + 9, 2, 3, '#1e293b');
  px(buf, cx + 20, hy + 9, '#ffffff');
  rect(buf, cx + 16, hy + 13, 4, 1, pose === 'announce' && f % 2 === 1 ? '#f43f5e' : '#9f1239');

  // Swept MC Hair
  rect(buf, cx + 11, hy, 14, 5, '#1e293b');
  rect(buf, cx + 10, hy + 2, 16, 4, '#1e293b');
  rect(buf, cx + 13, hy + 1, 4, 1, '#475569');
  rect(buf, cx + 19, hy + 2, 4, 1, '#475569');
  rect(buf, cx + 11, hy + 5, 3, 3, '#1e293b');
  rect(buf, cx + 22, hy + 5, 3, 3, '#1e293b');

  // Extra golden sparkle pixels when this idol triggers a Live Stage Bonus!
  if (bonusActive) {
    const sp = f % 2 === 0 ? 0 : -1;
    px(buf, cx + 4, hy + 2 + sp, '#fde047');
    px(buf, cx + 3, hy + 3 + sp, '#ffffff');
    px(buf, cx + 5, hy + 3 + sp, '#ffffff');
    px(buf, cx + 4, hy + 4 + sp, '#fde047');
    px(buf, cx + 32, hy + 1 - sp, '#fde047');
    px(buf, cx + 31, hy + 2 - sp, '#ffffff');
    px(buf, cx + 33, hy + 2 - sp, '#ffffff');
    px(buf, cx + 32, hy + 3 - sp, '#fde047');
  }

  return applyOutline(buf, INK);
}

function paintBufferToCanvas(canvas, buf) {
  if (!canvas || !buf) return;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, W, H);
  for (let y = 0; y < H; y += 1) {
    for (let x = 0; x < W; x += 1) {
      const col = buf[y][x];
      if (col) {
        ctx.fillStyle = col;
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
}

/**
 * Differentiated Photo/Trademark-Based Chibi Pixel Art K-POP Idol Sprite
 */
export default function PixelIdolSprite({
  idol,
  liveMaster,
  conceptId = 'highteen',
  mode = 'dance', // 'dance' | 'walk' | 'trophy' | 'ending' | 'idle'
  frame: externalFrame = null,
  facing = 'front',
  size = 'md', // 'sm' | 'md' | 'lg' | 'xl'
  showName = true,
  speechBubble = '',
  speechHighlight = false,
  bonusActive = false,
  className = ''
}) {
  const canvasRef = useRef(null);
  const [internalFrame, setInternalFrame] = useState(0);
  const [sampledHair, setSampledHair] = useState(null);

  const source = useMemo(() => resolvePhotoSource(idol, liveMaster), [idol, liveMaster]);
  const traits = useMemo(() => getIdolTraits(idol), [idol]);
  const outfit = CONCEPT_OUTFITS[conceptId] || CONCEPT_OUTFITS.highteen;

  // Sample real photo hair color for uncurated idols when same-origin/CORS-readable
  useEffect(() => {
    setSampledHair(null);
    if (!source?.src) return undefined;
    if (IDOL_TRAIT_OVERRIDES[idol?.name]) return undefined;

    let cancelled = false;
    const img = new Image();
    if (!source.src.startsWith('data:') && !source.src.startsWith('/')) {
      img.crossOrigin = 'anonymous';
    }
    img.onload = () => {
      if (cancelled) return;
      try {
        const c = document.createElement('canvas');
        c.width = 24;
        c.height = 24;
        const ctx = c.getContext('2d');
        if (!ctx) return;
        const sw = img.naturalWidth;
        const sh = img.naturalHeight;
        const crop = Math.min(sw, sh) * 0.7;
        ctx.drawImage(img, (sw - crop) / 2, sh * 0.04, crop, crop, 0, 0, 24, 24);
        const data = ctx.getImageData(7, 2, 10, 5).data;
        let rSum = 0;
        let gSum = 0;
        let bSum = 0;
        let cnt = 0;
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          if (r > 240 && g > 240 && b > 240) continue;
          rSum += r;
          gSum += g;
          bSum += b;
          cnt += 1;
        }
        if (cnt >= 10) {
          const r = rSum / cnt;
          const g = gSum / cnt;
          const b = bSum / cnt;
          setSampledHair({
            base: rgbToHex(r, g, b),
            dark: shiftRgb(r, g, b, -45),
            light: shiftRgb(r, g, b, 50),
            eye: shiftRgb(r, g, b, -20)
          });
        }
      } catch {
        // Cross-origin fallback: keep deterministic idol traits
      }
    };
    img.src = source.src;
    return () => {
      cancelled = true;
    };
  }, [source?.src, idol?.name]);

  useEffect(() => {
    if (externalFrame !== null || mode === 'idle') return undefined;
    const speed = mode === 'walk' ? 190 : mode === 'trophy' ? 260 : 230;
    const t = setInterval(() => {
      setInternalFrame((f) => (f + 1) % 8);
    }, speed);
    return () => clearInterval(t);
  }, [externalFrame, mode]);

  const activeFrame = externalFrame !== null ? externalFrame : internalFrame;
  const hairPal = sampledHair || HAIR_PALETTES[traits.hair] || HAIR_PALETTES.jetblack;

  useEffect(() => {
    const buf = buildIdolBuffer({
      hairPal,
      traits,
      outfit,
      mode,
      frame: activeFrame,
      bonusActive
    });
    paintBufferToCanvas(canvasRef.current, buf);
  }, [hairPal, traits, outfit, mode, activeFrame, bonusActive]);

  const scale =
    size === 'xl'
      ? 3.1
      : size === 'lg'
        ? 2.5
        : size === 'sm'
          ? 1.55
          : size === 'xs'
            ? 1.12
            : 2.1;
  const pxW = Math.round(W * scale);
  const pxH = Math.round(H * scale);
  const textSize =
    size === 'xl' || size === 'lg'
      ? 'text-xs'
      : size === 'xs'
        ? 'text-[9px]'
        : size === 'sm'
          ? 'text-[10px]'
          : 'text-[11px]';

  return (
    <div className={`relative inline-flex flex-col items-center select-none ${className}`}>
      {speechBubble && (
        <div
          className={`mb-1 max-w-[185px] rounded-xl border-2 px-2.5 py-1 text-center text-[10px] font-black shadow-lg sm:text-[11px] ${
            speechHighlight
              ? 'border-amber-300 bg-gradient-to-r from-amber-300 via-yellow-200 to-pink-200 text-slate-950 shadow-[0_0_20px_rgba(251,191,36,0.85)]'
              : 'border-slate-900 bg-white/95 text-slate-950'
          }`}
        >
          {speechBubble}
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{
          width: pxW,
          height: pxH,
          transform: facing === 'left' ? 'scaleX(-1)' : undefined,
          filter: bonusActive ? 'drop-shadow(0 0 12px rgba(250, 204, 21, 0.95))' : undefined
        }}
        className="pixelated drop-shadow-[0_4px_6px_rgba(0,0,0,0.65)]"
      />

      <div
        className="-mt-1 rounded-full bg-black/55 blur-[1px]"
        style={{ width: Math.round(pxW * 0.5), height: 5 }}
      />

      {showName && idol && (
        <span
          className={`mt-1 whitespace-nowrap rounded bg-slate-950/90 px-1.5 py-0.5 font-black text-white ring-1 ${textSize}`}
          style={{ borderColor: traits.sig, boxShadow: `0 0 8px ${traits.sig}33` }}
        >
          {idol.name}
        </span>
      )}
    </div>
  );
}

/**
 * Tuxedo Pixel-Art Awards Ceremony MC / Presenter
 */
export function PixelMcSprite({
  pose = 'announce',
  holdingTrophy = true,
  size = 'lg',
  speechBubble = '',
  className = ''
}) {
  const canvasRef = useRef(null);
  const [frame, setFrame] = useState(0);

  useEffect(() => {
    const t = setInterval(() => setFrame((f) => (f + 1) % 4), 280);
    return () => clearInterval(t);
  }, []);

  useEffect(() => {
    const buf = buildMcBuffer({ pose, holdingTrophy, frame });
    paintBufferToCanvas(canvasRef.current, buf);
  }, [pose, holdingTrophy, frame]);

  const scale = size === 'lg' ? 2.5 : size === 'sm' ? 1.55 : size === 'xs' ? 1.2 : 2.05;
  const pxW = Math.round(W * scale);
  const pxH = Math.round(H * scale);

  return (
    <div className={`relative inline-flex flex-col items-center select-none ${className}`}>
      {speechBubble && (
        <div className="mb-1 max-w-[190px] rounded-xl border-2 border-amber-400 bg-slate-950/95 px-2.5 py-1 text-center text-[11px] font-black text-amber-200 shadow-lg">
          {speechBubble}
        </div>
      )}

      <canvas
        ref={canvasRef}
        width={W}
        height={H}
        style={{ width: pxW, height: pxH }}
        className="pixelated drop-shadow-[0_4px_8px_rgba(0,0,0,0.75)]"
      />
      <div
        className="-mt-1 rounded-full bg-black/55 blur-[1px]"
        style={{ width: Math.round(pxW * 0.52), height: 5 }}
      />
      <span className="mt-1 rounded bg-amber-500/20 px-2 py-0.5 text-[10px] font-black text-amber-200 ring-1 ring-amber-400/50">
        시상식 MC
      </span>
    </div>
  );
}
