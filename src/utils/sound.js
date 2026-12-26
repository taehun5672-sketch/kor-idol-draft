/**
 * Web Audio API Sound & Multi-Track K-POP Stage BGM Engine for IDOL DRAFT ARENA (KOR 2026)
 * - 16 completely distinct K-POP tracks (4 per concept: highteen, girlcrush, vocaldiva, kitschpop)
 * - Unique tempo, key, drum groove, bassline, synth timbre & 32-step melody per song
 * - Every group in a music show battle automatically receives a distinct concept-matched song!
 * - Escalating timpani/riser drumrolls, lush brass fanfares, stadium cheers & trophy chimes.
 */

export const CONCEPT_TRACK_CATALOG = {
  // =========================================================================
  // 🌊 청량 하이틴 (4 Distinct Upbeat Fresh Tracks)
  // =========================================================================
  highteen: [
    {
      id: 'ht_1',
      title: 'BLUE SUMMER RUSH',
      genre: 'Sparkling Synth Pop',
      bpm: 134,
      tempoMs: 112,
      groove: 'fourOnFloor',
      leadType: 'square',
      bassType: 'triangle',
      notes: [
        523.25, 659.25, 783.99, 1046.5, 987.77, 783.99, 659.25, 783.99,
        587.33, 739.99, 880.0, 1174.66, 1046.5, 880.0, 783.99, 1046.5,
        1046.5, 987.77, 880.0, 783.99, 659.25, 783.99, 880.0, 1046.5,
        1174.66, 1046.5, 987.77, 783.99, 880.0, 987.77, 1046.5, 1318.5
      ],
      chords: [
        [261.63, 329.63, 392.0],
        [293.66, 369.99, 440.0],
        [220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66]
      ],
      bass: [130.81, 130.81, 196.0, 196.0, 146.83, 146.83, 196.0, 220.0]
    },
    {
      id: 'ht_2',
      title: 'STARLIGHT BREEZE',
      genre: 'Jersey Teen Bounce',
      bpm: 126,
      tempoMs: 119,
      groove: 'jerseyBounce',
      leadType: 'triangle',
      bassType: 'sine',
      notes: [
        783.99, 0, 987.77, 783.99, 1174.66, 987.77, 880.0, 783.99,
        659.25, 783.99, 987.77, 880.0, 783.99, 0, 659.25, 783.99,
        880.0, 987.77, 1174.66, 1318.5, 1174.66, 987.77, 880.0, 987.77,
        783.99, 880.0, 987.77, 1174.66, 1318.5, 1174.66, 987.77, 783.99
      ],
      chords: [
        [196.0, 246.94, 293.66],
        [164.81, 196.0, 246.94],
        [261.63, 329.63, 392.0],
        [293.66, 369.99, 440.0]
      ],
      bass: [98.0, 146.83, 164.81, 164.81, 130.81, 130.81, 146.83, 196.0]
    },
    {
      id: 'ht_3',
      title: 'FIRST LOVE SKY',
      genre: 'Youth Guitar Pop',
      bpm: 138,
      tempoMs: 108,
      groove: 'drivingRock',
      leadType: 'sawtooth',
      bassType: 'triangle',
      notes: [
        698.46, 880.0, 1046.5, 880.0, 932.33, 880.0, 698.46, 587.33,
        659.25, 783.99, 1046.5, 932.33, 880.0, 783.99, 698.46, 0,
        1046.5, 1046.5, 932.33, 880.0, 783.99, 880.0, 1046.5, 1174.66,
        1396.91, 1174.66, 1046.5, 932.33, 880.0, 932.33, 1046.5, 1396.91
      ],
      chords: [
        [174.61, 220.0, 261.63],
        [233.08, 293.66, 349.23],
        [261.63, 329.63, 392.0],
        [220.0, 261.63, 329.63]
      ],
      bass: [174.61, 174.61, 116.54, 116.54, 130.81, 130.81, 174.61, 130.81]
    },
    {
      id: 'ht_4',
      title: 'OCEAN RIBBON',
      genre: 'Tropical Funk Pop',
      bpm: 122,
      tempoMs: 123,
      groove: 'funkyDisco',
      leadType: 'square',
      bassType: 'triangle',
      notes: [
        587.33, 739.99, 0, 880.0, 1174.66, 0, 987.77, 880.0,
        739.99, 880.0, 987.77, 739.99, 659.25, 0, 739.99, 880.0,
        987.77, 1174.66, 1318.5, 1174.66, 987.77, 880.0, 739.99, 880.0,
        1174.66, 987.77, 880.0, 739.99, 880.0, 987.77, 1174.66, 1479.98
      ],
      chords: [
        [293.66, 369.99, 440.0],
        [246.94, 293.66, 369.99],
        [196.0, 246.94, 293.66],
        [220.0, 277.18, 329.63]
      ],
      bass: [146.83, 220.0, 123.47, 185.0, 98.0, 146.83, 110.0, 164.81]
    }
  ],

  // =========================================================================
  // 🔥 걸크러시 · 쇠맛 (4 Distinct Fierce Metallic / Electro Tracks)
  // =========================================================================
  girlcrush: [
    {
      id: 'gc_1',
      title: 'SAVAGE VOLTAGE',
      genre: 'Metallic Electro-Trap',
      bpm: 140,
      tempoMs: 107,
      groove: 'trapDrop',
      leadType: 'sawtooth',
      bassType: 'sawtooth',
      notes: [
        440.0, 0, 523.25, 493.88, 440.0, 0, 392.0, 440.0,
        659.25, 587.33, 523.25, 493.88, 440.0, 392.0, 440.0, 0,
        440.0, 440.0, 659.25, 0, 622.25, 587.33, 523.25, 440.0,
        523.25, 0, 587.33, 659.25, 783.99, 659.25, 880.0, 0
      ],
      chords: [
        [220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66],
        [174.61, 220.0, 261.63],
        [164.81, 207.65, 246.94]
      ],
      bass: [110.0, 110.0, 130.81, 110.0, 98.0, 98.0, 123.47, 110.0]
    },
    {
      id: 'gc_2',
      title: 'NEON RAZOR',
      genre: 'Cyberpunk Techno-House',
      bpm: 128,
      tempoMs: 117,
      groove: 'fourOnFloor',
      leadType: 'square',
      bassType: 'sawtooth',
      notes: [
        329.63, 329.63, 493.88, 329.63, 440.0, 392.0, 369.99, 329.63,
        659.25, 0, 587.33, 493.88, 440.0, 493.88, 659.25, 0,
        783.99, 739.99, 659.25, 587.33, 493.88, 587.33, 659.25, 739.99,
        659.25, 0, 493.88, 587.33, 659.25, 783.99, 987.77, 659.25
      ],
      chords: [
        [164.81, 196.0, 246.94],
        [146.83, 185.0, 220.0],
        [130.81, 164.81, 196.0],
        [123.47, 155.56, 185.0]
      ],
      bass: [82.41, 164.81, 82.41, 146.83, 98.0, 146.83, 123.47, 110.0]
    },
    {
      id: 'gc_3',
      title: 'OBSIDIAN CROWN',
      genre: 'Dark Synth Anthem',
      bpm: 146,
      tempoMs: 103,
      groove: 'drivingRock',
      leadType: 'sawtooth',
      bassType: 'square',
      notes: [
        587.33, 587.33, 698.46, 659.25, 587.33, 523.25, 587.33, 880.0,
        783.99, 698.46, 659.25, 587.33, 659.25, 587.33, 523.25, 440.0,
        587.33, 698.46, 880.0, 932.33, 880.0, 783.99, 698.46, 659.25,
        880.0, 0, 783.99, 880.0, 1046.5, 932.33, 1174.66, 880.0
      ],
      chords: [
        [293.66, 349.23, 440.0],
        [233.08, 293.66, 349.23],
        [261.63, 329.63, 392.0],
        [220.0, 277.18, 329.63]
      ],
      bass: [146.83, 146.83, 116.54, 116.54, 130.81, 130.81, 110.0, 146.83]
    },
    {
      id: 'gc_4',
      title: 'CHROME HEARTBEAT',
      genre: 'Industrial Dark-Pop',
      bpm: 132,
      tempoMs: 114,
      groove: 'syncoBeat',
      leadType: 'sawtooth',
      bassType: 'sawtooth',
      notes: [
        369.99, 0, 440.0, 369.99, 554.37, 493.88, 440.0, 0,
        369.99, 440.0, 493.88, 554.37, 659.25, 554.37, 493.88, 440.0,
        739.99, 0, 659.25, 554.37, 493.88, 554.37, 659.25, 739.99,
        880.0, 739.99, 659.25, 554.37, 659.25, 739.99, 880.0, 0
      ],
      chords: [
        [185.0, 220.0, 277.18],
        [164.81, 196.0, 246.94],
        [146.83, 185.0, 220.0],
        [138.59, 164.81, 207.65]
      ],
      bass: [92.5, 92.5, 110.0, 92.5, 123.47, 110.0, 138.59, 92.5]
    }
  ],

  // =========================================================================
  // 🎤 보컬 디바 · 몽환 (4 Distinct Soaring Emotional / Dreamy Tracks)
  // =========================================================================
  vocaldiva: [
    {
      id: 'vd_1',
      title: 'MOONLIGHT ARIA',
      genre: 'Dreamy Synth Ballad',
      bpm: 108,
      tempoMs: 139,
      groove: 'balladPulse',
      leadType: 'triangle',
      bassType: 'sine',
      notes: [
        523.25, 659.25, 783.99, 987.77, 1046.5, 987.77, 783.99, 659.25,
        587.33, 698.46, 880.0, 1046.5, 1174.66, 1046.5, 987.77, 783.99,
        880.0, 987.77, 1046.5, 1318.5, 1174.66, 1046.5, 987.77, 880.0,
        783.99, 880.0, 987.77, 1046.5, 1318.5, 1567.98, 1318.5, 1046.5
      ],
      chords: [
        [261.63, 329.63, 392.0, 493.88],
        [220.0, 261.63, 329.63, 392.0],
        [174.61, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 392.0]
      ],
      bass: [130.81, 164.81, 110.0, 130.81, 174.61, 146.83, 196.0, 130.81]
    },
    {
      id: 'vd_2',
      title: 'VELVET ECLIPSE',
      genre: 'Dreamy R&B Groove',
      bpm: 116,
      tempoMs: 129,
      groove: 'syncoBeat',
      leadType: 'sine',
      bassType: 'triangle',
      notes: [
        622.25, 0, 783.99, 932.33, 830.61, 783.99, 698.46, 622.25,
        587.33, 698.46, 932.33, 830.61, 783.99, 0, 622.25, 698.46,
        932.33, 1046.5, 1244.51, 1046.5, 932.33, 830.61, 783.99, 698.46,
        783.99, 932.33, 1046.5, 1244.51, 1396.91, 1244.51, 1046.5, 932.33
      ],
      chords: [
        [311.13, 392.0, 466.16],
        [261.63, 311.13, 392.0],
        [207.65, 261.63, 311.13],
        [233.08, 293.66, 349.23]
      ],
      bass: [155.56, 155.56, 130.81, 130.81, 103.83, 103.83, 116.54, 155.56]
    },
    {
      id: 'vd_3',
      title: 'GOLDEN SERAPHIM',
      genre: 'Grand Orchestral Pop',
      bpm: 112,
      tempoMs: 134,
      groove: 'balladPulse',
      leadType: 'triangle',
      bassType: 'triangle',
      notes: [
        392.0, 493.88, 587.33, 783.99, 739.99, 659.25, 587.33, 493.88,
        523.25, 659.25, 783.99, 987.77, 880.0, 783.99, 739.99, 587.33,
        783.99, 880.0, 987.77, 1174.66, 1318.5, 1174.66, 987.77, 880.0,
        987.77, 1174.66, 1318.5, 1479.98, 1567.98, 1479.98, 1174.66, 987.77
      ],
      chords: [
        [196.0, 246.94, 293.66],
        [164.81, 196.0, 246.94],
        [261.63, 329.63, 392.0],
        [293.66, 369.99, 440.0]
      ],
      bass: [98.0, 146.83, 164.81, 123.47, 130.81, 196.0, 146.83, 98.0]
    },
    {
      id: 'vd_4',
      title: 'SILVER NOCTURNE',
      genre: 'Ethereal Dream-Pop',
      bpm: 120,
      tempoMs: 125,
      groove: 'fourOnFloor',
      leadType: 'sine',
      bassType: 'sine',
      notes: [
        587.33, 698.46, 880.0, 1046.5, 880.0, 698.46, 659.25, 587.33,
        523.25, 659.25, 783.99, 1046.5, 932.33, 880.0, 783.99, 698.46,
        880.0, 1046.5, 1174.66, 1396.91, 1318.5, 1174.66, 1046.5, 880.0,
        932.33, 880.0, 783.99, 880.0, 1046.5, 1174.66, 1396.91, 1174.66
      ],
      chords: [
        [293.66, 349.23, 440.0],
        [261.63, 329.63, 392.0],
        [233.08, 293.66, 349.23],
        [220.0, 261.63, 329.63]
      ],
      bass: [146.83, 146.83, 130.81, 130.81, 116.54, 116.54, 110.0, 146.83]
    }
  ],

  // =========================================================================
  // ✨ 키치 · 예능돌 (4 Distinct Bouncy Arcade / Funky / Hyper-Pop Tracks)
  // =========================================================================
  kitschpop: [
    {
      id: 'kp_1',
      title: 'BUBBLEGUM WINK!',
      genre: 'Hyper-Arcade Pop',
      bpm: 136,
      tempoMs: 110,
      groove: 'funkyDisco',
      leadType: 'square',
      bassType: 'triangle',
      notes: [
        587.33, 739.99, 880.0, 1174.66, 987.77, 880.0, 739.99, 880.0,
        659.25, 783.99, 987.77, 1318.5, 1174.66, 987.77, 1174.66, 1479.98,
        1174.66, 0, 987.77, 1174.66, 1479.98, 1318.5, 1174.66, 987.77,
        880.0, 987.77, 1174.66, 1318.5, 1479.98, 1318.5, 1479.98, 1760.0
      ],
      chords: [
        [293.66, 369.99, 440.0],
        [246.94, 293.66, 369.99],
        [196.0, 246.94, 293.66],
        [220.0, 277.18, 329.63]
      ],
      bass: [146.83, 220.0, 146.83, 220.0, 196.0, 246.94, 220.0, 293.66]
    },
    {
      id: 'kp_2',
      title: 'CANDY ROLLERCOASTER',
      genre: 'Retro Disco-Funk',
      bpm: 142,
      tempoMs: 106,
      groove: 'fourOnFloor',
      leadType: 'sawtooth',
      bassType: 'square',
      notes: [
        880.0, 0, 1108.73, 987.77, 880.0, 739.99, 880.0, 1318.5,
        1108.73, 987.77, 880.0, 739.99, 659.25, 739.99, 880.0, 0,
        1318.5, 1318.5, 1108.73, 987.77, 880.0, 987.77, 1108.73, 1318.5,
        1479.98, 1318.5, 1108.73, 987.77, 1108.73, 1318.5, 1760.0, 1318.5
      ],
      chords: [
        [220.0, 277.18, 329.63],
        [293.66, 369.99, 440.0],
        [246.94, 311.13, 369.99],
        [164.81, 207.65, 246.94]
      ],
      bass: [110.0, 220.0, 146.83, 293.66, 123.47, 246.94, 164.81, 220.0]
    },
    {
      id: 'kp_3',
      title: 'PEACH POPCORN',
      genre: 'Electro-Swing Kitsch',
      bpm: 130,
      tempoMs: 115,
      groove: 'jerseyBounce',
      leadType: 'square',
      bassType: 'triangle',
      notes: [
        932.33, 783.99, 698.46, 932.33, 1046.5, 932.33, 783.99, 0,
        698.46, 783.99, 932.33, 1174.66, 1046.5, 932.33, 783.99, 698.46,
        1174.66, 1046.5, 932.33, 783.99, 932.33, 1046.5, 1174.66, 1396.91,
        1174.66, 0, 1046.5, 1174.66, 1396.91, 1567.98, 1396.91, 1174.66
      ],
      chords: [
        [233.08, 293.66, 349.23],
        [196.0, 233.08, 293.66],
        [261.63, 311.13, 392.0],
        [174.61, 220.0, 261.63]
      ],
      bass: [116.54, 174.61, 98.0, 146.83, 130.81, 196.0, 174.61, 116.54]
    },
    {
      id: 'kp_4',
      title: 'LUCKY FIZZ PANG',
      genre: 'Kawaii Future-Pop',
      bpm: 148,
      tempoMs: 101,
      groove: 'drivingRock',
      leadType: 'triangle',
      bassType: 'sawtooth',
      notes: [
        659.25, 830.61, 987.77, 1318.5, 1244.51, 987.77, 830.61, 987.77,
        739.99, 987.77, 1108.73, 1479.98, 1318.5, 1108.73, 987.77, 830.61,
        1318.5, 1244.51, 1108.73, 987.77, 830.61, 987.77, 1108.73, 1318.5,
        1479.98, 1318.5, 1479.98, 1661.22, 1479.98, 1318.5, 1661.22, 1975.53
      ],
      chords: [
        [329.63, 415.3, 493.88],
        [246.94, 311.13, 369.99],
        [277.18, 329.63, 415.3],
        [220.0, 277.18, 329.63]
      ],
      bass: [164.81, 164.81, 123.47, 123.47, 138.59, 138.59, 110.0, 123.47]
    }
  ]
};

function hashTrackKey(str = '') {
  let h = 5381;
  for (let i = 0; i < str.length; i += 1) {
    h = ((h << 5) + h + str.charCodeAt(i)) >>> 0;
  }
  return h;
}

/**
 * Pick a unique debut song for a specific group & concept!
 * - Different concepts ALWAYS use completely different musical libraries.
 * - Different groups (even with the same concept) get different tracks via `usedTrackIds`
 *   and roster/groupName hashing (plus key-shift transpose if >4 teams share one concept).
 */
export function selectGroupTrack(conceptId = 'highteen', teamKey = '', usedTrackIds = new Set()) {
  const pool = CONCEPT_TRACK_CATALOG[conceptId] || CONCEPT_TRACK_CATALOG.highteen;
  const startIdx = hashTrackKey(`${conceptId}_${teamKey}`) % pool.length;

  let chosen = null;
  for (let i = 0; i < pool.length; i += 1) {
    const cand = pool[(startIdx + i) % pool.length];
    if (!usedTrackIds.has(cand.id)) {
      chosen = cand;
      break;
    }
  }

  if (chosen) {
    usedTrackIds.add(chosen.id);
    return { ...chosen, transposeRatio: 1.0, variantLabel: '' };
  }

  // Fallback if 5+ groups chose the exact same concept: transpose key up a whole tone!
  const base = pool[startIdx];
  const semitoneShift = ((usedTrackIds.size % 3) + 1) * 2;
  const ratio = Math.pow(2, semitoneShift / 12);
  const remixId = `${base.id}_rmx_${usedTrackIds.size}`;
  usedTrackIds.add(remixId);
  return {
    ...base,
    id: remixId,
    title: `${base.title} (REMIX)`,
    transposeRatio: ratio,
    variantLabel: 'REMIX'
  };
}

class SoundEngine {
  constructor() {
    this.ctx = null;
    this.muted = false;
    this.bgmTimer = null;
    this.bgmStep = 0;
    this.instVolume = this._readSavedFloat('kor_vol_inst', 0.78);
    this.sfxVolume = this._readSavedFloat('kor_vol_sfx', 0.85);
    this.listeners = new Set();
    try {
      const saved = localStorage.getItem('kor_draft_muted');
      if (saved === 'true') this.muted = true;
    } catch {
      // ignore storage errors
    }
  }

  _readSavedFloat(key, fallback) {
    try {
      const v = parseFloat(localStorage.getItem(key));
      return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : fallback;
    } catch {
      return fallback;
    }
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  _emit() {
    const snap = {
      muted: this.muted,
      instVolume: this.instVolume,
      sfxVolume: this.sfxVolume
    };
    this.listeners.forEach((fn) => fn(snap));
  }

  setInstVolume(val) {
    this.instVolume = Math.max(0, Math.min(1, Number(val) || 0));
    try {
      localStorage.setItem('kor_vol_inst', String(this.instVolume));
    } catch {
      // ignore
    }
    this._emit();
  }

  setSfxVolume(val) {
    this.sfxVolume = Math.max(0, Math.min(1, Number(val) || 0));
    try {
      localStorage.setItem('kor_vol_sfx', String(this.sfxVolume));
    } catch {
      // ignore
    }
    this._emit();
  }

  _ensureContext() {
    if (this.muted) return null;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return null;
    if (!this.ctx) {
      this.ctx = new AudioCtx();
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  setMuted(val) {
    this.muted = Boolean(val);
    if (this.muted) this.stopStageBgm();
    try {
      localStorage.setItem('kor_draft_muted', String(this.muted));
    } catch {
      // ignore
    }
    this._emit();
  }

  toggleMute() {
    this.setMuted(!this.muted);
    return this.muted;
  }

  isMuted() {
    return this.muted;
  }

  _tone(
    freq,
    duration,
    { type = 'sine', volume = 0.14, delay = 0, endFreq = null, detune = 0, attack = 0.012, channel = 'sfx' } = {}
  ) {
    const ctx = this._ensureContext();
    if (!ctx || !freq) return;
    const chScale = channel === 'inst' ? this.instVolume : this.sfxVolume;
    const finalVol = volume * chScale;
    if (finalVol <= 0.0005) return;
    const now = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, now);
    if (detune) osc.detune.setValueAtTime(detune, now);
    if (endFreq) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
    }
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(finalVol, now + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.03);
  }

  _filteredNoise(duration = 0.08, volume = 0.06, delay = 0, filterType = 'highpass', freq = 1400, channel = 'sfx') {
    const ctx = this._ensureContext();
    if (!ctx) return;
    const chScale = channel === 'inst' ? this.instVolume : this.sfxVolume;
    const finalVol = volume * chScale;
    if (finalVol <= 0.0005) return;
    const now = ctx.currentTime + delay;
    const sampleCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
    const buffer = ctx.createBuffer(1, sampleCount, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < sampleCount; i += 1) {
      const env = Math.sin((i / sampleCount) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * (filterType === 'bandpass' ? env : 1 - i / sampleCount);
    }
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = filterType;
    filter.frequency.setValueAtTime(freq, now);
    if (filterType === 'bandpass') {
      filter.Q.value = 1.4;
      filter.frequency.exponentialRampToValueAtTime(freq * 1.45, now + duration);
    }
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(finalVol, now + Math.min(0.04, duration * 0.2));
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(now);
  }

  _kick(delay = 0, volume = 0.19, channel = 'sfx') {
    this._tone(145, 0.12, { type: 'sine', volume, delay, endFreq: 38, attack: 0.004, channel });
    this._tone(68, 0.06, { type: 'triangle', volume: volume * 0.5, delay, endFreq: 32, attack: 0.003, channel });
  }

  _snare(delay = 0, volume = 0.08, channel = 'sfx') {
    this._filteredNoise(0.09, volume, delay, 'highpass', 1700, channel);
    this._tone(210, 0.06, { type: 'triangle', volume: volume * 0.7, delay, endFreq: 115, attack: 0.004, channel });
  }

  // 지명 완료 (Pick)
  playPick() {
    this._tone(523.25, 0.12, { type: 'triangle', volume: 0.18, delay: 0 });
    this._tone(659.25, 0.14, { type: 'triangle', volume: 0.18, delay: 0.07 });
    this._tone(783.99, 0.24, { type: 'sine', volume: 0.2, delay: 0.14 });
    this._tone(1046.5, 0.32, { type: 'sine', volume: 0.14, delay: 0.2 });
  }

  // 경매 입찰 (Bid)
  playBid() {
    this._tone(660, 0.09, { type: 'square', volume: 0.08, delay: 0, endFreq: 880 });
    this._tone(987.77, 0.14, { type: 'triangle', volume: 0.14, delay: 0.06 });
  }

  // 경매 낙찰 (Sold / Gavel)
  playSold() {
    this._tone(392.0, 0.14, { type: 'sawtooth', volume: 0.11, delay: 0 });
    this._tone(523.25, 0.16, { type: 'triangle', volume: 0.16, delay: 0.1 });
    this._tone(659.25, 0.18, { type: 'triangle', volume: 0.18, delay: 0.2 });
    this._tone(1046.5, 0.42, { type: 'sine', volume: 0.2, delay: 0.3 });
  }

  // 카운트다운 틱 (Countdown)
  playCountdown(urgent = false) {
    this._tone(urgent ? 940 : 620, urgent ? 0.1 : 0.07, {
      type: urgent ? 'square' : 'sine',
      volume: urgent ? 0.12 : 0.08
    });
  }

  // 추첨 룰렛 틱 (Roulette Spin)
  playRouletteTick(step = 0) {
    const base = 360 + (step % 8) * 55;
    this._tone(base, 0.055, { type: 'triangle', volume: 0.1 });
  }

  // 추첨 확정 팡파레
  playRouletteWin() {
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((n, idx) => {
      this._tone(n, 0.28, { type: 'triangle', volume: 0.16, delay: idx * 0.08 });
    });
  }

  // 1:1 트레이드 성사
  playTrade() {
    this._tone(440, 0.11, { type: 'sine', volume: 0.14, delay: 0, endFreq: 587.33 });
    this._tone(587.33, 0.13, { type: 'sine', volume: 0.16, delay: 0.12, endFreq: 880 });
    this._tone(1174.66, 0.3, { type: 'triangle', volume: 0.16, delay: 0.24 });
  }

  // 취소 / Undo
  playUndo() {
    this._tone(520, 0.1, { type: 'triangle', volume: 0.12, delay: 0, endFreq: 320 });
  }

  // 트로피 수여 반짝 효과음 (MC -> 수상자 수여 순간!)
  playHandoffChime() {
    const sparkle = [783.99, 1046.5, 1318.5, 1567.98, 2093.0];
    sparkle.forEach((f, idx) => {
      this._tone(f, 0.28, { type: 'triangle', volume: 0.11, delay: idx * 0.055 });
    });
  }

  // 고조감 극대화 드럼롤 + 신스 라이저
  playDrumroll(durationSec = 1.4) {
    let t = 0;
    let step = 0;
    while (t < durationSec - 0.08) {
      const progress = t / durationSec;
      const interval = Math.max(0.036, 0.105 - progress * 0.068);
      this._filteredNoise(0.055, 0.03 + progress * 0.09, t, 'highpass', 1200 + progress * 1200);
      this._tone(135 + progress * 110, 0.06, {
        type: 'triangle',
        volume: 0.05 + progress * 0.09,
        delay: t
      });
      if (step % 4 === 0) {
        this._kick(t, 0.09 + progress * 0.12);
      }
      t += interval;
      step += 1;
    }

    this._tone(196.0, durationSec, {
      type: 'sawtooth',
      volume: 0.065,
      delay: 0,
      endFreq: 523.25,
      attack: durationSec * 0.65
    });
    this._tone(293.66, durationSec, {
      type: 'triangle',
      volume: 0.06,
      delay: 0.05,
      endFreq: 783.99,
      attack: durationSec * 0.65
    });
    this._kick(Math.max(0, durationSec - 0.05), 0.24);
  }

  // 무대 랜덤 보너스 / 잭팟 뽕맛 "띠링~!" 효과음 (normal / super / jackpot)
  playBonusChime(tier = 'normal') {
    if (this.muted) return;
    if (tier === 'jackpot') {
      const notes = [1046.5, 1318.5, 1567.98, 2093.0, 2637.02];
      notes.forEach((f, idx) => {
        this._tone(f, 0.34, { type: 'triangle', volume: 0.14, delay: idx * 0.052 });
        this._tone(f * 0.5, 0.28, { type: 'sine', volume: 0.08, delay: idx * 0.052 });
      });
      this._kick(0.02, 0.22);
      this._filteredNoise(0.65, 0.09, 0.12, 'bandpass', 1100);
      return;
    }
    if (tier === 'super') {
      const notes = [987.77, 1318.5, 1567.98, 1975.53];
      notes.forEach((f, idx) => {
        this._tone(f, 0.28, { type: 'triangle', volume: 0.13, delay: idx * 0.052 });
        this._tone(f * 1.5, 0.16, { type: 'sine', volume: 0.05, delay: idx * 0.052 + 0.01 });
      });
      this._filteredNoise(0.35, 0.06, 0.1, 'highpass', 3200);
      return;
    }
    // Signature crisp "띠링~!" chime
    this._tone(1174.66, 0.16, { type: 'triangle', volume: 0.13, delay: 0 });
    this._tone(1760.0, 0.34, { type: 'triangle', volume: 0.15, delay: 0.07 });
    this._tone(2349.32, 0.22, { type: 'sine', volume: 0.065, delay: 0.08 });
  }

  // 음방 1위 / 개인·팀 부문 수상 팡파레
  playAwardFanfare() {
    this._kick(0, 0.25);
    this._filteredNoise(0.65, 0.11, 0, 'highpass', 2600);

    const melody = [
      { f: 523.25, d: 0.16, t: 0.0 },
      { f: 659.25, d: 0.16, t: 0.09 },
      { f: 783.99, d: 0.22, t: 0.18 },
      { f: 1046.5, d: 0.72, t: 0.28 }
    ];
    melody.forEach((n) => {
      this._tone(n.f, n.d, { type: 'sawtooth', volume: 0.085, delay: n.t, detune: -6 });
      this._tone(n.f, n.d, { type: 'sawtooth', volume: 0.085, delay: n.t, detune: 6 });
      this._tone(n.f * 0.5, n.d + 0.08, { type: 'triangle', volume: 0.1, delay: n.t });
    });

    [523.25, 659.25, 783.99, 1046.5].forEach((f) => {
      this._tone(f, 0.85, { type: 'triangle', volume: 0.075, delay: 0.28, attack: 0.04 });
    });

    this._filteredNoise(1.05, 0.09, 0.22, 'bandpass', 950);
  }

  // MAMA 스타일 대상(GRAND PRIZE) 초대형 웅장 팡파레
  playDaesangFanfare() {
    this._kick(0, 0.28);
    this._filteredNoise(0.8, 0.13, 0, 'highpass', 2400);

    const phrase = [
      { f: 392.0, d: 0.18, t: 0.0 },
      { f: 523.25, d: 0.18, t: 0.15 },
      { f: 659.25, d: 0.18, t: 0.3 },
      { f: 783.99, d: 0.28, t: 0.45 },
      { f: 659.25, d: 0.15, t: 0.7 },
      { f: 783.99, d: 0.15, t: 0.84 },
      { f: 1046.5, d: 1.15, t: 0.98 }
    ];
    phrase.forEach((n) => {
      this._tone(n.f, n.d, { type: 'sawtooth', volume: 0.095, delay: n.t, detune: -8 });
      this._tone(n.f, n.d, { type: 'sawtooth', volume: 0.095, delay: n.t, detune: 8 });
      this._tone(n.f * 0.5, n.d + 0.1, { type: 'triangle', volume: 0.11, delay: n.t });
    });

    [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, idx) => {
      this._tone(f, 1.35, { type: 'triangle', volume: 0.065, delay: 0.98 + idx * 0.025, attack: 0.05 });
    });
    this._kick(0.98, 0.3);
    this._filteredNoise(1.4, 0.11, 0.95, 'bandpass', 880);
    this._filteredNoise(0.28, 0.09, 1.15, 'highpass', 1900);
    this._filteredNoise(0.32, 0.09, 1.48, 'highpass', 2200);
  }

  /**
   * Play a specific group's unique debut track (accepts either a track object or conceptId)
   * Features 6 distinct drum grooves + 32-step A/B melody + climax octave boost!
   */
  startStageBgm(conceptId = 'highteen', customTrack = null) {
    this.stopStageBgm();
    if (this.muted) return;

    const track =
      customTrack ||
      (CONCEPT_TRACK_CATALOG[conceptId]?.[0] || CONCEPT_TRACK_CATALOG.highteen[0]);
    const ratio = track.transposeRatio || 1.0;
    this.bgmStep = 0;

    const tick = () => {
      if (this.muted) {
        this.stopStageBgm();
        return;
      }
      const step = this.bgmStep;
      const bar = Math.floor(step / 16);
      const stepInBar = step % 16;
      const isClimax = bar >= 1;

      // 1) 32-Step Lead Melody (distinct A-part and B-part hook!)
      const rawNote = track.notes[step % track.notes.length];
      if (rawNote > 0) {
        const freq = rawNote * ratio;
        this._tone(freq, track.tempoMs / 920, {
          type: track.leadType,
          volume: isClimax ? 0.068 : 0.056,
          detune: track.leadType === 'sawtooth' ? -4 : 0,
          channel: 'inst'
        });
        if (isClimax && step % 2 === 0) {
          this._tone(freq * 2, track.tempoMs / 1350, {
            type: 'triangle',
            volume: 0.03,
            channel: 'inst'
          });
        }
      }

      // 2) Bassline (every 2 steps, transposed if remix)
      if (step % 2 === 0) {
        const bassFreq = track.bass[(step / 2) % track.bass.length] * ratio;
        this._tone(bassFreq, track.tempoMs / 560, {
          type: track.bassType,
          volume: 0.095,
          channel: 'inst'
        });
      }

      // 3) Chord Stabs (every 4 steps)
      if (step % 4 === 0) {
        const chord = track.chords[(step / 4) % track.chords.length];
        chord.forEach((f) => {
          this._tone(f * ratio, track.tempoMs / 390, {
            type: 'triangle',
            volume: isClimax ? 0.036 : 0.026,
            channel: 'inst'
          });
        });
      }

      // 4) Distinct Drum Groove per Song!
      const g = track.groove || 'fourOnFloor';
      if (g === 'jerseyBounce') {
        if (stepInBar === 0 || stepInBar === 4 || stepInBar === 8 || stepInBar === 11 || stepInBar === 14) {
          this._kick(0, isClimax ? 0.2 : 0.16, 'inst');
        }
        if (stepInBar === 4 || stepInBar === 12) {
          this._snare(0, 0.075, 'inst');
        } else if (step % 2 === 1) {
          this._filteredNoise(0.03, 0.028, 0, 'highpass', 5800, 'inst');
        }
      } else if (g === 'trapDrop') {
        if (stepInBar === 0 || stepInBar === 6 || stepInBar === 10) {
          this._kick(0, 0.22, 'inst');
        }
        if (stepInBar === 4 || stepInBar === 12) {
          this._snare(0, 0.11, 'inst');
        }
        if (isClimax || step % 2 === 0) {
          this._filteredNoise(0.025, 0.03, 0, 'highpass', 6400, 'inst');
        }
      } else if (g === 'drivingRock') {
        if (stepInBar === 0 || stepInBar === 2 || stepInBar === 8 || stepInBar === 10) {
          this._kick(0, 0.18, 'inst');
        }
        if (stepInBar === 4 || stepInBar === 12 || (isClimax && stepInBar === 15)) {
          this._snare(0, 0.095, 'inst');
        }
        this._filteredNoise(0.03, 0.028, 0, 'highpass', 5000, 'inst');
      } else if (g === 'funkyDisco') {
        if (step % 4 === 0) this._kick(0, 0.17, 'inst');
        if (step % 4 === 2) this._snare(0, 0.085, 'inst');
        if (step % 2 === 1) this._filteredNoise(0.045, 0.04, 0, 'highpass', 4800, 'inst');
      } else if (g === 'balladPulse') {
        if (stepInBar === 0 || stepInBar === 10) this._kick(0, 0.15, 'inst');
        if (stepInBar === 4 || stepInBar === 12) this._snare(0, 0.06, 'inst');
        if (isClimax && step % 4 === 2) {
          this._filteredNoise(0.04, 0.025, 0, 'highpass', 4200, 'inst');
        }
      } else if (g === 'syncoBeat') {
        if (stepInBar === 0 || stepInBar === 7 || stepInBar === 10) this._kick(0, 0.19, 'inst');
        if (stepInBar === 4 || stepInBar === 12) this._snare(0, 0.09, 'inst');
        if (step % 2 === 1) this._filteredNoise(0.03, 0.032, 0, 'highpass', 5500, 'inst');
      } else {
        const beatInBar = step % 4;
        if (beatInBar === 0) {
          this._kick(0, isClimax ? 0.2 : 0.16, 'inst');
        } else if (beatInBar === 2) {
          this._snare(0, isClimax ? 0.095 : 0.075, 'inst');
        } else {
          this._filteredNoise(0.035, isClimax ? 0.036 : 0.024, 0, 'highpass', 5400, 'inst');
        }
      }

      this.bgmStep += 1;
    };

    tick();
    this.bgmTimer = setInterval(tick, track.tempoMs);
  }

  stopStageBgm() {
    if (this.bgmTimer) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const sound = new SoundEngine();
