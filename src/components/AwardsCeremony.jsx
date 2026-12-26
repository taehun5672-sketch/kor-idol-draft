import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronRight,
  FastForward,
  Film,
  Play,
  RotateCcw,
  Sparkles,
  Trophy,
  Volume2,
  VolumeX,
  X
} from 'lucide-react';
import { IDOL_MAP } from '../data/idols';
import { AgencyLogo } from '../data/agencyLogos';
import { sound } from '../utils/sound';
import PixelIdolSprite, { PixelMcSprite } from './PixelIdolSprite';
import { loadYoutubeIframeApi } from './YoutubeInstPlayer';

const YT_ID_RE = /^[a-zA-Z0-9_-]{11}$/;

function extractYoutubeId(raw = '') {
  if (!raw || typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (YT_ID_RE.test(trimmed)) return trimmed;
  const m = trimmed.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([a-zA-Z0-9_-]{11})/);
  return m ? m[1] : '';
}

function getIdolYoutubeId(idol, liveMaster) {
  if (!idol) return '';
  const custom = liveMaster?.photos?.[idol.id];
  if (custom) {
    const customId = extractYoutubeId(custom);
    if (customId) return customId;
  }
  return extractYoutubeId(idol.defaultYoutubeId || '');
}

/**
 * Resolve the winning idol & verified YouTube fancam ID for any award
 * (Individual winner OR Team/Daesang center ace!)
 */
function resolveAwardFancam(award, liveMaster) {
  if (!award) return null;
  if (award.scope === 'individual' && award.winnerIdol) {
    const ytId = getIdolYoutubeId(award.winnerIdol, liveMaster);
    if (!ytId) return null;
    return {
      idol: award.winnerIdol,
      youtubeId: ytId,
      startSec: 48,
      durationSec: 15
    };
  }
  const roster = (award.winnerTeam?.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean);
  const sorted = [...roster].sort(
    (a, b) => (b.stats?.visual || 0) * 0.5 + b.ovr * 0.5 - ((a.stats?.visual || 0) * 0.5 + a.ovr * 0.5)
  );
  for (const m of sorted) {
    const ytId = getIdolYoutubeId(m, liveMaster);
    if (ytId) {
      return {
        idol: m,
        youtubeId: ytId,
        startSec: 48,
        durationSec: 15
      };
    }
  }
  return null;
}

/**
 * Custom Metallic Award Trophy SVG Graphics (7 distinct emblems + KOR Grand Awards logo)
 */
export function AwardTrophySvg({ type = 'daesang', size = 56 }) {
  const renderArt = () => {
    switch (type) {
      case 'tiara':
        return (
          <g>
            <path d="M12 44 L18 22 L27 32 L32 14 L37 32 L46 22 L52 44 Z" fill="#f472b6" stroke="#fdf2f8" strokeWidth="2.5" strokeLinejoin="round" />
            <circle cx="32" cy="12" r="4" fill="#fde047" />
            <circle cx="18" cy="20" r="3" fill="#fbcfe8" />
            <circle cx="46" cy="20" r="3" fill="#fbcfe8" />
            <rect x="12" y="45" width="40" height="7" rx="3" fill="#be185d" stroke="#fbcfe8" strokeWidth="1.5" />
          </g>
        );
      case 'mic':
        return (
          <g>
            <rect x="24" y="10" width="16" height="22" rx="8" fill="#38bdf8" stroke="#e0f2fe" strokeWidth="2.5" />
            <line x1="25" y1="18" x2="39" y2="18" stroke="#0c4a6e" strokeWidth="2" />
            <line x1="25" y1="24" x2="39" y2="24" stroke="#0c4a6e" strokeWidth="2" />
            <path d="M18 26 A14 14 0 0 0 46 26" fill="none" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
            <line x1="32" y1="40" x2="32" y2="50" stroke="#fde047" strokeWidth="4" />
            <rect x="20" y="49" width="24" height="6" rx="3" fill="#0284c7" stroke="#bae6fd" strokeWidth="1.5" />
          </g>
        );
      case 'star':
        return (
          <g>
            <polygon
              points="32,8 39,23 55,25 43,36 46,52 32,44 18,52 21,36 9,25 25,23"
              fill="#34d399"
              stroke="#ecfdf5"
              strokeWidth="2.5"
              strokeLinejoin="round"
            />
            <polygon points="32,16 36,26 46,27 38,34 40,44 32,39 24,44 26,34 18,27 28,26" fill="#fef08a" />
          </g>
        );
      case 'gem':
        return (
          <g>
            <polygon points="20,12 44,12 54,26 32,54 10,26" fill="#22d3ee" stroke="#ecfeff" strokeWidth="2.5" strokeLinejoin="round" />
            <polygon points="20,12 32,26 44,12" fill="#a5f3fc" />
            <polygon points="10,26 32,26 32,54" fill="#0891b2" opacity="0.6" />
          </g>
        );
      case 'flame':
        return (
          <g>
            <path d="M32 8 C42 20 50 28 48 40 C46 50 38 55 32 55 C24 55 16 48 16 38 C16 28 24 22 26 14 C28 19 31 20 32 8 Z" fill="#f97316" stroke="#ffedd5" strokeWidth="2.5" strokeLinejoin="round" />
            <path d="M32 26 C38 33 40 39 38 45 C36 49 33 50 32 50 C28 50 25 46 26 41 C27 36 30 33 32 26 Z" fill="#fde047" />
          </g>
        );
      case 'scales':
        return (
          <g>
            <line x1="32" y1="12" x2="32" y2="50" stroke="#c4b5fd" strokeWidth="4" strokeLinecap="round" />
            <line x1="14" y1="20" x2="50" y2="20" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M10 34 Q16 42 22 34 Z" fill="#a78bfa" stroke="#f5f3ff" strokeWidth="2" />
            <path d="M42 34 Q48 42 54 34 Z" fill="#a78bfa" stroke="#f5f3ff" strokeWidth="2" />
            <line x1="16" y1="20" x2="16" y2="34" stroke="#ddd6fe" strokeWidth="2" />
            <line x1="48" y1="20" x2="48" y2="34" stroke="#ddd6fe" strokeWidth="2" />
            <rect x="20" y="49" width="24" height="6" rx="3" fill="#6d28d9" stroke="#ddd6fe" strokeWidth="1.5" />
          </g>
        );
      case 'daesang':
      default:
        return (
          <g>
            <path d="M16 14 L8 14 C8 25 14 30 20 30" fill="none" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M48 14 L56 14 C56 25 50 30 44 30" fill="none" stroke="#fde047" strokeWidth="3.5" strokeLinecap="round" />
            <path d="M16 10 L48 10 L45 30 C44 37 38 41 32 41 C26 41 20 37 19 30 Z" fill="#fbbf24" stroke="#fef9c3" strokeWidth="2.5" />
            <polygon points="32,15 34.5,21 41,21 35.8,24.8 37.8,31 32,27.2 26.2,31 28.2,24.8 23,21 29.5,21" fill="#ffffff" />
            <rect x="29" y="40" width="6" height="8" fill="#d97706" />
            <rect x="18" y="48" width="28" height="8" rx="3" fill="#92400e" stroke="#fde68a" strokeWidth="2" />
          </g>
        );
    }
  };

  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0 select-none drop-shadow-[0_4px_14px_rgba(251,191,36,0.4)]">
      {renderArt()}
    </svg>
  );
}

/**
 * 16-Bit Pixel-Art Grand Awards Hall Backdrop (Velvet Curtains, Golden Pillars, LED Crown Wall, Red Carpet & Mic Podium!)
 */
function PixelAwardsHallBackdrop({ isDaesang, awardTitle, showFlash }) {
  return (
    <svg
      viewBox="0 0 360 190"
      shapeRendering="crispEdges"
      preserveAspectRatio="none"
      className="pixelated h-full w-full"
      aria-hidden="true"
    >
      {/* Grand Auditorium Dark Sky Wall */}
      <rect x="0" y="0" width="360" height="122" fill={isDaesang ? '#180d07' : '#0f1024'} />

      {/* Glittering Pixel Gold Starfield */}
      {[42, 74, 118, 152, 198, 240, 286, 318].map((sx, i) => (
        <rect
          key={sx}
          x={sx}
          y={16 + (i % 3) * 14}
          width={showFlash && i % 2 === 0 ? 4 : 2}
          height={showFlash && i % 2 === 0 ? 4 : 2}
          fill="#fde047"
          opacity={showFlash ? 0.95 : 0.55}
        />
      ))}

      {/* Giant Center Ceremony LED Screen */}
      <rect
        x="76"
        y="16"
        width="208"
        height="72"
        fill={isDaesang ? '#291708' : '#1b1438'}
        stroke="#fbbf24"
        strokeWidth="3"
      />
      <rect x="82" y="22" width="196" height="60" fill="none" stroke="#f59e0b" strokeWidth="1" opacity="0.55" />
      {/* Pixel Golden Laurel Wreath Emblem on LED */}
      <rect x="168" y="28" width="24" height="4" fill="#fbbf24" />
      <rect x="174" y="24" width="12" height="4" fill="#fde047" />
      <text
        x="180"
        y="48"
        textAnchor="middle"
        fontSize="9"
        fontWeight="900"
        fill="#fde047"
        fontFamily="sans-serif"
        letterSpacing="1.5"
      >
        KOR 2026 GRAND AWARDS
      </text>
      <text
        x="180"
        y="68"
        textAnchor="middle"
        fontSize="13"
        fontWeight="900"
        fill="#ffffff"
        fontFamily="sans-serif"
      >
        {awardTitle || 'OFFICIAL CEREMONY'}
      </text>

      {/* Ornate Golden Pixel Columns */}
      <rect x="44" y="10" width="16" height="112" fill="#92400e" />
      <rect x="48" y="10" width="5" height="112" fill="#fbbf24" opacity="0.7" />
      <rect x="40" y="10" width="24" height="6" fill="#fde047" />
      <rect x="300" y="10" width="16" height="112" fill="#92400e" />
      <rect x="304" y="10" width="5" height="112" fill="#fbbf24" opacity="0.7" />
      <rect x="296" y="10" width="24" height="6" fill="#fde047" />

      {/* Royal Red Velvet Curtains Left & Right */}
      <rect x="0" y="0" width="38" height="122" fill="#7f1d1d" />
      <rect x="10" y="0" width="8" height="122" fill="#991b1b" />
      <rect x="26" y="0" width="6" height="122" fill="#450a0a" />
      <rect x="322" y="0" width="38" height="122" fill="#7f1d1d" />
      <rect x="332" y="0" width="8" height="122" fill="#991b1b" />
      <rect x="348" y="0" width="6" height="122" fill="#450a0a" />

      {/* Elevated Golden Stage Apron & Red Carpet Floor */}
      <rect x="0" y="122" width="360" height="4" fill="#fbbf24" />
      <rect x="0" y="126" width="360" height="64" fill="#1e1528" />
      {/* Red Carpet Walkway across the stage! */}
      <polygon points="48,126 312,126 346,190 14,190" fill="#991b1b" />
      <polygon points="56,126 304,126 336,190 24,190" fill="#b91c1c" />
      {/* Gold Carpet Trim Lines */}
      <line x1="56" y1="126" x2="24" y2="190" stroke="#fde047" strokeWidth="2" />
      <line x1="304" y1="126" x2="336" y2="190" stroke="#fde047" strokeWidth="2" />

      {/* Classic Golden Awards Standing Microphone Podium (Center-Left!) */}
      <rect x="118" y="114" width="32" height="32" fill="#1e1b2e" stroke="#fbbf24" strokeWidth="2" />
      <rect x="122" y="118" width="24" height="10" fill="#fbbf24" />
      <text x="134" y="126" textAnchor="middle" fontSize="6.5" fontWeight="900" fill="#0f172a" fontFamily="sans-serif">
        KOR
      </text>
      {/* Standing Mic Pole */}
      <rect x="133" y="98" width="2" height="16" fill="#cbd5e1" />
      <rect x="131" y="94" width="6" height="5" fill="#f8fafc" />
    </svg>
  );
}

const SPEECH_LINES = {
  visual: '비주얼상 감사합니다!! 💖',
  vocal: '노래로 보답할게요!! 🎤',
  variety: '예능도 본업도 최고!! ✨',
  value: '저를 믿고 뽑아주셔서 감사해요! 💎',
  perf: '우리 팀 칼군무 최고!! 🔥',
  balance: '완벽한 팀워크 덕분이에요!! 🏆',
  daesang: '대상이라니!! 팬 여러분 사랑해요!! 😭🏆'
};

/**
 * MAMA-Style Live Awards Ceremony with Real Pixel-Art Auditorium & MC Trophy Handoff
 * Phases per award:
 *  - 'suspense': MC announces nominees at podium + escalating drumroll/riser
 *  - 'walk': Winner pixel character(s) march across the red carpet to the MC!
 *  - 'handoff': MC presents the gleaming golden trophy -> Winner raises trophy at podium mic + speech bubble + confetti!
 */
export default function AwardsCeremony({
  awards = [],
  liveMaster,
  brandingMap = {},
  initialCompleted = false,
  onComplete
}) {
  // 'ready' | 'suspense' | 'walk' | 'handoff' | 'summary'
  const [phase, setPhase] = useState(initialCompleted ? 'summary' : 'ready');
  const [currentIndex, setCurrentIndex] = useState(0);
  const [autoAdvance, setAutoAdvance] = useState(true);
  // Local-only per-user fancam watch toggle (O / X) — never affects other players!
  const [watchFancam, setWatchFancam] = useState(() => {
    try {
      const saved = localStorage.getItem('kor_awards_watch_fancam');
      return saved === null ? true : saved === 'true';
    } catch {
      return true;
    }
  });
  // Active in-app highlight fancam overlay: { idol, youtubeId, startSec, durationSec, awardTitle, fromLiveCeremony }
  const [activeFancam, setActiveFancam] = useState(null);
  const [fancamCountdown, setFancamCountdown] = useState(15);
  const [keepWatchingFull, setKeepWatchingFull] = useState(false);
  const [fancamPlayState, setFancamPlayState] = useState('idle'); // 'idle' | 'loading' | 'playing' | 'paused' | 'error'
  const [autoMutedFallback, setAutoMutedFallback] = useState(false);
  const fancamOpenedForIdxRef = useRef(-1);

  // Persistent YouTube IFrame Player refs (zero-click automatic highlight playback!)
  const ytHostRef = useRef(null);
  const ytPlayerRef = useRef(null);
  const ytReadyRef = useRef(false);
  const ytWatchdogsRef = useRef([]);
  const activeFancamRef = useRef(null);
  activeFancamRef.current = activeFancam;

  const [flashPulse, setFlashPulse] = useState(false);
  const [isMobile, setIsMobile] = useState(
    () => typeof window !== 'undefined' && window.innerWidth < 640
  );

  // Preload YouTube IFrame API immediately so highlight fancams launch with zero delay
  useEffect(() => {
    loadYoutubeIframeApi().catch(() => {});
  }, []);

  const clearYtWatchdogs = () => {
    ytWatchdogsRef.current.forEach((id) => clearTimeout(id));
    ytWatchdogsRef.current = [];
  };

  const triggerFancamPlayback = (player, fancam) => {
    if (!player || !fancam?.youtubeId) return;
    clearYtWatchdogs();

    const shouldStartMuted = sound.muted || sound.instVolume <= 0.005;
    const volPct = Math.round(sound.instVolume * 100);

    try {
      if (shouldStartMuted) {
        player.mute?.();
        player.setVolume?.(0);
      } else {
        player.unMute?.();
        player.setVolume?.(volPct);
      }
      player.loadVideoById?.({
        videoId: fancam.youtubeId,
        startSeconds: fancam.startSec || 48
      });
      player.playVideo?.();
    } catch {
      // ignore
    }

    // Autoplay Recovery Watchdog: if browser (e.g. iOS Safari) blocks unmuted async autoplay,
    // immediately fall back to muted autoplay so the video STILL plays with ZERO clicks!
    const enforceAutoplay = () => {
      const cur = activeFancamRef.current;
      if (!cur || cur.youtubeId !== fancam.youtubeId) return;
      try {
        const st = player.getPlayerState?.();
        if (st === 1) return; // Already playing smoothly!
        // State -1 (unstarted), 2 (paused), 5 (cued), or stalled -> force muted autoplay!
        player.mute?.();
        player.playVideo?.();
        if (!shouldStartMuted) {
          setAutoMutedFallback(true);
        }
      } catch {
        // ignore
      }
    };

    ytWatchdogsRef.current.push(
      setTimeout(() => {
        const cur = activeFancamRef.current;
        if (!cur || cur.youtubeId !== fancam.youtubeId) return;
        try {
          const st = player.getPlayerState?.();
          // Only fallback-mute early if browser actively rejected unmuted autoplay (not buffering/playing)
          if (st !== 1 && st !== 3) {
            enforceAutoplay();
          }
        } catch {
          // ignore
        }
      }, 850),
      setTimeout(() => {
        const cur = activeFancamRef.current;
        if (!cur || cur.youtubeId !== fancam.youtubeId) return;
        try {
          const st = player.getPlayerState?.();
          if (st !== 1 && st !== 3) {
            enforceAutoplay();
          }
        } catch {
          // ignore
        }
      }, 2200)
    );
  };

  // Mount/control persistent YT.Player whenever activeFancam opens or closes
  useEffect(() => {
    clearYtWatchdogs();

    if (!activeFancam?.youtubeId) {
      setFancamPlayState('idle');
      setAutoMutedFallback(false);
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.pauseVideo?.();
          ytPlayerRef.current.stopVideo?.();
        } catch {
          // ignore
        }
      }
      return undefined;
    }

    setFancamPlayState('loading');
    setAutoMutedFallback(false);

    if (ytPlayerRef.current && ytReadyRef.current) {
      triggerFancamPlayback(ytPlayerRef.current, activeFancam);
      return undefined;
    }

    let cancelled = false;
    loadYoutubeIframeApi()
      .then((YT) => {
        if (cancelled || !ytHostRef.current) return;
        if (ytPlayerRef.current) {
          if (ytReadyRef.current && activeFancamRef.current) {
            triggerFancamPlayback(ytPlayerRef.current, activeFancamRef.current);
          }
          return;
        }

        const mountNode = document.createElement('div');
        mountNode.style.width = '100%';
        mountNode.style.height = '100%';
        ytHostRef.current.innerHTML = '';
        ytHostRef.current.appendChild(mountNode);

        ytPlayerRef.current = new YT.Player(mountNode, {
          width: '100%',
          height: '100%',
          videoId: activeFancam.youtubeId,
          playerVars: {
            autoplay: 1,
            controls: 1,
            rel: 0,
            modestbranding: 1,
            playsinline: 1,
            enablejsapi: 1,
            start: activeFancam.startSec || 48,
            origin: window.location.origin
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              ytReadyRef.current = true;
              if (activeFancamRef.current) {
                triggerFancamPlayback(e.target, activeFancamRef.current);
              }
            },
            onStateChange: (e) => {
              if (!activeFancamRef.current) return;
              if (e.data === 1) {
                setFancamPlayState('playing');
              } else if (e.data === 2) {
                setFancamPlayState('paused');
              } else if (e.data === 3) {
                setFancamPlayState('loading');
              } else if (e.data === 0) {
                setFancamCountdown(0);
                setFancamPlayState('paused');
              }
            },
            onError: () => {
              if (!activeFancamRef.current) return;
              setFancamPlayState('error');
            }
          }
        });
      })
      .catch(() => {
        if (!cancelled) setFancamPlayState('error');
      });

    return () => {
      cancelled = true;
    };
  }, [activeFancam?.youtubeId, activeFancam?.startSec, activeFancam?.awardTitle]);

  // Live volume sync with Dual Volume Mixer while watching fancam
  useEffect(() => {
    return sound.subscribe((s) => {
      const p = ytPlayerRef.current;
      if (!p || !ytReadyRef.current || !activeFancamRef.current) return;
      try {
        if (s.muted || s.instVolume <= 0.005) {
          p.mute?.();
          p.setVolume?.(0);
        } else {
          p.unMute?.();
          p.setVolume?.(Math.round(s.instVolume * 100));
          setAutoMutedFallback(false);
        }
      } catch {
        // ignore
      }
    });
  }, []);

  // Destroy YT player cleanly on unmount
  useEffect(() => {
    return () => {
      clearYtWatchdogs();
      try {
        ytPlayerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      ytPlayerRef.current = null;
      ytReadyRef.current = false;
    };
  }, []);

  const handleUnmuteFancam = () => {
    const p = ytPlayerRef.current;
    if (p && ytReadyRef.current) {
      try {
        p.unMute?.();
        p.setVolume?.(Math.max(25, Math.round(sound.instVolume * 100)));
        p.playVideo?.();
      } catch {
        // ignore
      }
    }
    setAutoMutedFallback(false);
  };

  const handleKeepWatchingFull = () => {
    setKeepWatchingFull(true);
    const p = ytPlayerRef.current;
    if (p && ytReadyRef.current) {
      try {
        p.playVideo?.();
      } catch {
        // ignore
      }
    }
  };

  const setWatchFancamPref = (val) => {
    setWatchFancam(val);
    try {
      localStorage.setItem('kor_awards_watch_fancam', String(val));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onResize = () => setIsMobile(window.innerWidth < 640);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const finishCeremony = () => {
    setActiveFancam(null);
    setPhase('summary');
    onComplete?.();
  };

  const currentAward = awards[currentIndex] || null;
  const isDaesang = currentAward?.scope === 'daesang';
  const currentAwardFancam = useMemo(
    () => resolveAwardFancam(currentAward, liveMaster),
    [currentAward, liveMaster]
  );

  const openInAppFancam = (fancamObj, awardTitle, fromLiveCeremony = false) => {
    if (!fancamObj?.youtubeId) return;
    if (fromLiveCeremony) {
      fancamOpenedForIdxRef.current = currentIndex;
    }
    setKeepWatchingFull(false);
    setFancamCountdown(fancamObj.durationSec || 15);
    setActiveFancam({
      ...fancamObj,
      awardTitle,
      fromLiveCeremony
    });
  };

  const closeFancam = (advanceIfLive = false) => {
    const wasLive = activeFancam?.fromLiveCeremony;
    setActiveFancam(null);
    setKeepWatchingFull(false);
    if (advanceIfLive && wasLive) {
      if (currentIndex + 1 < awards.length) {
        setCurrentIndex((i) => i + 1);
        setPhase('suspense');
      } else {
        finishCeremony();
      }
    }
  };

  // Camera flash pulse on stage during walk & handoff!
  useEffect(() => {
    if ((phase !== 'walk' && phase !== 'handoff') || activeFancam) return undefined;
    const t = setInterval(() => setFlashPulse((v) => !v), 360);
    return () => clearInterval(t);
  }, [phase, activeFancam]);

  // Step 1: Suspense Drumroll -> Reveal & Winner Walks to MC!
  useEffect(() => {
    if (phase !== 'suspense' || !currentAward) return undefined;
    fancamOpenedForIdxRef.current = -1;
    sound.playDrumroll(isDaesang ? 1.9 : 1.25);
    const t = setTimeout(() => {
      if (isDaesang) {
        sound.playDaesangFanfare();
      } else {
        sound.playAwardFanfare();
      }
      setPhase('walk');
    }, isDaesang ? 2000 : 1350);
    return () => clearTimeout(t);
  }, [phase, currentIndex, isDaesang]);

  // Step 2: Winner Walks Across Red Carpet -> MC Hands Over Trophy!
  useEffect(() => {
    if (phase !== 'walk') return undefined;
    const t = setTimeout(() => {
      sound.playHandoffChime();
      setPhase('handoff');
    }, 900);
    return () => clearTimeout(t);
  }, [phase, currentIndex]);

  // Step 2.5: Auto-open in-app Highlight Fancam right after winner receives trophy if watchFancam === O!
  useEffect(() => {
    if (phase !== 'handoff' || !watchFancam || !currentAwardFancam) return undefined;
    if (fancamOpenedForIdxRef.current === currentIndex) return undefined;
    const t = setTimeout(() => {
      fancamOpenedForIdxRef.current = currentIndex;
      openInAppFancam(currentAwardFancam, currentAward?.title || '', true);
    }, 650);
    return () => clearTimeout(t);
  }, [phase, watchFancam, currentAwardFancam, currentIndex, currentAward?.title]);

  // Step 2.8: Highlight clip 15s countdown (ticks only while actually playing; Ceremony stays 100% PAUSED!)
  useEffect(() => {
    if (!activeFancam || keepWatchingFull || fancamPlayState !== 'playing') return undefined;
    if (fancamCountdown <= 0) {
      // Softly pause right at the end of the 15s highlight so user can choose "계속 보기" or "다음 상"!
      try {
        ytPlayerRef.current?.pauseVideo?.();
      } catch {
        // ignore
      }
      return undefined;
    }
    const t = setInterval(() => {
      setFancamCountdown((c) => Math.max(0, c - 1));
    }, 1000);
    return () => clearInterval(t);
  }, [activeFancam, keepWatchingFull, fancamPlayState, fancamCountdown]);

  // Step 3: Optional auto-advance after acceptance speech — STRICTLY PAUSED while watching fancam!
  useEffect(() => {
    if (phase !== 'handoff' || !autoAdvance) return undefined;
    // Never advance to the next award while the user is watching a fancam or about to open one!
    if (activeFancam) return undefined;
    if (watchFancam && currentAwardFancam && fancamOpenedForIdxRef.current !== currentIndex) {
      return undefined;
    }
    const t = setTimeout(() => {
      if (currentIndex + 1 < awards.length) {
        setCurrentIndex((i) => i + 1);
        setPhase('suspense');
      } else {
        finishCeremony();
      }
    }, isDaesang ? 4500 : 3400);
    return () => clearTimeout(t);
  }, [phase, autoAdvance, activeFancam, watchFancam, currentAwardFancam, currentIndex, awards.length, isDaesang]);

  const startCeremony = () => {
    setActiveFancam(null);
    fancamOpenedForIdxRef.current = -1;
    setCurrentIndex(0);
    setPhase('suspense');
  };

  const handleNext = () => {
    setActiveFancam(null);
    if (currentIndex + 1 < awards.length) {
      setCurrentIndex((i) => i + 1);
      setPhase('suspense');
    } else {
      finishCeremony();
    }
  };

  if (!awards.length) return null;

  const daesangAward = awards.find((a) => a.scope === 'daesang');
  const individualAwards = awards.filter((a) => a.scope === 'individual');
  const teamAwards = awards.filter((a) => a.scope === 'team');

  const winnerSquad =
    currentAward?.scope === 'individual' && currentAward?.winnerIdol
      ? [currentAward.winnerIdol]
      : (currentAward?.winnerTeam?.roster || []).map((id) => IDOL_MAP[id]).filter(Boolean);

  return (
    <div className="space-y-6">
      {/* ===================================================================
          CENTER THEATRICAL PIXEL-ART MAMA-STYLE CEREMONY STAGE
         =================================================================== */}
      {phase !== 'summary' && (
        <div
          className={`relative overflow-hidden rounded-3xl border-2 p-5 text-center shadow-[0_24px_70px_rgba(0,0,0,0.88)] sm:p-6 ${
            isDaesang && phase !== 'ready'
              ? 'border-amber-300 bg-gradient-to-b from-[#1e1406] via-[#261226] to-[#0d0a12]'
              : 'border-amber-400/55 bg-gradient-to-b from-[#12162b] via-[#1c132d] to-[#0b0e17]'
          }`}
        >
          {/* READY INTRO SCREEN */}
          {phase === 'ready' && (
            <div className="relative z-10 py-8">
              <div className="mx-auto flex justify-center">
                <AwardTrophySvg type="daesang" size={84} />
              </div>
              <div className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-amber-400/50 bg-amber-500/15 px-3.5 py-1 text-xs font-black tracking-[0.2em] text-amber-300">
                <Trophy className="h-3.5 w-3.5" />
                <span>KOR 2026 OFFICIAL AWARDS CEREMONY</span>
              </div>
              <h2 className="mt-3 font-display text-3xl tracking-wide text-white sm:text-4xl">
                KOR 2026 공식 시상식 & 올해의 대상
              </h2>
              <p className="mx-auto mt-2 max-w-lg text-xs font-semibold text-slate-300 sm:text-sm">
                개인상 4부문(비주얼·보컬·예능·가성비) → 팀상 2부문(퍼포먼스·밸런스) → 피날레{' '}
                <strong className="text-amber-300">올해의 걸그룹 대상(DAESANG)</strong>까지, 실제
                시상식 무대에서 사회자에게 트로피를 수여받는 장면을 감상하세요!
              </p>
              {/* Local-Only Fancam Watch O / X Toggle on Ready Screen */}
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <div className="inline-flex items-center gap-2 rounded-2xl border border-pink-400/45 bg-slate-950/80 px-3.5 py-2 text-xs font-black text-slate-200">
                  <Film className="h-4 w-4 text-pink-400" />
                  <span>수상자 하이라이트 직캠 시청 (앱 내 재생)</span>
                  <div className="flex overflow-hidden rounded-lg border border-slate-700 bg-slate-900">
                    <button
                      type="button"
                      onClick={() => setWatchFancamPref(true)}
                      className={`px-2.5 py-1 text-xs font-black transition ${
                        watchFancam
                          ? 'bg-pink-500 text-white shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      O
                    </button>
                    <button
                      type="button"
                      onClick={() => setWatchFancamPref(false)}
                      className={`px-2.5 py-1 text-xs font-black transition ${
                        !watchFancam
                          ? 'bg-slate-600 text-white shadow'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      X
                    </button>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-3">
                <button
                  type="button"
                  onClick={startCeremony}
                  className="flex items-center gap-2 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-300 to-pink-400 px-8 py-3.5 text-sm font-black text-slate-950 shadow-[0_0_32px_rgba(251,191,36,0.45)] transition hover:scale-[1.03]"
                >
                  <Play className="h-4 w-4 fill-current" />
                  <span>🎬 공식 시상식 개막!</span>
                </button>
                <button
                  type="button"
                  onClick={finishCeremony}
                  className="rounded-2xl border border-slate-600 bg-slate-900/80 px-5 py-3.5 text-xs font-extrabold text-slate-300 hover:border-cyan-400 hover:text-white"
                >
                  ⏭️ 수상자 한눈에 바로 보기
                </button>
              </div>
            </div>
          )}

          {/* LIVE CEREMONY PRESENTATION (SUSPENSE -> WALK -> MC TROPHY HANDOFF!) */}
          {(phase === 'suspense' || phase === 'walk' || phase === 'handoff') && currentAward && (
            <div className="relative z-10 space-y-4">
              {/* Top Controls */}
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="rounded-full border border-amber-400/50 bg-black/50 px-3 py-1 font-black text-amber-300">
                  AWARD {currentIndex + 1} / {awards.length} ·{' '}
                  {currentAward.scope === 'individual'
                    ? '개인 부문'
                    : currentAward.scope === 'daesang'
                      ? '🏆 GRAND PRIZE 대상'
                      : '팀 부문'}
                </span>

                <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
                  {/* Local-only Fancam Watch O / X Toggle */}
                  <div className="inline-flex items-center gap-1 rounded-lg border border-pink-400/50 bg-black/55 px-2 py-0.5 text-[10px] font-black text-pink-200 sm:text-[11px]">
                    <Film className="h-3 w-3 text-pink-400" />
                    <span>직캠</span>
                    <button
                      type="button"
                      onClick={() => setWatchFancamPref(true)}
                      className={`rounded px-1.5 py-0.5 transition ${
                        watchFancam ? 'bg-pink-500 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      O
                    </button>
                    <button
                      type="button"
                      onClick={() => setWatchFancamPref(false)}
                      className={`rounded px-1.5 py-0.5 transition ${
                        !watchFancam ? 'bg-slate-600 text-white' : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      X
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => setAutoAdvance((v) => !v)}
                    className={`rounded-lg border px-2.5 py-1 text-[11px] font-bold ${
                      autoAdvance
                        ? 'border-cyan-400/60 bg-cyan-500/20 text-cyan-200'
                        : 'border-slate-600 bg-slate-900 text-slate-400'
                    }`}
                  >
                    자동 진행 {autoAdvance ? 'ON' : 'OFF'}
                  </button>
                  <button
                    type="button"
                    onClick={finishCeremony}
                    className="flex items-center gap-1 rounded-lg border border-slate-600 bg-black/50 px-2.5 py-1 text-[11px] font-bold text-slate-300 hover:border-amber-300 hover:text-amber-200"
                  >
                    <FastForward className="h-3 w-3" />
                    <span>결과표로 스킵</span>
                  </button>
                </div>
              </div>

              {/* Award Trophy + Category Title */}
              <div className="flex items-center justify-center gap-3">
                <AwardTrophySvg type={currentAward.trophyType} size={isDaesang ? 64 : 52} />
                <div className="text-left">
                  <div className="text-[11px] font-black tracking-[0.18em] text-amber-300">
                    {currentAward.subtitle}
                  </div>
                  <h3
                    className={`font-display tracking-wide ${
                      isDaesang
                        ? 'bg-gradient-to-r from-amber-200 via-yellow-400 to-pink-300 bg-clip-text text-2xl text-transparent sm:text-4xl'
                        : 'text-xl text-white sm:text-3xl'
                    }`}
                  >
                    {currentAward.title}
                  </h3>
                </div>
              </div>

              {/* ACTUAL 16-BIT PIXEL-ART AWARDS HALL STAGE WITH MC & RED CARPET! */}
              <div className="relative mx-auto h-[245px] w-full max-w-4xl overflow-hidden rounded-2xl border-2 border-amber-400/60 bg-black shadow-2xl sm:h-[350px]">
                {/* Backdrop SVG: Curtains, Golden Pillars, LED Wall, Red Carpet, Mic Podium */}
                <div className="absolute inset-0">
                  <PixelAwardsHallBackdrop
                    isDaesang={isDaesang}
                    awardTitle={currentAward.title}
                    showFlash={flashPulse}
                  />
                </div>

                {/* Dramatic Golden Spotlights */}
                <div className="pointer-events-none absolute -top-8 left-[22%] h-80 w-36 -rotate-12 bg-amber-300/20 blur-2xl" />
                <div className="pointer-events-none absolute -top-8 right-[22%] h-80 w-36 rotate-12 bg-pink-400/15 blur-2xl" />

                {/* Falling Golden Pixel Confetti on Handoff! */}
                {phase === 'handoff' && (
                  <div className="pointer-events-none absolute inset-x-0 top-0 z-30 flex justify-around overflow-hidden">
                    {['✨', '🟨', '🩷', '⭐', '🟨', '✨', '🩵', '⭐'].map((c, idx) => (
                      <span
                        key={idx}
                        className="anim-confetti text-sm"
                        style={{ animationDelay: `${idx * 170}ms` }}
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                )}

                {/* PIXEL AWARDS MC AT PODIUM (Left Side of Red Carpet!) */}
                <div className="absolute bottom-[22px] left-[22%] z-20 -translate-x-1/2 sm:bottom-[34px] sm:left-[26%]">
                  <PixelMcSprite
                    pose={
                      phase === 'suspense'
                        ? 'announce'
                        : phase === 'walk'
                          ? 'handoff'
                          : 'clap'
                    }
                    holdingTrophy={phase !== 'handoff'}
                    size={isMobile ? 'xs' : 'md'}
                    speechBubble={
                      phase === 'suspense'
                        ? isDaesang
                          ? '올해의 대상은...?!'
                          : '영예의 수상자는...!'
                        : phase === 'walk'
                          ? '축하합니다! 무대 위로!'
                          : '트로피 수여 완료!! 👏'
                    }
                  />
                </div>

                {/* WINNER PIXEL IDOL(S) WALKING ACROSS RED CARPET -> ACCEPTING TROPHY FROM MC! */}
                {(phase === 'walk' || phase === 'handoff') && (
                  <div
                    className="absolute bottom-[22px] z-20 flex items-end justify-center gap-0.5 transition-all duration-1000 ease-out sm:bottom-[34px] sm:gap-2"
                    style={{
                      left: phase === 'walk' ? '78%' : winnerSquad.length > 1 ? '62%' : '56%',
                      transform: 'translateX(-50%)'
                    }}
                  >
                    {winnerSquad.map((idol, idx) => (
                      <PixelIdolSprite
                        key={idol.id}
                        idol={idol}
                        liveMaster={liveMaster}
                        conceptId={
                          brandingMap[currentAward.winnerTeam?.id]?.conceptId || 'highteen'
                        }
                        mode={phase === 'walk' ? 'walk' : 'trophy'}
                        facing={phase === 'walk' ? 'left' : 'front'}
                        size={isMobile ? 'xs' : winnerSquad.length >= 6 ? 'sm' : 'md'}
                        speechBubble={
                          phase === 'handoff' && idx === 0
                            ? SPEECH_LINES[currentAward.id] || '감사합니다!! 🏆'
                            : ''
                        }
                      />
                    ))}
                  </div>
                )}

                {/* Bottom Audience Flash Dots */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 z-30 flex items-end justify-around bg-gradient-to-t from-black/95 to-transparent px-4 pt-3 pb-1">
                  {Array.from({ length: 14 }).map((_, i) => (
                    <div key={i} className="flex flex-col items-center">
                      {(phase === 'walk' || phase === 'handoff') &&
                        (i + (flashPulse ? 1 : 0)) % 3 === 0 && (
                          <div className="mb-1 h-2 w-2 rounded-full bg-white shadow-[0_0_10px_#ffffff]" />
                        )}
                      <div className="h-3 w-4 rounded-t-sm bg-slate-950 ring-1 ring-white/10" />
                    </div>
                  ))}
                </div>
              </div>

              {/* Revealed Winner Nameplate & Next Button */}
              {phase === 'suspense' ? (
                <div className="py-1 text-sm font-black text-amber-200 animate-pulse">
                  🥁 {isDaesang ? '대상 봉투 개봉 직전...' : '수상자 호명 직전...'}
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300/60 bg-slate-950/90 px-5 py-3 shadow-xl">
                  <div className="flex items-center gap-3">
                    {currentAward.winnerTeam && (
                      <AgencyLogo agency={currentAward.winnerTeam.agency} size={36} />
                    )}
                    <div className="text-left">
                      <div className="text-lg font-black text-white sm:text-xl">
                        {currentAward.scope === 'individual'
                          ? `${currentAward.winnerIdol?.group} ${currentAward.winnerIdol?.name}`
                          : brandingMap[currentAward.winnerTeam?.id]?.groupName ||
                            currentAward.winnerTeam?.name}
                      </div>
                      <div className="text-xs font-bold text-amber-300">
                        {currentAward.scope === 'individual'
                          ? `${currentAward.winnerTeam?.name} 소속 · ${currentAward.metric}`
                          : `${currentAward.winnerTeam?.name} · ${currentAward.metric}`}
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {currentAwardFancam &&
                    watchFancam &&
                    !activeFancam &&
                    fancamOpenedForIdxRef.current !== currentIndex ? (
                      <span className="inline-flex items-center gap-1.5 rounded-xl border border-pink-400/60 bg-pink-500/20 px-3 py-2 text-xs font-black text-pink-100 animate-pulse">
                        <Film className="h-3.5 w-3.5 text-pink-300" />
                        <span>하이라이트 직캠 자동 재생 중...</span>
                      </span>
                    ) : (
                      currentAwardFancam && (
                        <button
                          type="button"
                          onClick={() =>
                            openInAppFancam(currentAwardFancam, currentAward.title, true)
                          }
                          className="flex items-center gap-1.5 rounded-xl border border-pink-400/70 bg-pink-500/20 px-3.5 py-2.5 text-xs font-black text-pink-100 hover:bg-pink-500/35"
                        >
                          <Film className="h-3.5 w-3.5" />
                          <span>하이라이트 직캠</span>
                        </button>
                      )
                    )}

                    <button
                      type="button"
                      onClick={handleNext}
                      className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 px-5 py-2.5 text-xs font-black text-slate-950 shadow hover:brightness-110"
                    >
                      <span>
                        {currentIndex + 1 < awards.length
                          ? currentIndex + 2 === awards.length
                            ? '🏆 대망의 대상 발표!'
                            : '다음 부문 발표'
                          : '🎉 전체 수상자 명단 보기'}
                      </span>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ===================================================================
          POST-CEREMONY SIMPLIFIED AWARD SUMMARY (WITH TROPHY GRAPHICS!)
         =================================================================== */}
      {phase === 'summary' && (
        <div className="space-y-5 rounded-3xl border border-slate-700/80 bg-[#121727]/95 p-6 shadow-2xl">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-700/80 pb-4">
            <div className="flex items-center gap-2">
              <Sparkles className="h-5 w-5 text-amber-300" />
              <h2 className="text-xl font-black text-white">
                🏆 KOR 2026 공식 시상식 최종 수상자 명단
              </h2>
            </div>
            <button
              type="button"
              onClick={startCeremony}
              className="flex items-center gap-1.5 rounded-xl border border-amber-400/60 bg-amber-500/15 px-3.5 py-2 text-xs font-black text-amber-200 hover:bg-amber-500/25"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>시상식 연출 다시 보기</span>
            </button>
          </div>

          {/* GRAND PRIZE DAESANG BANNER */}
          {daesangAward && daesangAward.winnerTeam && (
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border-2 border-amber-300 bg-gradient-to-r from-amber-500/25 via-yellow-500/15 to-pink-500/20 p-5 shadow-[0_0_32px_rgba(251,191,36,0.2)]">
              <div className="flex items-center gap-4">
                <AwardTrophySvg type="daesang" size={68} />
                <div>
                  <div className="text-[11px] font-black tracking-[0.16em] text-amber-300">
                    GRAND PRIZE · 올해의 걸그룹 대상 (팀상)
                  </div>
                  <div className="mt-0.5 flex items-center gap-2 text-2xl font-black text-white">
                    <AgencyLogo agency={daesangAward.winnerTeam.agency} size={30} />
                    <span>
                      {brandingMap[daesangAward.winnerTeam.id]?.groupName ||
                        daesangAward.winnerTeam.name}
                    </span>
                  </div>
                  <div className="mt-1 text-xs font-bold text-amber-200">
                    {daesangAward.winnerTeam.name} · {daesangAward.metric}
                  </div>
                  {(() => {
                    const fc = resolveAwardFancam(daesangAward, liveMaster);
                    return fc ? (
                      <button
                        type="button"
                        onClick={() => openInAppFancam(fc, daesangAward.title, false)}
                        className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-pink-400/70 bg-pink-500/20 px-2.5 py-1 text-[11px] font-black text-pink-100 hover:bg-pink-500/35"
                      >
                        <Film className="h-3.5 w-3.5" />
                        <span>센터 {fc.idol.name} 하이라이트 직캠</span>
                      </button>
                    ) : null;
                  })()}
                </div>
              </div>

              <div className="flex flex-wrap items-end gap-1.5">
                {(daesangAward.winnerTeam.roster || []).slice(0, 5).map((id) => {
                  const m = IDOL_MAP[id];
                  return m ? (
                    <PixelIdolSprite
                      key={id}
                      idol={m}
                      liveMaster={liveMaster}
                      conceptId={brandingMap[daesangAward.winnerTeam.id]?.conceptId || 'highteen'}
                      mode="idle"
                      size="sm"
                    />
                  ) : null;
                })}
              </div>
            </div>
          )}

          {/* 4 INDIVIDUAL AWARDS (Compact 2x2 Graphic Cards on Mobile!) */}
          <div>
            <div className="mb-2 text-xs font-black tracking-wider text-cyan-300">
              ⭐ 개인 부문 수상자 (4개 부문)
            </div>
            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
              {individualAwards.map((aw) => (
                <div
                  key={aw.id}
                  className={`flex min-w-0 flex-col justify-between overflow-hidden rounded-2xl border bg-gradient-to-br ${aw.accent} p-2.5 shadow sm:p-3.5`}
                >
                  <div className="flex items-center gap-2">
                    <AwardTrophySvg type={aw.trophyType} size={isMobile ? 30 : 42} />
                    <div className="min-w-0">
                      <div className="truncate text-xs font-black text-white sm:text-sm">{aw.title}</div>
                      <div className="text-[9px] font-bold text-slate-300 sm:text-[10px]">개인상</div>
                    </div>
                  </div>

                  {aw.winnerIdol && (
                    <div className="mt-2 flex flex-col gap-1.5 rounded-xl bg-slate-950/75 px-2 py-1.5 sm:mt-3 sm:px-2.5 sm:py-2">
                      <div className="flex items-center gap-1.5 sm:gap-2">
                        <PixelIdolSprite
                          idol={aw.winnerIdol}
                          liveMaster={liveMaster}
                          conceptId={brandingMap[aw.winnerTeam?.id]?.conceptId || 'highteen'}
                          mode="idle"
                          size={isMobile ? 'xs' : 'sm'}
                          showName={false}
                        />
                        <div className="min-w-0">
                          <div className="truncate text-xs font-black text-white sm:text-sm">
                            {aw.winnerIdol.name}
                          </div>
                          <div className="truncate text-[9px] font-bold text-cyan-300 sm:text-[10px]">
                            {aw.winnerIdol.group}
                          </div>
                          <div className="truncate text-[9px] font-extrabold text-amber-200 sm:text-[10px]">
                            {aw.metric}
                          </div>
                        </div>
                      </div>
                      {(() => {
                        const fc = resolveAwardFancam(aw, liveMaster);
                        return fc ? (
                          <button
                            type="button"
                            onClick={() => openInAppFancam(fc, aw.title, false)}
                            className="flex w-full items-center justify-center gap-1 rounded-lg border border-pink-400/50 bg-pink-500/15 py-1 text-[10px] font-black text-pink-200 hover:bg-pink-500/30"
                          >
                            <Film className="h-3 w-3" />
                            <span>하이라이트 직캠</span>
                          </button>
                        ) : null;
                      })()}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* 2 TEAM AWARDS (Compact Graphic Cards) */}
          <div>
            <div className="mb-2.5 text-xs font-black tracking-wider text-pink-300">
              🔥 팀 부문 수상 구단 (2개 부문)
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {teamAwards.map((aw) => (
                <div
                  key={aw.id}
                  className={`flex items-center justify-between gap-3 rounded-2xl border bg-gradient-to-br ${aw.accent} p-4 shadow`}
                >
                  <div className="flex items-center gap-3">
                    <AwardTrophySvg type={aw.trophyType} size={48} />
                    <div className="min-w-0">
                      <div className="text-sm font-black text-white">{aw.title}</div>
                      {aw.winnerTeam && (
                        <>
                          <div className="mt-1 flex items-center gap-1.5 text-base font-black text-amber-200">
                            <AgencyLogo agency={aw.winnerTeam.agency} size={22} />
                            <span>
                              {brandingMap[aw.winnerTeam.id]?.groupName || aw.winnerTeam.name}
                            </span>
                          </div>
                          <div className="text-[11px] font-bold text-slate-300">
                            {aw.winnerTeam.name} · {aw.metric}
                          </div>
                        </>
                      )}
                    </div>
                  </div>
                  {(() => {
                    const fc = resolveAwardFancam(aw, liveMaster);
                    return fc ? (
                      <button
                        type="button"
                        onClick={() => openInAppFancam(fc, aw.title, false)}
                        className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-xl border border-pink-400/60 bg-pink-500/20 px-2.5 py-1.5 text-[11px] font-black text-pink-100 hover:bg-pink-500/35"
                      >
                        <Film className="h-3.5 w-3.5" />
                        <span>직캠</span>
                      </button>
                    ) : null;
                  })()}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* ===================================================================
          IN-APP WINNER HIGHLIGHT FANCAM MODAL (Persistent YT.Player · 0-Click Autoplay!)
          Ceremony stays 100% PAUSED while watching!
         =================================================================== */}
      <div
        className={
          activeFancam
            ? 'fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-3 backdrop-blur-md sm:p-6'
            : 'pointer-events-none fixed -left-[9999px] -top-[9999px] h-[180px] w-[320px] opacity-0'
        }
        aria-hidden={!activeFancam}
        onClick={() => activeFancam && closeFancam(activeFancam.fromLiveCeremony)}
      >
        <div
          className="w-full max-w-2xl overflow-hidden rounded-3xl border-2 border-pink-400/80 bg-[#0f1426] shadow-[0_24px_80px_rgba(0,0,0,0.95)]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Modal Header */}
          {activeFancam && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-800 bg-[#141b30] px-4 py-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-[10px] font-black tracking-wider text-amber-300 sm:text-[11px]">
                  <Film className="h-3.5 w-3.5 text-pink-400" />
                  <span>🏆 {activeFancam.awardTitle} · 수상자 하이라이트 직캠</span>
                </div>
                <div className="mt-0.5 truncate text-sm font-black text-white sm:text-base">
                  {activeFancam.idol.group} {activeFancam.idol.name}{' '}
                  <span className="text-xs font-bold text-pink-300">
                    '{activeFancam.idol.song}'
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-1.5">
                {activeFancam.fromLiveCeremony && (
                  <button
                    type="button"
                    onClick={() => {
                      setWatchFancamPref(false);
                      closeFancam(true);
                    }}
                    className="whitespace-nowrap rounded-lg border border-slate-600 bg-slate-900 px-2.5 py-1.5 text-[10px] font-black text-slate-300 hover:border-rose-400 hover:text-rose-200 sm:text-[11px]"
                    title="이후 상부터 직캠 자동시청 끄기"
                  >
                    직캠 끄기 (X)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => closeFancam(activeFancam.fromLiveCeremony)}
                  className="flex h-8 w-8 items-center justify-center rounded-xl border border-slate-700 bg-slate-900 text-slate-300 hover:border-pink-400 hover:text-white"
                  aria-label="직캠 닫기"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {/* Persistent 16:9 YouTube IFrame API Player (Autoplays with 0 clicks!) */}
          <div className="relative aspect-video w-full bg-black">
            <div ref={ytHostRef} className="h-full w-full" />

            {/* Loading shimmer only before playback starts */}
            {activeFancam && fancamPlayState === 'loading' && (
              <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/55">
                <div className="h-7 w-7 animate-spin rounded-full border-2 border-pink-400 border-t-transparent" />
                <span className="text-xs font-black text-pink-200">
                  🎬 하이라이트 직캠 자동 재생 중...
                </span>
              </div>
            )}

            {/* 1-Tap Unmute Pill ONLY if mobile Safari forced muted autoplay */}
            {activeFancam && autoMutedFallback && fancamPlayState !== 'error' && (
              <button
                type="button"
                onClick={handleUnmuteFancam}
                className="absolute bottom-3 left-3 z-20 flex items-center gap-1.5 rounded-full border-2 border-amber-300 bg-slate-950/90 px-3.5 py-2 text-xs font-black text-amber-200 shadow-[0_0_24px_rgba(251,191,36,0.55)] transition hover:scale-105"
              >
                <VolumeX className="h-4 w-4 text-rose-400" />
                <span>음소거 자동재생 중 · 탭해서 소리 켜기</span>
                <Volume2 className="h-4 w-4 text-amber-300" />
              </button>
            )}

            {/* Friendly Fallback if uploader disabled embedding */}
            {activeFancam && fancamPlayState === 'error' && (
              <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#0f1426]/95 p-6 text-center">
                <Film className="h-8 w-8 text-pink-400" />
                <div className="text-sm font-black text-white">
                  이 직캠은 업로더 설정으로 앱 내 재생이 제한된 영상입니다.
                </div>
                <button
                  type="button"
                  onClick={() => closeFancam(activeFancam.fromLiveCeremony)}
                  className="rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 px-5 py-2 text-xs font-black text-slate-950 shadow"
                >
                  {activeFancam.fromLiveCeremony ? '다음 상 발표로 이동 →' : '닫기'}
                </button>
              </div>
            )}
          </div>

          {/* Footer Controls — Highlight Timer & Next Award Action */}
          {activeFancam && (
            <div className="flex flex-wrap items-center justify-between gap-2 bg-[#141b30] px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
                {keepWatchingFull ? (
                  <span className="text-cyan-300">🎬 전체 직캠 감상 중 · 시상식 일시정지</span>
                ) : fancamPlayState === 'loading' ? (
                  <span className="text-pink-200">⚡ 하이라이트 구간 연결 중...</span>
                ) : fancamCountdown > 0 ? (
                  <span>
                    ⏱️ 하이라이트 자동 재생 중{' '}
                    <strong className="font-mono text-amber-300">{fancamCountdown}초</strong>{' '}
                    <span className="text-slate-400">(시청 중 상 안 넘어감)</span>
                  </span>
                ) : (
                  <span className="font-black text-emerald-300">
                    ✨ 15초 하이라이트 감상 완료!
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                {!keepWatchingFull && fancamPlayState !== 'error' && (
                  <button
                    type="button"
                    onClick={handleKeepWatchingFull}
                    className="whitespace-nowrap rounded-xl border border-slate-600 bg-slate-900 px-3 py-1.5 text-[11px] font-black text-slate-200 hover:border-cyan-400 hover:text-cyan-200"
                  >
                    계속 보기
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => closeFancam(activeFancam.fromLiveCeremony)}
                  className="flex items-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-amber-400 to-pink-400 px-4 py-1.5 text-xs font-black text-slate-950 shadow hover:brightness-110"
                >
                  <span>
                    {activeFancam.fromLiveCeremony ? '닫고 다음 상 발표 →' : '닫기'}
                  </span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
