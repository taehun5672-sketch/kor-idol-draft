import React, { useEffect, useMemo, useState } from 'react';
import { Search, Star } from 'lucide-react';
import { GEN_LABELS } from '../data/idols';
import { AgencyLogo, getAgencyMeta } from '../data/agencyLogos';

/**
 * Extract 11-char YouTube Video ID from URL or raw ID
 */
export function extractYoutubeId(input) {
  if (!input || typeof input !== 'string') return '';
  const trimmed = input.trim();
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  if (trimmed.startsWith('yt:')) {
    const raw = trimmed.slice(3).trim();
    return /^[a-zA-Z0-9_-]{11}$/.test(raw) ? raw : '';
  }
  const patterns = [
    /[?&]v=([a-zA-Z0-9_-]{11})/,
    /youtu\.be\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/shorts\/([a-zA-Z0-9_-]{11})/,
    /youtube\.com\/embed\/([a-zA-Z0-9_-]{11})/,
    /i\.ytimg\.com\/vi\/([a-zA-Z0-9_-]{11})/
  ];
  for (const re of patterns) {
    const m = trimmed.match(re);
    if (m) return m[1];
  }
  return '';
}

/**
 * Resolve stored photo value into { kind: 'youtube'|'image'|'none', youtubeId, src }
 */
export function resolvePhotoSource(idol, liveMaster) {
  const custom = liveMaster?.photos?.[idol?.id];
  if (custom && typeof custom === 'string' && custom.trim()) {
    const ytId = extractYoutubeId(custom);
    if (ytId) {
      return { kind: 'youtube', youtubeId: ytId, src: `https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg` };
    }
    return { kind: 'image', youtubeId: '', src: custom.trim() };
  }
  if (idol?.defaultYoutubeId) {
    const ytId = extractYoutubeId(idol.defaultYoutubeId);
    if (ytId) {
      return { kind: 'youtube', youtubeId: ytId, src: `https://i.ytimg.com/vi/${ytId}/maxresdefault.jpg` };
    }
    if (/^(https?:\/\/|\/)/i.test(idol.defaultYoutubeId)) {
      return { kind: 'image', youtubeId: '', src: idol.defaultYoutubeId };
    }
  }
  return { kind: 'none', youtubeId: '', src: '' };
}

const GEN_BADGE_STYLES = {
  2: 'bg-amber-500/90 text-slate-950 border-amber-200/80',
  3: 'bg-pink-500/90 text-white border-pink-200/80',
  4: 'bg-cyan-400/90 text-slate-950 border-cyan-100/80',
  5: 'bg-violet-500/90 text-white border-violet-200/80'
};

const GEN_BG_GRADIENTS = {
  2: 'from-amber-950 via-slate-900 to-rose-950',
  3: 'from-pink-950 via-slate-900 to-purple-950',
  4: 'from-cyan-950 via-slate-900 to-indigo-950',
  5: 'from-violet-950 via-slate-900 to-fuchsia-950'
};

/**
 * High-contrast 16:9 PhotoCard Component
 * - Auto fallback from maxresdefault.jpg -> mqdefault.jpg when 120x90 placeholder detected
 * - Left-edge hugged typography (left-0.5 pl-1) with songOnly vs full layout
 * - Broadcast-subtitle paint-order stroke fill (no opaque black box)
 */
export default function PhotoCard({
  idol,
  liveMaster,
  onInspect,
  onClick,
  selected = false,
  disabled = false,
  draftedBy = null,
  roleBadge = null,
  priceTag = null,
  showOvr = true,
  compact = false,
  posterMode = false,
  wishlisted = false,
  onToggleWishlist = null,
  className = ''
}) {
  const source = useMemo(() => resolvePhotoSource(idol, liveMaster), [idol, liveMaster]);
  const [imgSrc, setImgSrc] = useState(source.src);
  const [imgFailed, setImgFailed] = useState(false);
  const [autoTone, setAutoTone] = useState('dark');

  useEffect(() => {
    setImgSrc(source.src);
    setImgFailed(false);
    setAutoTone('dark');
  }, [source.src]);

  // Text mode: 'songOnly' | 'full'
  const explicitMode = liveMaster?.textModes?.[idol?.id];
  const isSongOnly = useMemo(() => {
    if (explicitMode === 'songOnly') return true;
    if (explicitMode === 'full') return false;
    // Default behavior: only use songOnly automatically when a YouTube fancam photo exists AND idol.hasPrintedName is true
    if (source.kind === 'youtube' && !imgFailed) {
      return Boolean(idol?.hasPrintedName);
    }
    return false;
  }, [explicitMode, source.kind, imgFailed, idol?.hasPrintedName]);

  // Contrast theme: 'auto' | 'dark' | 'light' | 'gen'
  const themeSetting = liveMaster?.textThemes?.[idol?.id] || 'auto';
  const effectiveTheme = themeSetting === 'auto' ? autoTone : themeSetting;

  const handleImgLoad = (e) => {
    const img = e.currentTarget;
    // Detect YouTube 120x90 gray placeholder -> switch immediately to mqdefault.jpg (16:9, no black bars)
    if (
      source.kind === 'youtube' &&
      imgSrc.includes('maxresdefault.jpg') &&
      img.naturalWidth === 120 &&
      img.naturalHeight === 90
    ) {
      setImgSrc(`https://i.ytimg.com/vi/${source.youtubeId}/mqdefault.jpg`);
      return;
    }

    // Attempt bottom-left brightness sampling when auto contrast is enabled (works on dataURL / CORS images)
    if (themeSetting === 'auto') {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = 24;
        canvas.height = 14;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });
        if (ctx) {
          ctx.drawImage(img, 0, 0, 24, 14);
          // Sample left-bottom area (x: 0..10, y: 5..14)
          const data = ctx.getImageData(0, 5, 10, 9).data;
          let lumSum = 0;
          const pixels = data.length / 4;
          for (let i = 0; i < data.length; i += 4) {
            lumSum += 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
          }
          const avgLum = pixels ? lumSum / pixels : 60;
          setAutoTone(avgLum > 168 ? 'light' : 'dark');
        }
      } catch {
        // Cross-origin YouTube thumbnail: keep crisp dark-stage broadcast subtitle contrast
        setAutoTone('dark');
      }
    }
  };

  const handleImgError = () => {
    if (source.kind === 'youtube' && imgSrc.includes('maxresdefault.jpg')) {
      setImgSrc(`https://i.ytimg.com/vi/${source.youtubeId}/mqdefault.jpg`);
      return;
    }
    // If a custom liveMaster URL failed, fall back to built-in defaultYoutubeId / local /photos/
    if (
      liveMaster?.photos?.[idol?.id] &&
      idol?.defaultYoutubeId &&
      imgSrc !== idol.defaultYoutubeId
    ) {
      const defYt = extractYoutubeId(idol.defaultYoutubeId);
      if (defYt) {
        setImgSrc(`https://i.ytimg.com/vi/${defYt}/maxresdefault.jpg`);
        return;
      }
      if (/^(https?:\/\/|\/)/i.test(idol.defaultYoutubeId)) {
        setImgSrc(idol.defaultYoutubeId);
        return;
      }
    }
    setImgFailed(true);
  };

  const agencyMeta = getAgencyMeta(idol.agency);
  const hasRealImage = source.kind !== 'none' && !imgFailed && Boolean(imgSrc);

  // Song-only vertical offset (% from bottom) matched to channel's printed label height
  const songBottomPct = liveMaster?.songBottoms?.[idol?.id] ?? idol?.songBottom ?? 42;
  const effectivePhotoPos = liveMaster?.photoPositions?.[idol?.id] ?? idol?.photoPos ?? '';

  // Subtitle classes by theme
  const groupClass =
    effectiveTheme === 'light'
      ? 'subtitle-light-bg-sm'
      : effectiveTheme === 'gen'
        ? `subtitle-gen-${idol.gen}`
        : 'subtitle-dark-stage-sm';

  const songClass =
    effectiveTheme === 'light'
      ? 'subtitle-light-bg-song'
      : effectiveTheme === 'gen'
        ? `subtitle-gen-${idol.gen}`
        : 'subtitle-dark-stage-song';

  const nameClass =
    effectiveTheme === 'light'
      ? 'subtitle-light-bg'
      : effectiveTheme === 'gen'
        ? `subtitle-gen-${idol.gen}`
        : 'subtitle-dark-stage';

  return (
    <div
      onClick={() => !disabled && onClick && onClick(idol)}
      role={onClick ? 'button' : undefined}
      tabIndex={onClick && !disabled ? 0 : undefined}
      onKeyDown={(e) => {
        if ((e.key === 'Enter' || e.key === ' ') && !disabled && onClick) {
          e.preventDefault();
          onClick(idol);
        }
      }}
      className={`card-perf group relative aspect-video w-full overflow-hidden rounded-xl border-2 transition-colors duration-150 select-none ${
        selected
          ? 'border-cyan-300 ring-2 ring-cyan-400/70 shadow-[0_0_24px_rgba(34,211,238,0.45)]'
          : disabled
            ? 'border-slate-800/80 opacity-45 grayscale-[0.45] cursor-not-allowed'
            : 'border-slate-700/90 hover:border-cyan-400/80 hover:shadow-[0_0_18px_rgba(34,211,238,0.28)] cursor-pointer'
      } bg-[#101626] ${className}`}
    >
      {/* Background Image or High-Contrast Stage Placeholder */}
      {hasRealImage ? (
        effectivePhotoPos === 'contain-blur' ? (
          <div className="relative h-full w-full overflow-hidden bg-slate-950">
            <img
              src={imgSrc}
              alt=""
              aria-hidden="true"
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover blur-xl brightness-75 saturate-125"
              draggable={false}
            />
            <img
              src={imgSrc}
              alt={`${idol.group} ${idol.name}`}
              loading="lazy"
              decoding="async"
              referrerPolicy="no-referrer"
              onLoad={handleImgLoad}
              onError={handleImgError}
              className="relative z-[1] h-full w-full object-contain object-center"
              draggable={false}
            />
          </div>
        ) : (
          <img
            src={imgSrc}
            alt={`${idol.group} ${idol.name}`}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            onLoad={handleImgLoad}
            onError={handleImgError}
            style={{
              objectPosition:
                effectivePhotoPos || (source.kind === 'image' ? '50% 18%' : '50% 50%')
            }}
            className="h-full w-full object-cover"
            draggable={false}
          />
        )
      ) : (
        <div
          className={`relative flex h-full w-full items-center justify-end bg-gradient-to-br ${
            GEN_BG_GRADIENTS[idol.gen] || GEN_BG_GRADIENTS[4]
          } pr-3`}
        >
          {/* Decorative stage spotlight rings */}
          <div
            className="pointer-events-none absolute -right-6 -bottom-8 h-32 w-32 rounded-full opacity-25 blur-xl"
            style={{ backgroundColor: agencyMeta.primary }}
          />
          <div
            className="pointer-events-none absolute left-1/3 top-0 h-24 w-24 rounded-full opacity-15 blur-xl"
            style={{ backgroundColor: agencyMeta.secondary }}
          />
          <div className="flex flex-col items-end gap-1 opacity-85">
            <AgencyLogo agency={idol.agency} size={compact ? 30 : 40} />
            <span className="rounded bg-black/45 px-1.5 py-0.5 text-[10px] font-bold tracking-wider text-slate-300">
              {idol.agency}
            </span>
          </div>
        </div>
      )}

      {/* Top-Left: Inspect Magnifier + Optional Wishlist Star Button (Hidden in Poster Mode for clean artwork!) */}
      {!posterMode && (onInspect || onToggleWishlist) && (
        <div className="absolute left-1 top-1 z-20 flex items-center gap-1 sm:left-1.5 sm:top-1.5">
          {onInspect && (
            <button
              type="button"
              title={`${idol.name} 상세 스탯 보기`}
              onClick={(e) => {
                e.stopPropagation();
                onInspect(idol);
              }}
              className="flex h-6 w-6 items-center justify-center rounded-md border border-white/30 bg-slate-950/75 text-white shadow-md backdrop-blur-sm transition hover:border-cyan-300 hover:bg-cyan-500/80 hover:text-slate-950 sm:h-7 sm:w-7 sm:rounded-lg"
            >
              <Search className="h-3 w-3 stroke-[2.6] sm:h-3.5 sm:w-3.5" />
            </button>
          )}
          {onToggleWishlist && !draftedBy && (
            <button
              type="button"
              title={wishlisted ? '위시리스트에서 제거' : '위시리스트(⭐) 찜하기'}
              onClick={(e) => {
                e.stopPropagation();
                onToggleWishlist(idol.id);
              }}
              className={`flex h-6 w-6 items-center justify-center rounded-md border shadow-md backdrop-blur-sm transition sm:h-7 sm:w-7 sm:rounded-lg ${
                wishlisted
                  ? 'border-amber-300 bg-amber-400 text-slate-950'
                  : 'border-white/30 bg-slate-950/75 text-slate-200 hover:border-amber-300 hover:text-amber-300'
              }`}
            >
              <Star className={`h-3 w-3 sm:h-3.5 sm:w-3.5 ${wishlisted ? 'fill-current' : ''}`} />
            </button>
          )}
        </div>
      )}

      {/* Top-Right: Generation Badge + Optional OVR */}
      <div className="pointer-events-none absolute right-1 top-1 z-20 flex items-center gap-0.5 sm:right-1.5 sm:top-1.5 sm:gap-1">
        {showOvr && (
          <span className="whitespace-nowrap rounded border border-white/25 bg-slate-950/85 px-1 py-0.5 text-[9px] font-black tracking-tight text-amber-300 shadow sm:rounded-md sm:px-1.5 sm:text-[10px]">
            {idol.ovr}
          </span>
        )}
        <span
          className={`whitespace-nowrap rounded border px-1 py-0.5 text-[9px] font-extrabold tracking-tight shadow sm:rounded-md sm:px-1.5 sm:text-[10px] ${
            GEN_BADGE_STYLES[idol.gen] || GEN_BADGE_STYLES[4]
          }`}
        >
          <span className="sm:hidden">{idol.gen}G</span>
          <span className="hidden sm:inline">{GEN_LABELS[idol.gen] || `${idol.gen}th Gen.`}</span>
        </span>
      </div>

      {/* Optional Auto-Assigned Role Badge (Result Poster) */}
      {roleBadge && (
        <div
          className={`pointer-events-none absolute right-1 bottom-1 z-20 whitespace-nowrap rounded-md bg-gradient-to-r ${roleBadge.color} px-1.5 py-0.5 text-[9px] font-black tracking-tight text-white shadow-lg ring-1 ring-white/40 sm:right-1.5 sm:bottom-1.5 sm:px-2 sm:text-[10px]`}
        >
          {roleBadge.role}
        </div>
      )}

      {/* Optional Auction Price Tag */}
      {priceTag !== null && priceTag !== undefined && (
        <div className="pointer-events-none absolute right-1.5 bottom-1.5 z-20 rounded-md border border-amber-300/60 bg-slate-950/85 px-1.5 py-0.5 text-[10px] font-black text-amber-300 shadow">
          {priceTag}P
        </div>
      )}

      {/* ===================================================================
          LEFT-EDGE BROADCAST SUBTITLE TEXT PLACEMENT (left-0.5 pl-1)
          Rule 1 (songOnly): Only `'노래 제목'` sitting right above printed label (songBottomPct)
          Rule 2 (full): Compact vertical stack on left edge (group / 'song' / name)
          Auto-wraps to 2 lines (max-w-[36%]) so text NEVER overlaps the face!
         =================================================================== */}
      {isSongOnly ? (
        <div
          className="pointer-events-none absolute left-0.5 z-10 max-w-[38%] pl-1"
          style={{ bottom: `${songBottomPct}%` }}
        >
          <div
            className={`break-keep whitespace-normal font-extrabold leading-[1.14] tracking-tight line-clamp-2 ${
              compact ? 'text-[10.5px]' : 'text-[12.5px] sm:text-[13.5px]'
            } ${songClass}`}
          >
            &apos;{idol.song}&apos;
          </div>
        </div>
      ) : (
        <div
          className="pointer-events-none absolute left-0.5 z-10 flex max-w-[38%] flex-col items-start gap-0.5 pl-1"
          style={{ bottom: idol?.fullBottom ? `${idol.fullBottom}%` : '6px' }}
        >
          <div
            className={`max-w-full truncate font-extrabold leading-none tracking-tight ${
              compact ? 'text-[9.5px]' : 'text-[11px]'
            } ${groupClass}`}
          >
            {idol.group}
          </div>
          <div
            className={`break-keep whitespace-normal font-extrabold leading-[1.12] tracking-tight line-clamp-2 ${
              compact ? 'text-[9.5px]' : 'text-[11px]'
            } ${songClass}`}
          >
            &apos;{idol.song}&apos;
          </div>
          <div
            className={`max-w-full truncate font-black leading-none tracking-tight ${
              compact ? 'text-[13.5px]' : 'text-[16px] sm:text-[18px]'
            } ${nameClass}`}
          >
            {idol.name}
          </div>
        </div>
      )}

      {/* Drafted Overlay Stamp */}
      {draftedBy && (
        <div className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-slate-950/60 backdrop-blur-[1px]">
          <div className="flex items-center gap-1.5 rounded-lg border border-rose-400/70 bg-slate-950/90 px-2.5 py-1 shadow-xl">
            <AgencyLogo agency={draftedBy.agency} size={18} />
            <span className="max-w-[110px] truncate text-xs font-black text-rose-200">
              {draftedBy.name}
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
