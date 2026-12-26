import React, { useEffect, useRef, useState } from 'react';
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
 * Reliable YouTube K-POP Official Instrumental Audio Player
 * - Loads verified YouTube Inst at `startSec` (right at the chorus/hook!)
 * - Syncs `playbackRate` (1x / 2x) and `muted` state in real time
 * - Calls `onFallbackNeeded` if YouTube embed fails or is blocked, so Web Audio synth kicks in seamlessly!
 */
export default function YoutubeInstPlayer({
  youtubeId = '',
  startSec = 42,
  playing = false,
  playbackRate = 1,
  muted = false,
  onFallbackNeeded,
  onStatusChange
}) {
  const hostRef = useRef(null);
  const playerRef = useRef(null);
  const readyRef = useRef(false);
  const lastVideoRef = useRef('');
  const fallbackCalledRef = useRef(false);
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
    startSec,
    playing,
    playbackRate,
    effectiveMuted,
    effectiveVolPct,
    onFallbackNeeded,
    onStatusChange
  };

  // Initialize player once when first needed
  useEffect(() => {
    if (!playing || !youtubeId) return undefined;
    let cancelled = false;

    loadYoutubeIframeApi()
      .then((YT) => {
        if (cancelled || !hostRef.current) return;

        if (!playerRef.current) {
          const mountNode = document.createElement('div');
          hostRef.current.innerHTML = '';
          hostRef.current.appendChild(mountNode);

          playerRef.current = new YT.Player(mountNode, {
            width: '120',
            height: '68',
            videoId: propsRef.current.youtubeId,
            playerVars: {
              autoplay: 1,
              controls: 0,
              disablekb: 1,
              fs: 0,
              modestbranding: 1,
              rel: 0,
              playsinline: 1,
              start: propsRef.current.startSec || 42,
              origin: window.location.origin
            },
            events: {
              onReady: (e) => {
                if (cancelled) return;
                readyRef.current = true;
                lastVideoRef.current = propsRef.current.youtubeId;
                try {
                  e.target.setVolume(propsRef.current.effectiveMuted ? 0 : propsRef.current.effectiveVolPct);
                  if (propsRef.current.effectiveMuted) e.target.mute();
                  else e.target.unMute();
                  e.target.setPlaybackRate(propsRef.current.playbackRate || 1);
                  if (propsRef.current.playing) {
                    e.target.seekTo(propsRef.current.startSec || 42, true);
                    e.target.playVideo();
                    propsRef.current.onStatusChange?.('playing');
                  }
                } catch {
                  // ignore
                }
              },
              onStateChange: (e) => {
                if (e.data === 1) {
                  propsRef.current.onStatusChange?.('playing');
                }
              },
              onError: () => {
                if (!fallbackCalledRef.current) {
                  fallbackCalledRef.current = true;
                  propsRef.current.onStatusChange?.('fallback');
                  propsRef.current.onFallbackNeeded?.();
                }
              }
            }
          });
        }
      })
      .catch(() => {
        if (!fallbackCalledRef.current) {
          fallbackCalledRef.current = true;
          propsRef.current.onStatusChange?.('fallback');
          propsRef.current.onFallbackNeeded?.();
        }
      });

    return () => {
      cancelled = true;
    };
  }, [playing, youtubeId]);

  // Switch track / start / stop cleanly whenever props change
  useEffect(() => {
    const p = playerRef.current;
    if (!p || !readyRef.current) return;

    try {
      if (!playing || !youtubeId) {
        p.pauseVideo();
        onStatusChange?.('idle');
        return;
      }

      if (effectiveMuted) {
        p.mute();
        p.setVolume(0);
      } else {
        p.unMute();
        p.setVolume(effectiveVolPct);
      }

      if (lastVideoRef.current !== youtubeId) {
        fallbackCalledRef.current = false;
        lastVideoRef.current = youtubeId;
        p.loadVideoById({
          videoId: youtubeId,
          startSeconds: startSec || 42
        });
      } else {
        p.playVideo();
      }
      p.setPlaybackRate(playbackRate || 1);
    } catch {
      // ignore
    }
  }, [youtubeId, startSec, playing, playbackRate, effectiveMuted, effectiveVolPct, onStatusChange]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      try {
        playerRef.current?.destroy?.();
      } catch {
        // ignore
      }
      playerRef.current = null;
      readyRef.current = false;
    };
  }, []);

  // Keep player mounted in a tiny non-obtrusive corner box so mobile browsers allow audio playback!
  return (
    <div
      ref={hostRef}
      className="pointer-events-none fixed -bottom-24 -right-24 h-[68px] w-[120px] opacity-0"
      aria-hidden="true"
    />
  );
}
