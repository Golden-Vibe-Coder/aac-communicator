import type { GridSize } from '../data/coreVocabulary';
import type { VoiceSettings } from '../lib/speech';

/**
 * Touch access ("activation") options, modelled on AAC device access settings
 * (Tobii Dynavox "touch enter / touch exit", Apple Touch Accommodations
 * "Hold Duration", "Ignore Repeat" and "Tap Assistance"):
 *
 *  - release: select when the finger lifts (default; forgiving — the user can land, check, lift).
 *  - press:   select immediately on touch (fastest, for accurate users).
 *  - hold:    select only after the finger stays down for `holdMs` (for tremor / accidental touches).
 */
export type ActivationMode = 'release' | 'press' | 'hold';

/**
 * Which button counts when the finger slides between touch-down and lift-off.
 *  - first: the button first touched (Apple "Use Initial Touch Location") — best for tremor.
 *  - last:  the button under the finger when it lifts ("touch exit") — lets users correct by sliding.
 */
export type SelectionPoint = 'first' | 'last';

export type Theme = 'system' | 'light' | 'dark' | 'contrast';
export type KeyboardLayout = 'qwerty' | 'abc';

export interface Settings {
  voice: VoiceSettings;
  /** Speak each word/key as it is selected (in addition to adding it to the message). */
  speakOnSelect: boolean;
  /** When typing, speak letter names. */
  speakLetters: boolean;
  /** When typing, speak the finished word after Space. */
  speakWordOnSpace: boolean;
  /** Empty the message bar after it has been spoken. */
  clearAfterSpeak: boolean;
  /** Pre-stored phrases also go into the message bar (otherwise they're spoken immediately only). */
  phrasesToMessage: boolean;

  activation: ActivationMode;
  selectionPoint: SelectionPoint;
  holdMs: number;
  /** Ignore further selections within this many ms (tremor / bounce). 0 = off. */
  ignoreRepeatMs: number;
  haptics: boolean;

  gridSize: GridSize;
  keyboardLayout: KeyboardLayout;
  theme: Theme;
  /** 1 = default. Multiplies all button label sizes. */
  textScale: number;
  showSymbols: boolean;
  colorCoding: boolean;
  reduceMotion: boolean;

  /** Learn from spoken messages to improve suggestions. */
  learning: boolean;
}

/** Device-aware defaults, decided once on first run and then left alone (motor planning). */
export function defaultSettings(viewport = typeof window !== 'undefined' ? { w: window.innerWidth, h: window.innerHeight } : { w: 1024, h: 768 }): Settings {
  const shortSide = Math.min(viewport.w, viewport.h);
  const isPhone = shortSide < 600;
  return {
    voice: { voiceURI: null, rate: 1, pitch: 1, volume: 1 },
    speakOnSelect: true,
    speakLetters: true,
    speakWordOnSpace: true,
    clearAfterSpeak: false,
    phrasesToMessage: false,

    activation: 'release',
    selectionPoint: 'first',
    holdMs: 400,
    ignoreRepeatMs: 150,
    haptics: true,

    gridSize: isPhone ? 'standard' : 'more',
    // 10-key QWERTY rows are ~38px wide on a phone; the ABC layout gives keys ~60% wider.
    keyboardLayout: isPhone ? 'abc' : 'qwerty',
    theme: 'system',
    textScale: 1,
    showSymbols: true,
    colorCoding: true,
    reduceMotion: false,

    learning: true,
  };
}

/** Merge stored settings over defaults so new settings get sensible values after upgrades. */
export function parseSettings(raw: unknown): Settings {
  const d = defaultSettings();
  if (!raw || typeof raw !== 'object') return d;
  const r = raw as Partial<Settings>;
  return { ...d, ...r, voice: { ...d.voice, ...(r.voice ?? {}) } };
}
