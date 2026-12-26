import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { FastForward, Music2, Play, SkipForward, Sparkles, Trophy, Volume2, Zap } from 'lucide-react';
import { IDOL_MAP } from '../data/idols';
import { AgencyLogo } from '../data/agencyLogos';
import {
  pickStageLine,
  pickUniqueDebutSong,
  rollStageBonusEvents
} from '../data/debutSongs';
import { ENCORE_PLEDGES, detectHiddenChemistries } from '../data/seasonContent';
import {
  MUSIC_SHOWS,
  SCORE_CATEGORIES,
  computeTeamSynergies,
  simulateSingleMusicShow
} from '../utils/draftLogic';
import { sound, selectGroupTrack } from '../utils/sound';
import PixelIdolSprite from './PixelIdolSprite';
import YoutubeInstPlayer from './YoutubeInstPlayer';
import VolumeMixerButton from './VolumeMixerButton';

// ============================================================================
// AUTHENTIC BROADCAST SHOW LOGOS (KBS 뮤직뱅크 / MBC 음악중심 / SBS 인기가요 / Mnet 엠카)
// ============================================================================
export function MusicShowLogo({ showId, size = 'md' }) {
  const h = size === 'lg' ? 56 : size === 'xs' ? 24 : size === 'sm' ? 32 : 42;

  if (showId === 'musicbank') {
    return (
      <svg viewBox="0 0 180 56" style={{ height: h }} className="w-auto shrink-0 select-none">
        <defs>
          <linearGradient id="mbBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#0284c7" />
            <stop offset="100%" stopColor="#1d4ed8" />
          </linearGradient>
        </defs>
        <rect x="2" y="4" width="176" height="48" rx="10" fill="url(#mbBg)" stroke="#7dd3fc" strokeWidth="2" />
        {/* KBS mini tag */}
        <rect x="10" y="10" width="32" height="14" rx="3" fill="#ffffff" />
        <text x="26" y="20.5" textAnchor="middle" fontSize="9.5" fontWeight="900" fill="#1d4ed8" fontFamily="sans-serif">
          KBS
        </text>
        {/* Music Note / Bank Equalizer Bars */}
        <rect x="14" y="34" width="4" height="10" rx="1" fill="#fde047" />
        <rect x="21" y="29" width="4" height="15" rx="1" fill="#38bdf8" />
        <rect x="28" y="32" width="4" height="12" rx="1" fill="#f472b6" />
        <rect x="35" y="27" width="4" height="17" rx="1" fill="#ffffff" />
        {/* Stylized Title */}
        <text x="48" y="30" fontSize="19" fontWeight="900" fill="#ffffff" fontFamily="sans-serif" letterSpacing="-0.5">
          뮤직뱅크
        </text>
        <text x="49" y="44" fontSize="9.5" fontWeight="800" fill="#bae6fd" fontFamily="sans-serif" letterSpacing="1.6">
          MUSIC BANK
        </text>
      </svg>
    );
  }

  if (showId === 'musiccore') {
    return (
      <svg viewBox="0 0 180 56" style={{ height: h }} className="w-auto shrink-0 select-none">
        <defs>
          <linearGradient id="mcBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="55%" stopColor="#a855f7" />
            <stop offset="100%" stopColor="#0ea5e9" />
          </linearGradient>
        </defs>
        <rect x="2" y="4" width="176" height="48" rx="10" fill="url(#mcBg)" stroke="#fbcfe8" strokeWidth="2" />
        {/* Circular Core Emblem */}
        <circle cx="28" cy="28" r="16" fill="#ffffff" />
        <circle cx="28" cy="28" r="11" fill="none" stroke="#ec4899" strokeWidth="3.5" strokeDasharray="24 8" />
        <circle cx="28" cy="28" r="4" fill="#0ea5e9" />
        <text x="50" y="18" fontSize="8.5" fontWeight="900" fill="#fef08a" fontFamily="sans-serif" letterSpacing="1">
          MBC · SHOW!
        </text>
        <text x="50" y="36" fontSize="18" fontWeight="900" fill="#ffffff" fontFamily="sans-serif" letterSpacing="-0.5">
          쇼! 음악중심
        </text>
        <text x="51" y="47" fontSize="8.5" fontWeight="800" fill="#e0f2fe" fontFamily="sans-serif" letterSpacing="1.4">
          MUSIC CORE
        </text>
      </svg>
    );
  }

  if (showId === 'inkigayo') {
    return (
      <svg viewBox="0 0 180 56" style={{ height: h }} className="w-auto shrink-0 select-none">
        <defs>
          <linearGradient id="inkiBg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="100%" stopColor="#fdf2f8" />
          </linearGradient>
          <linearGradient id="inkiText" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#ec4899" />
            <stop offset="100%" stopColor="#9333ea" />
          </linearGradient>
        </defs>
        <rect x="2" y="4" width="176" height="48" rx="12" fill="url(#inkiBg)" stroke="#f472b6" strokeWidth="2.5" />
        {/* Colorful Inkigayo Top Dots */}
        <circle cx="16" cy="14" r="3" fill="#f43f5e" />
        <circle cx="25" cy="14" r="3" fill="#fbbf24" />
        <circle cx="34" cy="14" r="3" fill="#06b6d4" />
        {/* SBS tag */}
        <text x="44" y="17" fontSize="8.5" fontWeight="900" fill="#0284c7" fontFamily="sans-serif">
          SBS
        </text>
        {/* Bold Stylised 인기가요 + Signature Cyan '1' */}
        <text x="15" y="42" fontSize="22" fontWeight="900" fill="url(#inkiText)" fontFamily="sans-serif" letterSpacing="-1">
          인기가요
        </text>
        <path d="M138 14 L152 10 L152 46 L142 46 L142 21 L136 23 Z" fill="#22d3ee" stroke="#0891b2" strokeWidth="1.5" />
        <rect x="156" y="16" width="8" height="4" rx="1" fill="#ec4899" />
        <rect x="156" y="23" width="11" height="4" rx="1" fill="#a855f7" />
        <rect x="156" y="30" width="9" height="4" rx="1" fill="#38bdf8" />
        <rect x="156" y="37" width="12" height="4" rx="1" fill="#f43f5e" />
      </svg>
    );
  }

  // mcountdown (Mnet)
  return (
    <svg viewBox="0 0 180 56" style={{ height: h }} className="w-auto shrink-0 select-none">
      <defs>
        <linearGradient id="mcdBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#090d16" />
          <stop offset="100%" stopColor="#132522" />
        </linearGradient>
        <linearGradient id="mcdM" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#a3e635" />
          <stop offset="50%" stopColor="#2dd4bf" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
      </defs>
      <rect x="2" y="4" width="176" height="48" rx="10" fill="url(#mcdBg)" stroke="#84cc16" strokeWidth="2" />
      {/* Faceted Neon M Prism */}
      <polygon points="12,42 12,14 21,14 28,28 35,14 44,14 44,42 36,42 36,25 28,39 20,25 20,42" fill="url(#mcdM)" />
      <text x="53" y="20" fontSize="8.5" fontWeight="900" fill="#a3e635" fontFamily="sans-serif" letterSpacing="1.2">
        Mnet LIVE
      </text>
      <text x="53" y="36" fontSize="17" fontWeight="900" fill="#ffffff" fontFamily="sans-serif" letterSpacing="-0.5">
        엠카운트다운
      </text>
      <text x="54" y="47" fontSize="8.5" fontWeight="800" fill="#5eead4" fontFamily="sans-serif" letterSpacing="1.4">
        M COUNTDOWN
      </text>
    </svg>
  );
}

// ============================================================================
// PIXEL-ART CONCERT STAGE BACKDROP (Concept-specific 16-bit LED Wall + Truss!)
// ============================================================================
const CONCEPT_STAGE_THEMES = {
  highteen: {
    skyTop: '#0284c7',
    skyMid: '#38bdf8',
    skyBot: '#bae6fd',
    floorMain: '#1e3a8a',
    floorGrid: '#60a5fa',
    edgeGlow: '#38bdf8',
    spotLeft: 'rgba(125,211,252,0.28)',
    spotRight: 'rgba(244,114,182,0.24)',
    lightstickA: '#38bdf8',
    lightstickB: '#f472b6',
    endingLine: '청량 100% 사랑해요!! 💙'
  },
  girlcrush: {
    skyTop: '#09090b',
    skyMid: '#271024',
    skyBot: '#4c0519',
    floorMain: '#111827',
    floorGrid: '#f43f5e',
    edgeGlow: '#f43f5e',
    spotLeft: 'rgba(244,63,94,0.32)',
    spotRight: 'rgba(34,211,238,0.26)',
    lightstickA: '#f43f5e',
    lightstickB: '#22d3ee',
    endingLine: '무대 찢었다!! 1위 가자🔥'
  },
  vocaldiva: {
    skyTop: '#0f0a24',
    skyMid: '#3b0764',
    skyBot: '#581c87',
    floorMain: '#1e1033',
    floorGrid: '#fbbf24',
    edgeGlow: '#fbbf24',
    spotLeft: 'rgba(251,191,36,0.28)',
    spotRight: 'rgba(192,132,252,0.25)',
    lightstickA: '#fde047',
    lightstickB: '#e9d5ff',
    endingLine: '감동의 라이브였어요 ✨'
  },
  kitschpop: {
    skyTop: '#831843',
    skyMid: '#db2777',
    skyBot: '#f472b6',
    floorMain: '#3b0764',
    floorGrid: '#facc15',
    edgeGlow: '#22d3ee',
    spotLeft: 'rgba(250,204,21,0.28)',
    spotRight: 'rgba(34,211,238,0.28)',
    lightstickA: '#facc15',
    lightstickB: '#22d3ee',
    endingLine: '윙크 뿅!! 투표해줘요 🩷'
  }
};

function PixelLedBackdrop({ conceptId, beat }) {
  const th = CONCEPT_STAGE_THEMES[conceptId] || CONCEPT_STAGE_THEMES.highteen;
  const pulse = beat % 2 === 0;

  return (
    <svg
      viewBox="0 0 320 110"
      shapeRendering="crispEdges"
      preserveAspectRatio="none"
      className="pixelated h-full w-full"
      aria-hidden="true"
    >
      {/* Sky / LED Panel Gradient Bands (pixel stepped!) */}
      <rect x="0" y="0" width="320" height="38" fill={th.skyTop} />
      <rect x="0" y="38" width="320" height="38" fill={th.skyMid} />
      <rect x="0" y="76" width="320" height="34" fill={th.skyBot} />

      {/* Overhead Steel Pixel Lighting Truss */}
      <rect x="0" y="0" width="320" height="8" fill="#0f172a" />
      <rect x="0" y="8" width="320" height="2" fill="#334155" />
      {[20, 75, 130, 185, 240, 295].map((lx, idx) => (
        <g key={lx}>
          <rect x={lx - 4} y="8" width="8" height="5" fill="#1e293b" />
          <rect
            x={lx - 3}
            y="12"
            width="6"
            height="3"
            fill={(idx + beat) % 2 === 0 ? th.edgeGlow : '#fef08a'}
          />
        </g>
      ))}

      {/* Concept-specific Pixel Art LED Screen Motifs */}
      {conceptId === 'highteen' && (
        <g>
          {/* Retro Pixel Sun + Fluffy Pixel Clouds + Sparkling Ocean */}
          <rect x="255" y="18" width="18" height="18" fill="#fef08a" />
          <rect x="258" y="21" width="12" height="12" fill="#ffffff" />
          {/* Clouds */}
          <rect x={pulse ? 32 : 36} y="24" width="36" height="10" fill="#ffffff" />
          <rect x={pulse ? 40 : 44} y="18" width="20" height="8" fill="#ffffff" />
          <rect x={pulse ? 185 : 181} y="30" width="42" height="10" fill="#e0f2fe" />
          <rect x={pulse ? 195 : 191} y="24" width="22" height="8" fill="#ffffff" />
          {/* Ocean wave pixels */}
          <rect x="0" y="88" width="320" height="22" fill="#0284c7" />
          {[14, 58, 108, 162, 218, 270].map((wx, i) => (
            <rect
              key={wx}
              x={wx + (pulse ? 4 : 0)}
              y={94 + (i % 2) * 5}
              width="24"
              height="3"
              fill="#7dd3fc"
            />
          ))}
        </g>
      )}

      {conceptId === 'girlcrush' && (
        <g>
          {/* Neon Laser Grid + Cyber Diamond + Electric Bolts */}
          {[20, 50, 80, 110, 140, 170, 200, 230, 260, 290].map((gx) => (
            <rect key={gx} x={gx} y="16" width="1" height="94" fill="#f43f5e" opacity="0.28" />
          ))}
          {[32, 52, 72, 92].map((gy) => (
            <rect key={gy} x="0" y={gy} width="320" height="1" fill="#22d3ee" opacity="0.28" />
          ))}
          {/* Center Neon Diamond LED */}
          <polygon
            points="160,20 198,58 160,96 122,58"
            fill="none"
            stroke={pulse ? '#f43f5e' : '#22d3ee'}
            strokeWidth="4"
          />
          <polygon
            points="160,32 186,58 160,84 134,58"
            fill="none"
            stroke={pulse ? '#22d3ee' : '#fde047'}
            strokeWidth="2"
          />
        </g>
      )}

      {conceptId === 'vocaldiva' && (
        <g>
          {/* Golden Pixel Crescent Moon + Twinkling Stars + Floating Musical Notes */}
          <rect x="248" y="20" width="18" height="18" fill="#fde047" />
          <rect x="254" y="20" width="12" height="12" fill={th.skyTop} />
          {[28, 70, 115, 165, 205, 292].map((sx, i) => (
            <rect
              key={sx}
              x={sx}
              y={22 + (i % 3) * 14}
              width={pulse && i % 2 === 0 ? 4 : 2}
              height={pulse && i % 2 === 0 ? 4 : 2}
              fill="#fef08a"
            />
          ))}
          {/* Cathedral Golden Pillars */}
          <rect x="18" y="16" width="12" height="94" fill="#78350f" />
          <rect x="21" y="16" width="4" height="94" fill="#fbbf24" opacity="0.55" />
          <rect x="290" y="16" width="12" height="94" fill="#78350f" />
          <rect x="293" y="16" width="4" height="94" fill="#fbbf24" opacity="0.55" />
        </g>
      )}

      {conceptId === 'kitschpop' && (
        <g>
          {/* Pastel Pixel Checkerboard + Disco Ball + Pixel Hearts */}
          {Array.from({ length: 16 }).map((_, ix) => (
            <rect
              key={ix}
              x={ix * 20}
              y={86}
              width="20"
              height="12"
              fill={(ix + beat) % 2 === 0 ? '#fde047' : '#22d3ee'}
              opacity="0.45"
            />
          ))}
          {/* Pixel Disco Ball */}
          <rect x="158" y="10" width="4" height="14" fill="#e2e8f0" />
          <rect x="148" y="24" width="24" height="24" fill="#f8fafc" />
          <rect x="152" y="28" width="6" height="6" fill={pulse ? '#22d3ee' : '#f472b6'} />
          <rect x="162" y="28" width="6" height="6" fill={pulse ? '#fde047' : '#a855f7'} />
          <rect x="152" y="38" width="6" height="6" fill={pulse ? '#f472b6' : '#fde047'} />
          <rect x="162" y="38" width="6" height="6" fill={pulse ? '#a855f7' : '#22d3ee'} />
        </g>
      )}

      {/* Pixel LED Equalizer Bars Along Back Stage Rim */}
      {Array.from({ length: 24 }).map((_, idx) => {
        const barH = 10 + (((idx * 17 + beat * 11) % 24));
        return (
          <rect
            key={idx}
            x={8 + idx * 13}
            y={108 - barH}
            width="8"
            height={barH}
            fill={idx % 2 === 0 ? th.edgeGlow : '#fde047'}
            opacity="0.58"
          />
        );
      })}
    </svg>
  );
}

/**
 * Compute smooth 5-phase K-POP choreography formation positions (% left, vertical depth px)
 * 0: Opening V-formation | 1: Diagonal Wave | 2: Highlight Cross-over
 * 3: Dance Break Center Solo Spotlight! | 4: Ending Fairy Close-up!
 */
function getMemberFormation(idx, total, formationPhase, mvpIndex, danceAceIndex) {
  const n = Math.max(1, total);
  const spread = n <= 4 ? 17 : n <= 6 ? 14 : 10.5;
  const centerIdx = (n - 1) / 2;

  if (formationPhase === 4) {
    // ENDING FAIRY! MVP steps right to center-front, teammates form cheering arc behind
    if (idx === mvpIndex) {
      return { leftPct: 50, offsetY: 18, zIndex: 32, isEndingFocus: true, isSoloFocus: false };
    }
    const others = [];
    for (let i = 0; i < n; i += 1) if (i !== mvpIndex) others.push(i);
    const pos = others.indexOf(idx);
    const oCenter = (others.length - 1) / 2;
    const xOffset = (pos - oCenter) * (spread + 2.5);
    return {
      leftPct: Math.max(11, Math.min(89, 50 + xOffset)),
      offsetY: -15,
      zIndex: 12,
      isEndingFocus: false,
      isSoloFocus: false
    };
  }

  if (formationPhase === 3) {
    // DANCE BREAK! Main dancer / ace steps into center spotlight while teammates flank left & right!
    if (idx === danceAceIndex) {
      return { leftPct: 50, offsetY: 14, zIndex: 30, isEndingFocus: false, isSoloFocus: true };
    }
    const others = [];
    for (let i = 0; i < n; i += 1) if (i !== danceAceIndex) others.push(i);
    const pos = others.indexOf(idx);
    const half = Math.ceil(others.length / 2);
    const isLeftWing = pos < half;
    const wingPos = isLeftWing ? pos : pos - half;
    const leftPct = isLeftWing
      ? Math.max(11, 30 - wingPos * 10)
      : Math.min(89, 70 + wingPos * 10);
    return {
      leftPct,
      offsetY: -10 + wingPos * 4,
      zIndex: 14 + wingPos,
      isEndingFocus: false,
      isSoloFocus: false
    };
  }

  if (formationPhase === 2) {
    // HIGHLIGHT CROSS-OVER FORMATION (members dynamically swap sides!)
    const swapped = (idx + 1) % n;
    const dist = Math.abs(swapped - centerIdx);
    const xOffset = (swapped - centerIdx) * (spread + 1.8);
    return {
      leftPct: Math.max(10, Math.min(90, 50 + xOffset)),
      offsetY: Math.round(dist * 8 - 6),
      zIndex: 22 - Math.round(dist),
      isEndingFocus: false,
      isSoloFocus: false
    };
  }

  if (formationPhase === 1) {
    // DIAGONAL K-POP WAVE FORMATION (dramatic diagonal slant!)
    const xOffset = (idx - centerIdx) * (spread + 1.2);
    const diagOffsetY = Math.round((idx - centerIdx) * 6.5);
    return {
      leftPct: Math.max(10, Math.min(90, 50 + xOffset)),
      offsetY: diagOffsetY,
      zIndex: 18 + idx,
      isEndingFocus: false,
      isSoloFocus: false
    };
  }

  // Phase 0: Classic K-POP V-Formation (center forward!)
  const dist = Math.abs(idx - centerIdx);
  const xOffset = (idx - centerIdx) * spread;
  return {
    leftPct: Math.max(10, Math.min(90, 50 + xOffset)),
    offsetY: Math.round((centerIdx - dist) * 8),
    zIndex: 25 - Math.round(dist),
    isEndingFocus: false,
    isSoloFocus: false
  };
}

const STAGE_DURATION_MS = 11200; // Savor-worthy 11.2s per team at 1x (5.6s at 2x)!
const PHASE_THRESHOLDS_MS = [0, 2200, 4600, 7200, 9400];
const PHASE_LABELS = [
  '🎵 오프닝 칼군무',
  '💃 웨이브 대형',
  '🔥 킬링파트 크로스',
  '⚡ 댄스 브레이크!',
  '💖 엔딩요정!'
];

/**
 * 4 Official Korean Music Shows (뮤직뱅크 / 쇼! 음악중심 / 인기가요 / 엠카운트다운)
 * - Real broadcast show SVG logos & Real K-POP Official Inst (Girl Group + Boy Group)
 * - Full 16-bit Pixel-Art Concert Stage with 5-phase choreography, 8-beat dance moves
 * - Realistic idol stage lines + Random Stage Bonus Jackpot ("띠링! + 화면 반짝임 + 보너스 점수")
 * - 1x / 2x Speed Toggle + Next Team Skip + Instant Scoreboard Skip
 */
export default function MusicShowStage({
  teams = [],
  liveMaster,
  brandingMap = {},
  teamTracksMap = {},
  teamSongsMap = {},
  teamPartsMap = {},
  partFitMap = {},
  teamEncoreMap = {},
  promoBuffsMap = {},
  missionBonusMap = {},
  albumEra = 1,
  votes = {},
  showResultsMap = {},
  onSaveShowResult
}) {
  const [activeShowId, setActiveShowId] = useState('inkigayo');
  const [stagePhase, setStagePhase] = useState('idle'); // 'idle' | 'performing' | 'counting' | 'result' | 'encore'
  const [encoreStep, setEncoreStep] = useState(0);
  const [performingIdx, setPerformingIdx] = useState(0);
  const [formationPhase, setFormationPhase] = useState(0); // 0..4
  const [beatTick, setBeatTick] = useState(0);
  const [pendingResult, setPendingResult] = useState(null);
  const [playbackSpeed, setPlaybackSpeed] = useState(1); // 1 or 2
  const [audioMode, setAudioMode] = useState('inst'); // 'inst' (YouTube real K-POP Inst) | 'synth' (16-bit Web Audio)
  const [activeDialogue, setActiveDialogue] = useState(null); // { speakerId, text, highlight }
  const [activeBonusPopup, setActiveBonusPopup] = useState(null); // { id, tier, badge, points, speakerName, quote }
  const [flashKey, setFlashKey] = useState(0);
  const [flashTier, setFlashTier] = useState('normal');
  const [liveBonusSum, setLiveBonusSum] = useState(0);
  const [stageProgressPct, setStageProgressPct] = useState(0);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );

  const timersRef = useRef([]);
  const stagePlayerRef = useRef(null);
  const speedRef = useRef(1);
  const elapsedRef = useRef(0);
  const phaseRef = useRef(-1);
  const triggeredBonusRef = useRef(new Set());
  const pendingResultRef = useRef(null);
  const performingIdxRef = useRef(0);
  const activeShowIdRef = useRef('inkigayo');

  speedRef.current = playbackSpeed;
  pendingResultRef.current = pendingResult;
  performingIdxRef.current = performingIdx;
  activeShowIdRef.current = activeShowId;

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const clearTimers = () => {
    timersRef.current.forEach((t) => clearTimeout(t));
    timersRef.current = [];
  };

  useEffect(() => {
    return () => {
      clearTimers();
      sound.stopStageBgm();
    };
  }, []);

  const performingEntry =
    stagePhase === 'performing' && pendingResult?.entries?.[performingIdx]
      ? pendingResult.entries[performingIdx]
      : null;

  const performingTrack = performingEntry?.track || null;
  const performingSong = performingEntry?.song || null;

  // Reset per-team synth fallback automatically whenever the performing team or show changes!
  const [teamSynthFallback, setTeamSynthFallback] = useState(false);

  useEffect(() => {
    setTeamSynthFallback(false);
  }, [stagePhase, performingIdx, activeShowId]);

  const effectiveUseSynth = audioMode === 'synth' || teamSynthFallback || !performingSong?.youtubeId;

  // Manage audio: real YouTube K-POP Inst by default, or instant Web Audio 16-bit synth fallback!
  useEffect(() => {
    if (stagePhase !== 'performing' || !performingEntry) {
      sound.stopStageBgm();
      return;
    }
    if (effectiveUseSynth) {
      sound.startStageBgm(performingEntry.conceptId, performingTrack);
    } else {
      sound.stopStageBgm();
    }
  }, [stagePhase, performingIdx, effectiveUseSynth, performingEntry, performingTrack]);

  const handleYoutubeFallback = useCallback(() => {
    if (stagePhase === 'performing' && performingEntry) {
      // Only fall back to synth for THIS team's stage (never permanently break subsequent teams' chosen Inst!)
      setTeamSynthFallback(true);
      sound.startStageBgm(performingEntry.conceptId, performingTrack);
    }
  }, [stagePhase, performingEntry, performingTrack]);

  // Synchronized 8-step dance beat clock matching BPM & 1x/2x playback speed!
  useEffect(() => {
    if (stagePhase !== 'performing') return undefined;
    const bpm = performingSong?.bpm || performingTrack?.bpm || 126;
    const baseBeatMs = Math.max(165, Math.min(300, Math.round((60000 / bpm) * 0.52)));
    const tickMs = Math.max(95, Math.round(baseBeatMs / playbackSpeed));
    const t = setInterval(() => {
      setBeatTick((b) => (b + 1) % 32);
    }, tickMs);
    return () => clearInterval(t);
  }, [stagePhase, performingSong, performingTrack, playbackSpeed]);

  const finishPerformingToCounting = useCallback(
    (resultObj, showId) => {
      clearTimers();
      sound.stopStageBgm();
      setActiveBonusPopup(null);
      setActiveDialogue(null);
      setStagePhase('counting');
      const finalResult = {
        ...resultObj,
        entries: resultObj.rankedEntries || resultObj.entries
      };
      sound.playDrumroll(playbackSpeed === 2 ? 0.75 : 1.35);
      const revealTimer = setTimeout(() => {
        sound.playAwardFanfare();
        setPendingResult(finalResult);
        setStagePhase('result');
        onSaveShowResult?.(showId, finalResult);
      }, playbackSpeed === 2 ? 800 : 1450);
      timersRef.current.push(revealTimer);
    },
    [onSaveShowResult, playbackSpeed]
  );

  // Smooth 100ms elapsed-time stage sequencer (supports live 1x <-> 2x speed switching & next-team skip!)
  useEffect(() => {
    if (stagePhase !== 'performing' || !performingEntry) return undefined;

    elapsedRef.current = 0;
    phaseRef.current = -1;
    triggeredBonusRef.current = new Set();
    setFormationPhase(0);
    setStageProgressPct(0);
    setLiveBonusSum(0);
    setActiveBonusPopup(null);

    const members = (performingEntry.team.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean);
    const bonusEvents = performingEntry.bonusEvents || [];
    const hiddenChems = detectHiddenChemistries(performingEntry.team.roster || []);
    const assignedParts = teamPartsMap?.[performingEntry.team.id] || {};

    const triggerPhase = (p) => {
      phaseRef.current = p;
      setFormationPhase(p);

      // 3-3: Famous Iconic Duo/Trio Hidden Chemistry Special Stage Dialogue on Phase 1!
      if (p === 1 && hiddenChems.length > 0) {
        const chem = hiddenChems[performingIdx % hiddenChems.length];
        const chemSpeakerId = chem.members.find((id) =>
          members.some((m) => m.id === id)
        );
        const line =
          chem.stageLines[Math.floor(Math.random() * chem.stageLines.length)];
        setActiveDialogue({
          speakerId: chemSpeakerId || members[0]?.id,
          text: `${chem.title} ${line}`,
          highlight: true
        });
        sound.playHandoffChime();
        return;
      }

      // Check if a Random Stage Bonus triggers at this phase!
      const matchedBonus = bonusEvents.find(
        (ev) => ev.atPhase === p && !triggeredBonusRef.current.has(ev.id)
      );

      if (matchedBonus) {
        triggeredBonusRef.current.add(matchedBonus.id);
        sound.playBonusChime(matchedBonus.tier);
        setFlashTier(matchedBonus.tier);
        setFlashKey((k) => k + 1);
        setLiveBonusSum((prev) => prev + matchedBonus.points);
        setActiveBonusPopup(matchedBonus);
        setActiveDialogue({
          speakerId: matchedBonus.speakerId,
          text: matchedBonus.quote,
          highlight: true
        });
        return;
      }

      // Otherwise pop a realistic, varied K-POP idol stage line (respecting 1-1 assigned part stars!)
      if (members.length) {
        let speaker = members[(p * 2 + performingIdx) % members.length];
        if (p === 2 && assignedParts.killing && IDOL_MAP[assignedParts.killing]) {
          speaker = IDOL_MAP[assignedParts.killing];
        } else if (p === 3 && assignedParts.dancebreak && IDOL_MAP[assignedParts.dancebreak]) {
          speaker = IDOL_MAP[assignedParts.dancebreak];
        } else if (p === 4 && assignedParts.ending && IDOL_MAP[assignedParts.ending]) {
          speaker = IDOL_MAP[assignedParts.ending];
        } else if (p === 4 && performingEntry.mvp) {
          speaker = performingEntry.mvp;
        }
        const phaseKey =
          p === 0 ? 'opening' : p === 3 ? 'danceBreak' : p === 4 ? 'ending' : 'mid';
        setActiveDialogue({
          speakerId: speaker.id,
          text: pickStageLine(phaseKey, performingEntry.conceptId, p + performingIdx),
          highlight: false
        });
      }
    };

    // Kick off Phase 0 immediately
    triggerPhase(0);

    const interval = setInterval(() => {
      elapsedRef.current += 100 * speedRef.current;
      const ms = elapsedRef.current;
      setStageProgressPct(Math.min(100, Math.round((ms / STAGE_DURATION_MS) * 100)));

      // Determine current phase 0..4
      let nextPhase = 0;
      for (let i = PHASE_THRESHOLDS_MS.length - 1; i >= 0; i -= 1) {
        if (ms >= PHASE_THRESHOLDS_MS[i]) {
          nextPhase = i;
          break;
        }
      }
      if (nextPhase !== phaseRef.current) {
        triggerPhase(nextPhase);
      }

      if (ms >= STAGE_DURATION_MS) {
        clearInterval(interval);
        const res = pendingResultRef.current;
        const curIdx = performingIdxRef.current;
        if (res && curIdx + 1 < res.entries.length) {
          setPerformingIdx(curIdx + 1);
        } else if (res) {
          finishPerformingToCounting(res, activeShowIdRef.current);
        }
      }
    }, 100);

    return () => clearInterval(interval);
  }, [stagePhase, performingIdx, performingEntry, finishPerformingToCounting]);

  const currentShow = useMemo(
    () => MUSIC_SHOWS.find((s) => s.id === activeShowId) || MUSIC_SHOWS[2],
    [activeShowId]
  );

  const displayedResult =
    stagePhase === 'result' && pendingResult
      ? pendingResult
      : showResultsMap[activeShowId] || null;

  const crownCounts = useMemo(() => {
    const map = {};
    Object.values(showResultsMap || {}).forEach((sr) => {
      if (sr?.winner?.team?.id) {
        map[sr.winner.team.id] = (map[sr.winner.team.id] || 0) + 1;
      }
    });
    return map;
  }, [showResultsMap]);

  const startMusicShow = (showId) => {
    clearTimers();
    sound.stopStageBgm();

    setActiveShowId(showId);

    // Ensure every team has a unique real K-POP Inst song & roll exciting live stage bonuses!
    const usedSongIds = new Set(Object.values(teamSongsMap || {}).map((s) => s?.id).filter(Boolean));
    const resolvedSongsMap = {};
    const stageBonusMap = {};

    teams.forEach((t) => {
      const br = brandingMap[t.id] || { groupName: t.name, conceptId: 'highteen' };
      const cId = br.conceptId || 'highteen';
      const chosenSong = teamSongsMap?.[t.id] || pickUniqueDebutSong(cId, usedSongIds);
      resolvedSongsMap[t.id] = chosenSong;

      const members = (t.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean);
      const syn = computeTeamSynergies(t.roster || []);
      stageBonusMap[t.id] = rollStageBonusEvents({
        members,
        synergyBonus: syn.totalBonus,
        songConceptMatched: chosenSong?.conceptId === cId,
        partBonusBoost: partFitMap?.[t.id]?.bonusChanceBoost || 0,
        conceptId: cId
      });
    });

    const rawResult = simulateSingleMusicShow(
      showId,
      teams,
      brandingMap,
      votes,
      resolvedSongsMap,
      stageBonusMap,
      { promoBuffsMap, partFitMap, missionBonusMap }
    );

    // Assign synth fallback tracks too
    const usedTrackIds = new Set();
    const enrichedEntries = rawResult.entries.map((entry) => {
      const presetTrack = teamTracksMap?.[entry.team.id];
      if (presetTrack && !usedTrackIds.has(presetTrack.id)) {
        usedTrackIds.add(presetTrack.id);
        return { ...entry, track: presetTrack };
      }
      const teamKey = `${entry.team.id}_${entry.displayName}_${(entry.team.roster || []).join(',')}`;
      const track = selectGroupTrack(entry.conceptId, teamKey, usedTrackIds);
      return { ...entry, track };
    });

    // Perform in randomized or reverse-rank suspense order so the 1st-place winner isn't spoiled by stage order!
    const performOrderEntries = [...enrichedEntries].reverse();
    const result = {
      ...rawResult,
      entries: enrichedEntries,
      performEntries: performOrderEntries,
      winner: enrichedEntries[0] || null
    };
    // Synchronous 1-tap iPhone Safari Inst unlock right inside the Music Show button click!
    const firstStageSong = performOrderEntries[0]?.song;
    if (audioMode === 'inst' && firstStageSong?.youtubeId) {
      stagePlayerRef.current?.playNow(
        firstStageSong.youtubeId,
        firstStageSong.startSec || 42,
        playbackSpeed
      );
    }

    setPendingResult({
      ...result,
      entries: performOrderEntries,
      rankedEntries: enrichedEntries
    });
    setPerformingIdx(0);
    setFormationPhase(0);
    setBeatTick(0);
    setStagePhase('performing');
  };

  const handleNextTeamStage = () => {
    if (!pendingResult) return;
    if (performingIdx + 1 < pendingResult.entries.length) {
      setPerformingIdx((i) => i + 1);
    } else {
      const finalResult = {
        ...pendingResult,
        entries: pendingResult.rankedEntries || pendingResult.entries
      };
      finishPerformingToCounting(finalResult, activeShowId);
    }
  };

  const handleSkipToResult = () => {
    clearTimers();
    sound.stopStageBgm();
    if (pendingResult) {
      const finalResult = {
        ...pendingResult,
        entries: pendingResult.rankedEntries || pendingResult.entries
      };
      sound.playAwardFanfare();
      setActiveBonusPopup(null);
      setActiveDialogue(null);
      setPendingResult(finalResult);
      setStagePhase('result');
      onSaveShowResult?.(activeShowId, finalResult);
    }
  };

  const conceptTheme =
    CONCEPT_STAGE_THEMES[performingEntry?.conceptId] || CONCEPT_STAGE_THEMES.highteen;

  const stageMembers = useMemo(() => {
    if (!performingEntry) return [];
    return (performingEntry.team.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean);
  }, [performingEntry]);

  // 1-1: Respect user-assigned Ending Fairy & Dance Break members directly on stage!
  const mvpIndex = useMemo(() => {
    if (!stageMembers.length) return 0;
    const assignedEndingId = teamPartsMap?.[performingEntry?.team?.id]?.ending;
    if (assignedEndingId) {
      const aIdx = stageMembers.findIndex((m) => m.id === assignedEndingId);
      if (aIdx >= 0) return aIdx;
    }
    if (!performingEntry?.mvp) return Math.floor(stageMembers.length / 2);
    const idx = stageMembers.findIndex((m) => m.id === performingEntry.mvp.id);
    return idx >= 0 ? idx : Math.floor(stageMembers.length / 2);
  }, [performingEntry, stageMembers, teamPartsMap]);

  const danceAceIndex = useMemo(() => {
    if (!stageMembers.length) return 0;
    const assignedDbId = teamPartsMap?.[performingEntry?.team?.id]?.dancebreak;
    if (assignedDbId) {
      const aIdx = stageMembers.findIndex((m) => m.id === assignedDbId);
      if (aIdx >= 0) return aIdx;
    }
    let bestIdx = 0;
    let bestScore = -1;
    stageMembers.forEach((m, i) => {
      const sc = (m.stats?.dance || 0) * 0.6 + (m.stats?.perf || 0) * 0.4;
      if (sc > bestScore) {
        bestScore = sc;
        bestIdx = i;
      }
    });
    return bestIdx;
  }, [stageMembers, teamPartsMap, performingEntry?.team?.id]);

  // 3-2: 1st Place Encore Celebration Timer (cycles encore speech lines!)
  useEffect(() => {
    if (stagePhase !== 'encore') return undefined;
    setEncoreStep(0);
    const t = setInterval(() => {
      setEncoreStep((s) => (s + 1) % 3);
    }, 2200);
    return () => clearInterval(t);
  }, [stagePhase]);

  const startEncoreStage = () => {
    if (!displayedResult?.winner) return;
    sound.playAwardFanfare();
    setStagePhase('encore');
  };

  return (
    <div className="space-y-3.5 sm:space-y-6">
      {/* 4 OFFICIAL KOREAN MUSIC SHOW BUTTONS — Compact 2x2 grid on mobile! */}
      <div className="rounded-2xl border border-slate-700/80 bg-[#121727]/95 p-3 shadow-2xl sm:rounded-3xl sm:p-5">
        <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2 sm:mb-4 sm:gap-3">
          <div>
            <h2 className="text-base font-black text-white sm:text-xl">
              📺 대한민국 4대 음악방송 라이브 배틀 ({albumEra}집)
            </h2>
            <p className="mt-0.5 text-[11px] font-medium text-slate-400 sm:text-xs">
              방송을 선택해 무대를 펼치세요 · 스탯·시너지·그룹명·컨셉·투표가 모든 점수에 반영됩니다
            </p>
          </div>
          {stagePhase === 'performing' && (
            <span className="flex items-center gap-1 whitespace-nowrap rounded-full border border-pink-400/50 bg-pink-500/20 px-2.5 py-0.5 text-[10px] font-black text-pink-200 animate-pulse sm:px-3 sm:py-1 sm:text-xs">
              <Volume2 className="h-3 w-3 sm:h-3.5 sm:w-3.5" />
              <span>LIVE ON AIR</span>
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
          {MUSIC_SHOWS.map((show) => {
            const doneResult = showResultsMap[show.id];
            const isSelected = activeShowId === show.id;
            return (
              <button
                key={show.id}
                type="button"
                onClick={() => startMusicShow(show.id)}
                className={`group relative flex flex-col items-start justify-between gap-1.5 rounded-2xl border-2 p-2.5 text-left transition sm:gap-2.5 sm:p-3.5 ${
                  isSelected
                    ? `${show.borderGlow} bg-slate-900 shadow-[0_0_24px_rgba(244,114,182,0.22)]`
                    : 'border-slate-700/80 bg-[#171f34] hover:border-slate-500 hover:bg-[#1c2640]'
                }`}
              >
                <div className="flex w-full items-center justify-between gap-1.5">
                  <MusicShowLogo showId={show.id} size={isMobile ? 'xs' : 'sm'} />
                  <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white/10 text-white group-hover:bg-pink-500 sm:h-7 sm:w-7">
                    <Play className="h-3 w-3 fill-current sm:h-3.5 sm:w-3.5" />
                  </span>
                </div>

                <div className="hidden w-full items-center justify-between gap-2 text-[11px] font-bold sm:flex">
                  <span className="text-slate-400">
                    음원 {show.weights.digital}% · SNS {show.weights.sns}% · 방송{' '}
                    {show.weights.broadcast}%
                  </span>
                </div>

                {doneResult?.winner ? (
                  <div className="w-full truncate rounded-lg bg-amber-500/15 px-2 py-1 text-[10px] font-black text-amber-200 sm:px-2.5 sm:text-[11px]">
                    🏆 {doneResult.winner.displayName} ({doneResult.winner.total.toLocaleString()})
                  </div>
                ) : (
                  <div className="w-full truncate rounded-lg bg-slate-950/60 px-2 py-1 text-[10px] font-bold text-slate-400 sm:px-2.5 sm:text-[11px]">
                    무대 시작 →
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Real K-POP Official Inst YouTube Audio Engine (Pre-warmed for iPhone 1-Tap Playback!) */}
      <YoutubeInstPlayer
        ref={stagePlayerRef}
        preloadId={
          performingSong?.youtubeId ||
          Object.values(teamSongsMap || {}).find((s) => s?.youtubeId)?.youtubeId ||
          ''
        }
        youtubeId={performingSong?.youtubeId || ''}
        startSec={performingSong?.startSec || 42}
        playing={stagePhase === 'performing' && !effectiveUseSynth && Boolean(performingSong?.youtubeId)}
        playbackRate={playbackSpeed}
        muted={sound.muted}
        onFallbackNeeded={handleYoutubeFallback}
      />

      {/* ===================================================================
          REAL 16-BIT PIXEL-ART CONCERT STAGE (5-Phase Choreo + Bonus Pop!)
         =================================================================== */}
      {stagePhase === 'performing' && performingEntry && (
        <div className="relative overflow-hidden rounded-2xl border-2 border-white/25 bg-[#090c18] shadow-[0_24px_70px_rgba(0,0,0,0.9)] sm:rounded-3xl">
          {/* Broadcast Top HUD Bar with 1x/2x Speed, Inst Toggle, Next Team & Skip! */}
          <div className="relative z-30 flex flex-wrap items-center justify-between gap-1.5 border-b border-white/10 bg-black/80 px-2.5 py-2 sm:gap-2 sm:px-4 sm:py-2.5">
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <span className="flex items-center gap-1 whitespace-nowrap rounded-md bg-rose-600 px-2 py-0.5 text-[10px] font-black text-white shadow sm:px-2.5 sm:py-1 sm:text-xs">
                <span className="h-1.5 w-1.5 rounded-full bg-white animate-ping sm:h-2 sm:w-2" />
                ON AIR
              </span>
              <MusicShowLogo showId={currentShow.id} size={isMobile ? 'xs' : 'sm'} />
              <span className="whitespace-nowrap rounded-lg border border-white/20 bg-white/10 px-2 py-0.5 text-[10px] font-black text-amber-200 sm:px-2.5 sm:py-1 sm:text-xs">
                {performingIdx + 1}/{pendingResult.entries.length} ·{' '}
                {PHASE_LABELS[formationPhase] || PHASE_LABELS[0]}
              </span>
              {liveBonusSum > 0 && (
                <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-lg border border-amber-300/80 bg-amber-500/25 px-2 py-0.5 text-[10px] font-black text-amber-200 shadow sm:text-xs">
                  <Zap className="h-3 w-3 text-amber-300" />
                  보너스 +{liveBonusSum.toLocaleString()}점
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-1 sm:gap-1.5">
              {/* Real Inst vs 8-bit Synth Toggle */}
              <button
                type="button"
                onClick={() => setAudioMode((m) => (m === 'inst' ? 'synth' : 'inst'))}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[10px] font-black transition sm:px-2.5 sm:text-xs ${
                  audioMode === 'inst'
                    ? 'border-pink-400/70 bg-pink-500/20 text-pink-100'
                    : 'border-cyan-400/60 bg-cyan-500/15 text-cyan-200'
                }`}
                title="실제 K-POP Inst / 도트 신스 전환"
              >
                <Music2 className="h-3 w-3" />
                <span>{audioMode === 'inst' ? '실제 Inst' : '8-bit'}</span>
              </button>

              {/* 1x / 2x Speed Toggle */}
              <button
                type="button"
                onClick={() => setPlaybackSpeed((s) => (s === 1 ? 2 : 1))}
                className={`flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border px-2 py-1 text-[10px] font-black transition sm:px-2.5 sm:text-xs ${
                  playbackSpeed === 2
                    ? 'border-amber-300 bg-amber-400 text-slate-950 shadow'
                    : 'border-slate-600 bg-slate-900 text-slate-200 hover:border-amber-300'
                }`}
              >
                <span>{playbackSpeed === 2 ? '⚡ 2x 배속' : '1x 보통'}</span>
              </button>

              {/* Skip Current Team to Next Team */}
              <button
                type="button"
                onClick={handleNextTeamStage}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-slate-600 bg-slate-900/90 px-2 py-1 text-[10px] font-black text-slate-200 hover:border-cyan-300 hover:text-cyan-200 sm:px-2.5 sm:text-xs"
              >
                <SkipForward className="h-3 w-3" />
                <span>다음 팀</span>
              </button>

              {/* Skip Straight to Scoreboard */}
              <button
                type="button"
                onClick={handleSkipToResult}
                className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-white/25 bg-slate-900/90 px-2 py-1 text-[10px] font-black text-slate-200 hover:border-amber-300 hover:text-amber-200 sm:px-2.5 sm:text-xs"
              >
                <FastForward className="h-3 w-3" />
                <span>집계표</span>
              </button>

              {/* 4-2: Inline Inst / SFX Volume Mixer */}
              <VolumeMixerButton compact />
            </div>
          </div>

          {/* Slim Stage Progress Bar */}
          <div className="h-1 w-full bg-slate-900">
            <div
              className="h-full bg-gradient-to-r from-cyan-400 via-pink-400 to-amber-300 transition-all duration-100"
              style={{ width: `${stageProgressPct}%` }}
            />
          </div>

          {/* ACTUAL PIXEL-ART MUSIC SHOW STAGE VIEWPORT */}
          <div className="relative h-[285px] w-full overflow-hidden sm:h-[420px]">
            {/* 1) Pixel LED Backdrop Wall & Overhead Lighting Truss */}
            <div className="absolute inset-x-0 top-0 h-[62%]">
              <PixelLedBackdrop conceptId={performingEntry.conceptId} beat={beatTick} />
            </div>

            {/* 2) Sweeping Angled Concert Spotlight Beams */}
            <div
              className="pointer-events-none absolute -top-6 left-[18%] h-[360px] w-36 origin-top transition-transform duration-500 blur-xl"
              style={{
                background: `linear-gradient(to bottom, ${conceptTheme.spotLeft}, transparent)`,
                transform: `rotate(${beatTick % 4 < 2 ? -14 : 10}deg)`
              }}
            />
            <div
              className="pointer-events-none absolute -top-6 right-[18%] h-[360px] w-36 origin-top transition-transform duration-500 blur-xl"
              style={{
                background: `linear-gradient(to bottom, ${conceptTheme.spotRight}, transparent)`,
                transform: `rotate(${beatTick % 4 < 2 ? 14 : -10}deg)`
              }}
            />

            {/* Dance Break / Ending Fairy Center Spotlight Column */}
            {(formationPhase === 3 || formationPhase === 4) && (
              <div
                className="pointer-events-none absolute -top-4 left-1/2 z-10 h-full w-36 -translate-x-1/2 blur-lg"
                style={{
                  background:
                    formationPhase === 4
                      ? 'linear-gradient(to bottom, rgba(251,191,36,0.42), rgba(244,114,182,0.18), transparent)'
                      : 'linear-gradient(to bottom, rgba(56,189,248,0.42), rgba(168,85,247,0.18), transparent)'
                }}
              />
            )}

            {/* SCREEN SPARKLE FLASH OVERLAY ON RANDOM BONUS HIT! ("화면 좀 빤짝여주고!") */}
            {flashKey > 0 && (
              <div
                key={flashKey}
                className="anim-stage-flash pointer-events-none absolute inset-0 z-40"
                style={{
                  background:
                    flashTier === 'jackpot'
                      ? 'radial-gradient(circle at 50% 45%, rgba(254,240,138,0.85), rgba(244,114,182,0.45) 45%, rgba(56,189,248,0.28) 78%, transparent)'
                      : flashTier === 'super'
                        ? 'radial-gradient(circle at 50% 45%, rgba(253,224,71,0.72), rgba(251,146,60,0.34) 55%, transparent)'
                        : 'radial-gradient(circle at 50% 45%, rgba(254,249,195,0.62), rgba(251,191,36,0.22) 55%, transparent)'
                }}
              >
                {['14%', '28%', '72%', '84%', '46%', '60%'].map((lx, i) => (
                  <span
                    key={lx}
                    className="anim-sparkle-burst absolute text-lg sm:text-2xl"
                    style={{
                      left: lx,
                      top: `${18 + (i % 3) * 18}%`,
                      animationDelay: `${i * 70}ms`
                    }}
                  >
                    {flashTier === 'jackpot' ? '🌟' : i % 2 === 0 ? '✨' : '💎'}
                  </span>
                ))}
              </div>
            )}

            {/* SIDE FLOATING BONUS SCORE POPUP! ("옆에 글자로 뽀나스 몇점 딱 떠주고!") */}
            {activeBonusPopup && (
              <div
                key={activeBonusPopup.id}
                className="anim-bonus-pop pointer-events-none absolute right-2 top-14 z-40 max-w-[165px] rounded-2xl border-2 px-2.5 py-2 text-right shadow-[0_0_32px_rgba(250,204,21,0.75)] sm:right-5 sm:top-20 sm:max-w-[230px] sm:px-4 sm:py-3"
                style={{
                  borderColor:
                    activeBonusPopup.tier === 'jackpot'
                      ? '#fef08a'
                      : activeBonusPopup.tier === 'super'
                        ? '#fb923c'
                        : '#fde047',
                  background:
                    activeBonusPopup.tier === 'jackpot'
                      ? 'linear-gradient(135deg, rgba(236,72,153,0.94), rgba(168,85,247,0.94), rgba(245,158,11,0.94))'
                      : activeBonusPopup.tier === 'super'
                        ? 'linear-gradient(135deg, rgba(244,63,94,0.94), rgba(245,158,11,0.94))'
                        : 'linear-gradient(135deg, rgba(15,23,42,0.94), rgba(180,83,9,0.92))'
                }}
              >
                <div className="text-[10px] font-black tracking-wider text-yellow-200 sm:text-xs">
                  {activeBonusPopup.badge}
                </div>
                <div className="font-mono text-xl font-black leading-tight text-white drop-shadow sm:text-3xl">
                  +{activeBonusPopup.points}점!
                </div>
                <div className="mt-0.5 truncate text-[9.5px] font-extrabold text-amber-100 sm:text-[11px]">
                  {activeBonusPopup.speakerName} 무대 대박!!
                </div>
              </div>
            )}

            {/* 3) Group Headline Banner + Selected Debut Song Title & K-POP Inst Tag */}
            <div className="pointer-events-none absolute inset-x-0 top-3 z-20 flex flex-col items-center px-3 text-center sm:top-4">
              <div className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full border border-white/30 bg-black/75 px-2.5 py-1 text-[10px] font-black text-amber-200 shadow-lg backdrop-blur-sm sm:gap-2 sm:px-3 sm:text-[11px]">
                <AgencyLogo agency={performingEntry.team.agency} size={18} />
                <span>{performingEntry.conceptLabel}</span>
                {performingSong ? (
                  <span className="rounded-full bg-pink-500/35 px-2 py-0.5 text-[9.5px] text-pink-100 sm:text-[10px]">
                    ♪ {performingSong.title} ({performingSong.bpm} BPM)
                  </span>
                ) : performingEntry.track ? (
                  <span className="rounded-full bg-pink-500/30 px-2 py-0.5 text-[10px] text-pink-100">
                    ♪ {performingEntry.track.title} ({performingEntry.track.bpm} BPM)
                  </span>
                ) : null}
              </div>
              <div className="mt-1 font-display text-2xl tracking-wider text-white drop-shadow-[0_3px_10px_rgba(0,0,0,0.95)] sm:text-3xl">
                {performingEntry.displayName}
              </div>
            </div>

            {/* 4) 3D Perspective Illuminated Pixel Stage Floor + Monitor Speakers */}
            <div
              className="absolute inset-x-0 bottom-0 h-[42%] border-t-4"
              style={{
                backgroundColor: conceptTheme.floorMain,
                borderColor: conceptTheme.edgeGlow,
                boxShadow: `inset 0 12px 26px rgba(0,0,0,0.45), 0 -4px 20px ${conceptTheme.edgeGlow}`
              }}
            >
              {/* Pixel Stage Perspective Floor Grid SVG */}
              <svg
                viewBox="0 0 320 90"
                shapeRendering="crispEdges"
                preserveAspectRatio="none"
                className="pixelated h-full w-full opacity-45"
                aria-hidden="true"
              >
                {[18, 36, 56, 76].map((y) => (
                  <rect key={y} x="0" y={y} width="320" height="2" fill={conceptTheme.floorGrid} />
                ))}
                {[40, 80, 120, 160, 200, 240, 280].map((x) => (
                  <line
                    key={x}
                    x1={x}
                    y1="0"
                    x2={160 + (x - 160) * 1.65}
                    y2="90"
                    stroke={conceptTheme.floorGrid}
                    strokeWidth="2"
                  />
                ))}
                {/* Pixel Stage Floor Monitor Speakers Left & Right */}
                <rect x="8" y="42" width="24" height="14" fill="#090d16" stroke="#475569" strokeWidth="2" />
                <rect x="288" y="42" width="24" height="14" fill="#090d16" stroke="#475569" strokeWidth="2" />
              </svg>
            </div>

            {/* 5) DANCING CHIBI PIXEL IDOLS IN 5-PHASE CHOREOGRAPHY + 8-BEAT DANCE! */}
            <div className="absolute inset-x-0 bottom-[28px] z-20 h-[145px] sm:bottom-[42px] sm:h-[180px]">
              {stageMembers.map((idol, idx) => {
                const form = getMemberFormation(
                  idx,
                  stageMembers.length,
                  formationPhase,
                  mvpIndex,
                  danceAceIndex
                );
                const isEndingFocus = form.isEndingFocus;
                const isSoloFocus = form.isSoloFocus;
                const isSpeaking = activeDialogue?.speakerId === idol.id;
                const isBonusSpeaker = isSpeaking && activeDialogue?.highlight;
                const spriteSize = isMobile
                  ? 'xs'
                  : stageMembers.length >= 7
                    ? 'sm'
                    : 'md';
                return (
                  <div
                    key={idol.id}
                    className="absolute bottom-0 -translate-x-1/2 transition-all duration-700 ease-in-out"
                    style={{
                      left: `${form.leftPct}%`,
                      transform: `translate(-50%, ${isMobile ? Math.round(form.offsetY * 0.6) : form.offsetY}px) scale(${
                        isEndingFocus ? 1.18 : isSoloFocus || isBonusSpeaker ? 1.12 : 1
                      })`,
                      zIndex: isSpeaking ? 35 : form.zIndex
                    }}
                  >
                    <PixelIdolSprite
                      idol={idol}
                      liveMaster={liveMaster}
                      conceptId={performingEntry.conceptId}
                      mode={isEndingFocus ? 'ending' : 'dance'}
                      frame={(beatTick + (idx % 2 === 0 ? 0 : 2)) % 8}
                      size={spriteSize}
                      speechBubble={isSpeaking ? activeDialogue.text : ''}
                      speechHighlight={Boolean(isBonusSpeaker)}
                      bonusActive={Boolean(isBonusSpeaker)}
                    />
                  </div>
                );
              })}
            </div>

            {/* 6) Foreground Pixel Audience Silhouettes Waving Glowing Lightsticks! */}
            <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-around bg-gradient-to-t from-black/95 via-black/70 to-transparent px-2 pt-3 pb-1">
              {Array.from({ length: 16 }).map((_, i) => (
                <div key={i} className="flex flex-col items-center">
                  <div
                    className="anim-lightstick mb-0.5 flex flex-col items-center"
                    style={{ animationDelay: `${(i % 4) * 120}ms` }}
                  >
                    <div
                      className="h-2.5 w-2.5"
                      style={{
                        backgroundColor:
                          i % 2 === 0 ? conceptTheme.lightstickA : conceptTheme.lightstickB,
                        boxShadow: `0 0 8px ${
                          i % 2 === 0 ? conceptTheme.lightstickA : conceptTheme.lightstickB
                        }`
                      }}
                    />
                    <div className="h-2 w-0.5 bg-slate-300" />
                  </div>
                  {/* Pixel Fan Head Silhouette */}
                  <div className="h-3 w-4 rounded-t-sm bg-slate-950 ring-1 ring-white/10" />
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* SUSPENSE SCORE COUNTING OVERLAY */}
      {stagePhase === 'counting' && (
        <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-amber-400/70 bg-gradient-to-br from-[#161c33] via-[#1c1433] to-[#111524] py-16 text-center shadow-2xl">
          <MusicShowLogo showId={currentShow.id} size="lg" />
          <div className="mt-4 text-xs font-black tracking-[0.2em] text-amber-300 animate-pulse">
            {currentShow.channel} · {currentShow.name} 1위 발표 직전
          </div>
          <h3 className="mt-2 text-2xl font-black text-white">
            음원 · 음반 · 동영상/SNS · 방송 · 투표 점수 집계 중...
          </h3>
        </div>
      )}

      {/* ===================================================================
          3-2: 1ST PLACE ENCORE CELEBRATION STAGE (1위 공약 앵콜 무대!)
         =================================================================== */}
      {stagePhase === 'encore' && displayedResult?.winner && (() => {
        const win = displayedResult.winner;
        const pledgeId = teamEncoreMap?.[win.team.id] || 'bow';
        const pledge = ENCORE_PLEDGES.find((p) => p.id === pledgeId) || ENCORE_PLEDGES[0];
        const winMembers = (win.team.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean);
        const winTheme = CONCEPT_STAGE_THEMES[win.conceptId] || CONCEPT_STAGE_THEMES.highteen;
        return (
          <div className="relative overflow-hidden rounded-2xl border-2 border-amber-300 bg-[#090c18] shadow-[0_24px_70px_rgba(251,191,36,0.28)] sm:rounded-3xl">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-400/30 bg-gradient-to-r from-amber-500/20 via-pink-500/20 to-slate-950 px-3 py-2.5 sm:px-5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded-md bg-amber-400 px-2 py-0.5 text-[10px] font-black text-slate-950 sm:text-xs">
                  🏆 1ST ENCORE
                </span>
                <span className="text-xs font-black text-amber-100 sm:text-sm">
                  {pledge.banner}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setStagePhase('result')}
                className="rounded-xl border border-amber-300/60 bg-slate-900 px-3 py-1 text-xs font-black text-amber-200 hover:bg-amber-400 hover:text-slate-950"
              >
                집계표로 돌아가기
              </button>
            </div>

            <div className="relative h-[270px] w-full overflow-hidden sm:h-[360px]">
              <div className="absolute inset-x-0 top-0 h-[62%]">
                <PixelLedBackdrop conceptId={win.conceptId} beat={encoreStep} />
              </div>

              {/* Golden Confetti Shower! */}
              <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-around overflow-hidden">
                {['🎉', '🏆', '✨', '💛', '🩷', '⭐', '🎊', '💎'].map((c, idx) => (
                  <span
                    key={idx}
                    className="anim-confetti text-base sm:text-lg"
                    style={{ animationDelay: `${idx * 160}ms` }}
                  >
                    {c}
                  </span>
                ))}
              </div>

              <div className="pointer-events-none absolute inset-x-0 top-4 z-20 text-center">
                <div className="inline-flex items-center gap-2 rounded-full border border-amber-300/60 bg-black/75 px-3 py-1 text-xs font-black text-amber-200">
                  <AgencyLogo agency={win.team.agency} size={18} />
                  <span>
                    {displayedResult.show.name} 1위 · {win.displayName}
                  </span>
                </div>
              </div>

              <div
                className="absolute inset-x-0 bottom-0 h-[42%] border-t-4"
                style={{
                  backgroundColor: winTheme.floorMain,
                  borderColor: '#fbbf24'
                }}
              />

              {/* Winning Squad Performing Their Chosen 1st-Place Encore Pledge! */}
              <div className="absolute inset-x-0 bottom-[26px] z-20 flex items-end justify-center gap-1 px-2 sm:bottom-[42px] sm:gap-3">
                {winMembers.map((m, idx) => {
                  const speakerIdx = encoreStep % winMembers.length;
                  const isBowPledge = pledge.id === 'bow';
                  return (
                    <div
                      key={m.id}
                      className="transition-transform duration-500"
                      style={{
                        transform:
                          isBowPledge && encoreStep % 2 === 1
                            ? 'translateY(8px) scaleY(0.88)'
                            : undefined
                      }}
                    >
                      <PixelIdolSprite
                        idol={m}
                        liveMaster={liveMaster}
                        conceptId={win.conceptId}
                        mode={idx === 0 ? 'trophy' : 'dance'}
                        size={isMobile ? 'xs' : winMembers.length >= 6 ? 'sm' : 'md'}
                        speechBubble={
                          idx === speakerIdx
                            ? pledge.lines[encoreStep % pledge.lines.length]
                            : ''
                        }
                        speechHighlight={idx === speakerIdx}
                        bonusActive={idx === 0}
                      />
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })()}

      {/* ===================================================================
          SIMPLIFIED INKIGAYO-STYLE BROADCAST SCOREBOARD (Zero clipping on mobile!)
         =================================================================== */}
      {displayedResult && stagePhase !== 'performing' && stagePhase !== 'counting' && stagePhase !== 'encore' && (
        <div className="space-y-3.5 sm:space-y-5">
          <div className="overflow-hidden rounded-2xl border-2 border-pink-400/70 bg-gradient-to-br from-[#111738] via-[#161e47] to-[#231442] p-3 shadow-[0_20px_60px_rgba(0,0,0,0.8)] sm:rounded-3xl sm:p-6">
            {/* Winner Banner + 3-2 Encore Stage Button! */}
            {displayedResult.winner && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-amber-300/70 bg-gradient-to-r from-amber-500/20 via-pink-500/20 to-cyan-500/15 px-3 py-2.5 sm:mb-4 sm:gap-3 sm:px-4 sm:py-3">
                <div className="flex min-w-0 items-center gap-2 sm:gap-3">
                  <div className="hidden sm:block">
                    <MusicShowLogo showId={displayedResult.show.id} size="sm" />
                  </div>
                  <AgencyLogo agency={displayedResult.winner.team.agency} size={isMobile ? 28 : 38} />
                  <div className="min-w-0">
                    <div className="truncate text-[10px] font-black tracking-wider text-amber-300 sm:text-[11px]">
                      🏆 {albumEra}집 {displayedResult.show.name} 1위!
                    </div>
                    <div className="truncate text-sm font-black text-white sm:text-lg">
                      {displayedResult.winner.displayName}{' '}
                      <span className="hidden text-xs font-bold text-slate-300 sm:inline">
                        ({displayedResult.winner.team.name})
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex shrink-0 items-center gap-2.5">
                  <button
                    type="button"
                    onClick={startEncoreStage}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 px-3 py-1.5 text-[11px] font-black text-slate-950 shadow hover:brightness-110 sm:px-3.5 sm:py-2 sm:text-xs"
                  >
                    <span>🎤 1위 앵콜 무대!</span>
                  </button>
                  <div className="text-right">
                    <div className="text-[9px] font-bold text-amber-200 sm:text-[10px]">최종 총점</div>
                    <div className="font-mono text-lg font-black text-amber-300 sm:text-2xl">
                      {displayedResult.winner.total.toLocaleString()}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {isMobile && displayedResult.entries.length > 3 && (
              <div className="mb-1 text-right text-[10px] font-bold text-cyan-300">
                ← 좌우로 밀어서 전체 팀 비교 →
              </div>
            )}

            {/* Simplified Broadcast 5-Category Matrix — Sticky left labels & fits 2-3 teams cleanly on phone! */}
            <div className="mobile-scroll overflow-x-auto pt-2.5 pb-1">
              <div
                className="grid gap-1.5 sm:gap-2.5"
                style={{
                  minWidth: isMobile
                    ? displayedResult.entries.length <= 3
                      ? '100%'
                      : `${88 + displayedResult.entries.length * 98}px`
                    : `${160 + displayedResult.entries.length * 135}px`,
                  gridTemplateColumns: isMobile
                    ? `88px repeat(${displayedResult.entries.length}, minmax(84px, 1fr))`
                    : `160px repeat(${displayedResult.entries.length}, minmax(130px, 1fr))`
                }}
              >
                {/* Top-Left Broadcast Show Logo Tile (Sticky on mobile!) */}
                <div className="sticky left-0 z-10 flex flex-col items-center justify-center rounded-xl border border-white/15 bg-[#0e1430] p-1.5 text-center shadow-lg sm:rounded-2xl sm:p-2.5">
                  <MusicShowLogo showId={displayedResult.show.id} size={isMobile ? 'xs' : 'md'} />
                  <div className="mt-1 rounded-full bg-white/10 px-1.5 py-0.5 text-[9px] font-extrabold text-cyan-200 sm:mt-1.5 sm:px-2.5 sm:text-[10px]">
                    {displayedResult.show.channel} 집계표
                  </div>
                </div>

                {/* Team Header Columns with Chibi Pixel Center */}
                {displayedResult.entries.map((entry, idx) => (
                  <div
                    key={entry.team.id}
                    className={`relative flex min-w-0 flex-col items-center justify-between rounded-xl border-2 p-1.5 text-center sm:rounded-2xl sm:p-2.5 ${
                      idx === 0
                        ? 'border-amber-300 bg-gradient-to-b from-pink-500/35 to-fuchsia-900/50 shadow-[0_0_20px_rgba(251,191,36,0.3)]'
                        : 'border-pink-400/50 bg-[#1c2350]/90'
                    }`}
                  >
                    {idx === 0 && (
                      <span className="absolute -top-2 right-1.5 rounded-full bg-amber-400 px-1.5 py-0.5 text-[9px] font-black text-slate-950 shadow sm:-top-2.5 sm:right-2 sm:px-2 sm:text-[10px]">
                        1ST
                      </span>
                    )}
                    {entry.mvp && (
                      <PixelIdolSprite
                        idol={entry.mvp}
                        liveMaster={liveMaster}
                        conceptId={entry.conceptId}
                        mode={idx === 0 ? 'trophy' : 'idle'}
                        size={isMobile ? 'xs' : 'sm'}
                        showName={false}
                      />
                    )}
                    <div className="mt-0.5 w-full">
                      <div className="truncate text-[11px] font-black text-white sm:text-sm">
                        {entry.displayName}
                      </div>
                      <div className="truncate text-[9px] font-bold text-cyan-200 sm:text-[10px]">
                        {entry.conceptLabel}
                      </div>
                      {(entry.song || entry.track) && (
                        <div className="mt-0.5 truncate text-[8.5px] font-bold text-pink-200/90 sm:text-[9.5px]">
                          ♪ {entry.song?.title || entry.track?.title}
                        </div>
                      )}
                    </div>
                  </div>
                ))}

                {/* 5 Official Scoring Rows: 음원 / 음반 / SNS / 방송 / 투표 */}
                {SCORE_CATEGORIES.map((cat) => {
                  const shortLabel =
                    cat.key === 'sns' ? 'SNS' : cat.key === 'vote' ? '투표' : cat.label;
                  return (
                    <React.Fragment key={cat.key}>
                      <div className="sticky left-0 z-10 flex items-center justify-between gap-1 rounded-lg bg-gradient-to-r from-sky-500 to-cyan-500 px-2 py-1.5 text-[10px] font-black text-slate-950 shadow sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs">
                        <span className="truncate sm:hidden">{shortLabel}</span>
                        <span className="hidden truncate sm:inline">{cat.label}</span>
                        <span className="shrink-0 rounded bg-black/25 px-1 py-0.5 text-[9px] text-white sm:px-1.5 sm:text-[10px]">
                          {displayedResult.show.weights[cat.key]}%
                        </span>
                      </div>
                      {displayedResult.entries.map((entry) => {
                        const val = entry.scores[cat.key];
                        const catTop =
                          displayedResult.categoryMaxScores?.[cat.key] ??
                          Math.max(...displayedResult.entries.map((e) => e.scores[cat.key]));
                        const isCatWinner = val === catTop && val > 0;
                        return (
                          <div
                            key={`${cat.key}_${entry.team.id}`}
                            className={`flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 font-mono text-xs font-black sm:rounded-xl sm:px-3 sm:py-2 sm:text-base ${
                              isCatWinner
                                ? 'border-amber-400 bg-amber-50 text-slate-950 ring-1 ring-amber-300/70'
                                : 'border-slate-700/80 bg-white/85 text-slate-700'
                            }`}
                          >
                            <span>{val.toLocaleString()}</span>
                            {isCatWinner && (
                              <span className="text-[9px] text-amber-600 sm:text-[11px]">★</span>
                            )}
                          </div>
                        );
                      })}
                    </React.Fragment>
                  );
                })}

                {/* LIVE STAGE RANDOM BONUS ROW ("무대 뽕맛 보너스!") */}
                <div className="sticky left-0 z-10 flex items-center justify-between gap-1 rounded-lg bg-gradient-to-r from-amber-400 to-yellow-500 px-2 py-1.5 text-[10px] font-black text-slate-950 shadow sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs">
                  <span className="whitespace-nowrap sm:hidden">⚡ 보너스</span>
                  <span className="hidden truncate sm:inline">⚡ 무대 보너스</span>
                  <span className="shrink-0 rounded bg-black/20 px-1 py-0.5 text-[9px] text-slate-950">
                    운빨
                  </span>
                </div>
                {displayedResult.entries.map((entry) => {
                  const bonusVal = entry.stageBonus || 0;
                  const isBigBonus = bonusVal >= 500;
                  return (
                    <div
                      key={`bonus_${entry.team.id}`}
                      className={`flex items-center justify-center gap-1 rounded-lg border px-1.5 py-1.5 font-mono text-xs font-black sm:rounded-xl sm:px-3 sm:py-2 sm:text-base ${
                        isBigBonus
                          ? 'border-amber-300 bg-gradient-to-r from-amber-400/30 to-pink-500/30 text-amber-200 ring-1 ring-amber-300/60'
                          : bonusVal > 0
                            ? 'border-amber-400/50 bg-amber-500/15 text-amber-200'
                            : 'border-slate-700/80 bg-slate-900/70 text-slate-500'
                      }`}
                    >
                      {bonusVal > 0 ? `+${bonusVal.toLocaleString()}` : '-'}
                    </div>
                  );
                })}

                {/* 2-2: SECRET MISSION BONUS ROW (Shown when any club completed a mission!) */}
                {displayedResult.entries.some((e) => (e.missionBonus || 0) > 0) && (
                  <>
                    <div className="sticky left-0 z-10 flex items-center justify-between gap-1 rounded-lg bg-gradient-to-r from-violet-500 to-fuchsia-500 px-2 py-1.5 text-[10px] font-black text-white shadow sm:rounded-xl sm:px-3 sm:py-2 sm:text-xs">
                      <span className="whitespace-nowrap sm:hidden">🎯 미션</span>
                      <span className="hidden truncate sm:inline">🎯 비밀 미션</span>
                      <span className="shrink-0 rounded bg-black/25 px-1 py-0.5 text-[9px] text-white">
                        달성
                      </span>
                    </div>
                    {displayedResult.entries.map((entry) => {
                      const mVal = entry.missionBonus || 0;
                      return (
                        <div
                          key={`mission_${entry.team.id}`}
                          className={`flex items-center justify-center rounded-lg border px-1.5 py-1.5 font-mono text-xs font-black sm:rounded-xl sm:px-3 sm:py-2 sm:text-base ${
                            mVal > 0
                              ? 'border-violet-400/70 bg-violet-500/20 text-violet-200'
                              : 'border-slate-700/80 bg-slate-900/70 text-slate-500'
                          }`}
                        >
                          {mVal > 0 ? `+${mVal.toLocaleString()}` : '-'}
                        </div>
                      );
                    })}
                  </>
                )}

                {/* TOTAL SCORE ROW */}
                <div className="sticky left-0 z-10 flex items-center justify-center rounded-lg bg-gradient-to-r from-pink-500 to-rose-500 px-2 py-2 text-xs font-black text-white shadow sm:rounded-xl sm:px-3 sm:py-3 sm:text-sm">
                  총점
                </div>
                {displayedResult.entries.map((entry, idx) => (
                  <div
                    key={`tot_${entry.team.id}`}
                    className={`flex items-center justify-center rounded-lg px-1.5 py-2 font-mono text-base font-black shadow sm:rounded-xl sm:px-3 sm:py-3 sm:text-xl ${
                      idx === 0
                        ? 'bg-gradient-to-r from-pink-500 via-rose-500 to-pink-500 text-amber-300 ring-2 ring-amber-300'
                        : 'bg-gradient-to-r from-pink-600/80 to-rose-600/80 text-white'
                    }`}
                  >
                    {entry.total.toLocaleString()}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* 4-Show Crown Tracker Summary */}
          {Object.keys(showResultsMap).length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-700/80 bg-[#171f34] px-4 py-3 text-xs">
              <div className="flex items-center gap-2 font-black text-amber-300">
                <Trophy className="h-4 w-4" />
                <span>4대 음방 누적 1위 트로피 현황 ({Object.keys(showResultsMap).length}/4 완료)</span>
              </div>
              <div className="flex flex-wrap gap-2">
                {teams.map((t) => {
                  const wins = crownCounts[t.id] || 0;
                  const gName = brandingMap[t.id]?.groupName || t.name;
                  return (
                    <span
                      key={t.id}
                      className={`rounded-lg border px-2.5 py-1 font-black ${
                        wins > 0
                          ? 'border-amber-400/60 bg-amber-500/15 text-amber-200'
                          : 'border-slate-700 bg-slate-900 text-slate-400'
                      }`}
                    >
                      {gName}: {wins}관왕
                    </span>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      )}

      {stagePhase === 'idle' && !displayedResult && (
        <div className="rounded-2xl border border-dashed border-slate-700 bg-[#151c30]/70 py-12 text-center">
          <Sparkles className="mx-auto h-8 w-8 text-pink-400" />
          <p className="mt-2 text-sm font-bold text-slate-300">
            위 4개의 음악방송(<strong>뮤직뱅크 · 쇼! 음악중심 · 인기가요 · 엠카운트다운</strong>) 중
            하나를 선택해 라이브 무대를 시작하세요!
          </p>
        </div>
      )}
    </div>
  );
}
