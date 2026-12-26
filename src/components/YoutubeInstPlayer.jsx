import React, { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { sound } from '../utils/sound';

// Singleton YouTube IFrame API loader (exported for shared use with AwardsCeremony fancam player)
let ytApiPromise = null;
export function loadYoutubeIframeApi() {
  if (typeof window === 'undefined') return Promise.reject(new Error('no window'));
  if (window.YT && window.YT.Player) return Promise.resolve(window.YT);
  if (ytApiPromise) return ytApiPromise;

  ytApiPromise = new Promise((resolve, reject) => {
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      if (typeof prevCallback === 'function') prevCallback();
      resolve(window.YT);
    };
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    if (!existing) {
      const tag = document.createElement('script');
      tag.src = 'https://www.youtube.com/iframe_api';
      tag.async = true;
      tag.onerror = () => reject(new Error('YouTube API failed to load'));
      document.head.appendChild(tag);
    }
    setTimeout(() => {
      if (window.YT && window.YT.Player) resolve(window.YT);
    }, 4500);
  });
  return ytApiPromise;
}

/**
 * Reliable YouTube K-POP Official Instrumental Audio Player (iOS Safari 1-Tap Optimized!)
 * - Pre-initializes YT.Player immediately when `preloadId` is provided so it is ALREADY ready
 *   before the user's 1st tap!
 * - Exposes imperative `playNow(ytId, startSec, rate)` and `stopNow()` via ref so callers can
 *   invoke `loadVideoById` + `playVideo` SYNCHRONOUSLY inside `onClick` (required by iPhone Safari
 *   for 1-tap unmuted playback!).
 * - Syncs `playbackRate` (1x / 2x) and Dual Volume Mixer in real time.
 * - Automatically falls back to Web Audio synth via `onFallbackNeeded` if YouTube embed fails.
 */
const YoutubeInstPlayer = forwardRef(function YoutubeInstPlayer(
  {
    youtubeId = '',
    preloadId = '',
    startSec = 42,
    playing = false,
    playbackRate = 1,
    muted = false,
    onFallbackNeeded,
    onStatusChange
  },
  ref
) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const readyRef = useRef(false);
  const creatingRef = useRef(false);
  const lastVideoRef = useRef('');
  const lastSyncCmdRef = useRef({ ytId: '', ts: 0 });
  const pendingPlayRef = useRef(null);
  const fallbackCalledRef = useRef(false);
  const watchdogRef = useRef(null);

  const [instVol, setInstVol] = useState(() => sound.instVolume);
  const [globalMuted, setGlobalMuted] = useState(() => sound.muted);

  useEffect(() => {
    return sound.subscribe((s) => {
      setInstVol(s.instVolume);
      setGlobalMuted(s.muted);
    });
  }, []);

  const effectiveMuted = muted || globalMuted || instVol <= 0.005;
  const effectiveVolPct = Math.round(instVol * 100);

  const propsRef = useRef({
    youtubeId,
    preloadId,
    startSec,
    playing,
    playbackRate,
    effectiveMuted,
    effectiveVolPct,
    onFallbackNeeded,
    onStatusChange
  });
  propsRef.current = {
    youtubeId,
    preloadId,
    startSec,
    playing,
    playbackRate,
    effectiveMuted,
    effectiveVolPct,
    onFallbackNeeded,
    onStatusChange
  };

  const clearWatchdog = () => {
    if (watchdogRef.current) {
      clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
  };

  const armPlaybackWatchdog = (ytId, sec = 42) => {
    clearWatchdog();
    watchdogRef.current = setTimeout(() => {
      const p = playerRef.current;
      if (!p || !readyRef.current || !propsRef.current.playing) return;
      if (lastVideoRef.current !== ytId) return;
      try {
        // Guard against YouTube playing a stale preloaded video ID instead of the requested song!
        const loadedId = p.getVideoData?.()?.video_id;
        if (loadedId && loadedId !== ytId) {
          p.loadVideoById?.({ videoId: ytId, startSeconds: sec || 42 });
          return;
        }
        const st = p.getPlayerState?.();
        if (st === 1 || st === 3) return; // Playing or buffering smoothly!
        // Retry load/play once if stalled
        p.loadVideoById?.({ videoId: ytId, startSeconds: sec || 42 });
        watchdogRef.current = setTimeout(() => {
          if (!propsRef.current.playing || lastVideoRef.current !== ytId) return;
          try {
            const st2 = p.getPlayerState?.();
            if (st2 !== 1 && st2 !== 3 && !fallbackCalledRef.current) {
              fallbackCalledRef.current = true;
              propsRef.current.onStatusChange?.('fallback');
              propsRef.current.onFallbackNeeded?.();
            }
          } catch {
            // ignore
          }
        }, 2000);
      } catch {
        // ignore
      }
    }, 3000);
  };

  const executePlayOnPlayer = (p, ytId, sec, rate) => {
    if (!p || !ytId) return;
    const { effectiveMuted: isM, effectiveVolPct: volPct } = propsRef.current;
    try {
      fallbackCalledRef.current = false;
      if (isM) {
        p.mute?.();
        p.setVolume?.(0);
      } else {
        p.unMute?.();
        p.setVolume?.(volPct);
      }

      const currentLoadedId = p.getVideoData?.()?.video_id || lastVideoRef.current;
      lastVideoRef.current = ytId;

      if (currentLoadedId === ytId) {
        // Same video already loaded -> seek cleanly and play
        p.seekTo?.(sec || 42, true);
        p.setPlaybackRate?.(rate || 1);
        p.playVideo?.();
      } else {
        // Different video -> call ONLY loadVideoById (never follow with immediate playVideo(),
        // which on Safari/iOS can accidentally resume the PREVIOUS/preloaded song!)
        p.loadVideoById?.({
          videoId: ytId,
          startSeconds: sec || 42
        });
        p.setPlaybackRate?.(rate || 1);
      }

      propsRef.current.onStatusChange?.('playing');
      armPlaybackWatchdog(ytId, sec || 42);
    } catch {
      // ignore
    }
  };

  // Expose synchronous imperative controls so iPhone Safari honors the 1st tap user gesture!
  useImperativeHandle(ref, () => ({
    playNow(ytId, sec = 42, rate = 1) {
      if (!ytId) return;
      lastSyncCmdRef.current = { ytId, ts: Date.now() };
      if (playerRef.current && readyRef.current) {
        pendingPlayRef.current = null;
        executePlayOnPlayer(playerRef.current, ytId, sec, rate);
      } else {
        // Player still warming up -> queue to start the exact millisecond onReady fires
        pendingPlayRef.current = { ytId, sec, rate };
      }
    },
    stopNow() {
      clearWatchdog();
      pendingPlayRef.current = null;
      lastSyncCmdRef.current = { ytId: '', ts: 0 };
      if (playerRef.current && readyRef.current) {
        try {
          playerRef.current.pauseVideo?.();
        } catch {
          // ignore
        }
      }
    }
  }));

  const bootVideoId = youtubeId || preloadId;

  // Pre-initialize YT.Player IMMEDIATELY once any bootVideoId exists (even before playing=true!)
  useEffect(() => {
    if (!bootVideoId) return undefined;
    if (playerRef.current || creatingRef.current) return undefined;
    let cancelled = false;
    creatingRef.current = true;

    loadYoutubeIframeApi()
      .then((YT) => {
        if (cancelled || !hostRef.current) {
          creatingRef.current = false;
          return;
        }
        if (playerRef.current) {
          creatingRef.current = false;
          return;
        }

        const mountNode = document.createElement('div');
        hostRef.current.innerHTML = '';
        hostRef.current.appendChild(mountNode);

        const initialId = propsRef.current.youtubeId || propsRef.current.preloadId || bootVideoId;
        const shouldAutoplayNow = Boolean(propsRef.current.playing || pendingPlayRef.current);

        playerRef.current = new YT.Player(mountNode, {
          width: '200',
          height: '120',
          videoId: initialId,
          playerVars: {
            autoplay: shouldAutoplayNow ? 1 : 0,
            controls: 0,
            disablekb: 1,
            fs: 0,
            modestbranding: 1,
            rel: 0,
            playsinline: 1,
            enablejsapi: 1,
            start: propsRef.current.startSec || 42,
            origin: window.location.origin
          },
          events: {
            onReady: (e) => {
              creatingRef.current = false;
              if (cancelled) return;
              readyRef.current = true;

              const queued = pendingPlayRef.current;
              pendingPlayRef.current = null;

              if (queued?.ytId) {
                executePlayOnPlayer(e.target, queued.ytId, queued.sec, queued.rate);
                return;
              }

              if (propsRef.current.playing && propsRef.current.youtubeId) {
                executePlayOnPlayer(
                  e.target,
                  propsRef.current.youtubeId,
                  propsRef.current.startSec || 42,
                  propsRef.current.playbackRate || 1
                );
              } else {
                // Silent pre-warm: pause cleanly so it's 100% ready for instant 1-tap playback!
                lastVideoRef.current = initialId;
                try {
                  e.target.pauseVideo?.();
                } catch {
                  // ignore
                }
              }
            },
            onStateChange: (e) => {
              if (e.data === 1) {
                clearWatchdog();
                propsRef.current.onStatusChange?.('playing');
              }
            },
            onError: () => {
              clearWatchdog();
              if (propsRef.current.playing && !fallbackCalledRef.current) {
                fallbackCalledRef.current = true;
                propsRef.current.onStatusChange?.('fallback');
                propsRef.current.onFallbackNeeded?.();
              }
            }
          }
        });
      })
      .catch(() => {
        creatingRef.current = false;
        if (propsRef.current.playing && !fallbackCalledRef.current) {
          fallbackCalledRef.current = true;
          propsRef.current.onStatusChange?.('fallback');
          propsRef.current.onFallbackNeeded?.();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [bootVideoId]);

  // Declarative sync for prop updates (skip duplicate loadVideoById if playNow() just ran synchronously!)
  useEffect(() => {
    const p = playerRef.current;
    if (!p || !readyRef.current) return;

    try {
      if (!playing || !youtubeId) {
        clearWatchdog();
        p.pauseVideo?.();
        onStatusChange?.('idle');
        return;
      }

      if (effectiveMuted) {
        p.mute?.();
        p.setVolume?.(0);
      } else {
        p.unMute?.();
        p.setVolume?.(effectiveVolPct);
      }
      p.setPlaybackRate?.(playbackRate || 1);

      const justPlayedSync =
        lastSyncCmdRef.current.ytId === youtubeId && Date.now() - lastSyncCmdRef.current.ts < 800;
      if (justPlayedSync) {
        return;
      }

      const loadedId = p.getVideoData?.()?.video_id || lastVideoRef.current;
      if (lastVideoRef.current !== youtubeId || (loadedId && loadedId !== youtubeId)) {
        executePlayOnPlayer(p, youtubeId, startSec || 42, playbackRate || 1);
      } else {
        const st = p.getPlayerState?.();
        if (st !== 1 && st !== 3) {
          p.seekTo?.(startSec || 42, true);
          p.playVideo?.();
          armPlaybackWatchdog(youtubeId, startSec || 42);
        }
      }
    } catch {
      // ignore
    }
  }, [youtubeId, startSec, playing, playbackRate, effectiveMuted, effectiveVolPct, onStatusChange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      clearWatchdog();
      try {
        playerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      playerRef.current = null;
      readyRef.current = false;
      creatingRef.current = false;
    };
  }, []);

  // Tiny off-screen non-zero-opacity surface so iOS Safari never throttles YouTube audio playback!
  return (
    <div
      ref={hostRef}
      className="pointer-events-none fixed -left-[9999px] top-0 h-[120px] w-[200px] opacity-[0.001]"
      aria-hidden="true"
    />
  );
});

export default YoutubeInstPlayer;
