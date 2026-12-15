/**
 * Text-to-speech using the Web Speech API (speechSynthesis), which uses the voices built
 * into the operating system — on iPhone/iPad these include high-quality "Enhanced" and
 * "Premium" voices and the user's Personal Voice (if they allow it in iOS Settings).
 *
 * Platform quirks handled here (see docs/RESEARCH.md for sources):
 *  - iOS/Safari only speaks when `speak()` is called synchronously inside a user gesture.
 *    We therefore never defer speaking with timers or promises.
 *  - `getVoices()` is often empty on first call and `voiceschanged` is unreliable on Safari,
 *    so we re-query voices on every speak and whenever the settings screen opens.
 *  - Utterances can be garbage-collected mid-speech in some engines (onend never fires);
 *    we keep strong references until they finish.
 *  - Chrome stops long utterances after ~15 s; we split text into sentence-sized chunks.
 *  - A device on silent/mute may produce no speech on iOS — surfaced in the help text.
 */

export interface VoiceSettings {
  voiceURI: string | null;
  /** 0.5–2, 1 = normal */
  rate: number;
  /** 0.5–2, 1 = normal */
  pitch: number;
  /** 0–1 */
  volume: number;
}

export interface VoiceInfo {
  uri: string;
  name: string;
  lang: string;
  local: boolean;
  quality: 'premium' | 'enhanced' | 'standard';
}

type Listener = () => void;

const LETTER_NAMES: Record<string, string> = {
  a: 'ay', b: 'bee', c: 'see', d: 'dee', e: 'ee', f: 'eff', g: 'gee', h: 'aitch', i: 'eye',
  j: 'jay', k: 'kay', l: 'el', m: 'em', n: 'en', o: 'oh', p: 'pee', q: 'cue', r: 'ar',
  s: 'ess', t: 'tee', u: 'you', v: 'vee', w: 'double you', x: 'ex', y: 'why', z: 'zee',
};

/** What to say for a single typed character. Letter names are spelled phonetically so every
 * voice says the letter's name rather than reading "a" as the article. */
export function spokenCharacter(ch: string): string {
  const lower = ch.toLowerCase();
  if (LETTER_NAMES[lower]) return LETTER_NAMES[lower];
  const symbols: Record<string, string> = {
    ' ': 'space', '.': 'period', ',': 'comma', '?': 'question mark', '!': 'exclamation mark',
    "'": 'apostrophe', '-': 'dash', '@': 'at', '$': 'dollar', '%': 'percent', ':': 'colon',
  };
  return symbols[ch] ?? ch;
}

function classify(v: SpeechSynthesisVoice): VoiceInfo['quality'] {
  const n = v.name.toLowerCase();
  if (/premium|neural|natural/.test(n)) return 'premium';
  if (/enhanced|online|google/.test(n)) return 'enhanced';
  return 'standard';
}

const QUALITY_RANK = { premium: 0, enhanced: 1, standard: 2 } as const;

/** Some engines (notably Apple) ship novelty voices that are a poor default. */
const NOVELTY = /albert|bad news|bahh|bells|boing|bubbles|cellos|good news|jester|organ|superstar|trinoids|whisper|wobble|zarvox|deranged|hysterical|pipe organ/i;

export function splitIntoChunks(text: string, maxLen = 180): string[] {
  const sentences = text.match(/[^.!?]+[.!?]*\s*/g) ?? [text];
  const chunks: string[] = [];
  for (const s of sentences) {
    const t = s.trim();
    if (!t) continue;
    if (t.length <= maxLen) {
      chunks.push(t);
      continue;
    }
    // Long sentence without punctuation: break on word boundaries.
    let cur = '';
    for (const word of t.split(/\s+/)) {
      if ((cur + ' ' + word).trim().length > maxLen && cur) {
        chunks.push(cur);
        cur = word;
      } else cur = (cur + ' ' + word).trim();
    }
    if (cur) chunks.push(cur);
  }
  return chunks;
}

export class SpeechEngine {
  private synth: SpeechSynthesis | null;
  private voices: SpeechSynthesisVoice[] = [];
  private listeners = new Set<Listener>();
  private live = new Set<SpeechSynthesisUtterance>();
  private speakingListeners = new Set<(speaking: boolean) => void>();

  constructor(win: (Window & typeof globalThis) | undefined = typeof window === 'undefined' ? undefined : window) {
    this.synth = win && 'speechSynthesis' in win ? win.speechSynthesis : null;
    if (this.synth) {
      this.refreshVoices();
      this.synth.addEventListener?.('voiceschanged', () => this.refreshVoices());
    }
  }

  get supported(): boolean {
    return this.synth !== null;
  }

  refreshVoices(): void {
    if (!this.synth) return;
    const next = this.synth.getVoices();
    if (next.length !== this.voices.length || next.some((v, i) => v.voiceURI !== this.voices[i]?.voiceURI)) {
      this.voices = next;
      this.listeners.forEach((l) => l());
    }
  }

  onVoicesChanged(l: Listener): () => void {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  }

  onSpeakingChanged(l: (speaking: boolean) => void): () => void {
    this.speakingListeners.add(l);
    return () => this.speakingListeners.delete(l);
  }

  /** Voices for display, best first, current language first. */
  listVoices(preferredLang = typeof navigator !== 'undefined' ? navigator.language : 'en-US'): VoiceInfo[] {
    const base = preferredLang.split('-')[0]!.toLowerCase();
    return this.voices
      .filter((v) => !NOVELTY.test(v.name))
      .map((v): VoiceInfo => ({ uri: v.voiceURI, name: v.name, lang: v.lang, local: v.localService, quality: classify(v) }))
      .sort((a, b) => {
        const la = a.lang.toLowerCase().startsWith(base) ? 0 : 1;
        const lb = b.lang.toLowerCase().startsWith(base) ? 0 : 1;
        return la - lb || QUALITY_RANK[a.quality] - QUALITY_RANK[b.quality] || a.name.localeCompare(b.name);
      });
  }

  /** Resolve the voice to use: the chosen one if still installed, else the best for the language. */
  resolveVoice(voiceURI: string | null): SpeechSynthesisVoice | null {
    if (this.voices.length === 0) this.refreshVoices();
    if (voiceURI) {
      const chosen = this.voices.find((v) => v.voiceURI === voiceURI);
      if (chosen) return chosen;
    }
    const best = this.listVoices()[0];
    const fallback = best ? this.voices.find((v) => v.voiceURI === best.uri) : undefined;
    return fallback ?? this.voices.find((v) => v.default) ?? null;
  }

  /**
   * Speak text. Must be called synchronously from a user gesture handler on iOS.
   * By default any current speech is interrupted, so the newest tap is always heard
   * immediately (users should never wait for a previous word to finish).
   */
  speak(text: string, settings: VoiceSettings, opts: { interrupt?: boolean } = {}): void {
    const synth = this.synth;
    if (!synth) return;
    const clean = text.trim();
    if (!clean) return;
    if (opts.interrupt !== false && (synth.speaking || synth.pending)) synth.cancel();
    // iOS sometimes leaves the engine paused after an interruption (e.g. a phone call).
    if (synth.paused) synth.resume();

    const voice = this.resolveVoice(settings.voiceURI);
    const chunks = splitIntoChunks(clean);
    chunks.forEach((chunk, i) => {
      const u = new SpeechSynthesisUtterance(chunk);
      if (voice) {
        u.voice = voice;
        u.lang = voice.lang;
      }
      u.rate = clamp(settings.rate, 0.5, 2);
      u.pitch = clamp(settings.pitch, 0.5, 2);
      u.volume = clamp(settings.volume, 0, 1);
      const done = () => {
        this.live.delete(u);
        if (this.live.size === 0) this.emitSpeaking(false);
      };
      u.onend = done;
      u.onerror = done;
      this.live.add(u);
      if (i === 0) this.emitSpeaking(true);
      synth.speak(u);
    });
  }

  cancel(): void {
    if (!this.synth) return;
    this.synth.cancel();
    this.live.clear();
    this.emitSpeaking(false);
  }

  private emitSpeaking(v: boolean) {
    this.speakingListeners.forEach((l) => l(v));
  }
}

function clamp(n: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, Number.isFinite(n) ? n : 1));
}

export const speech = new SpeechEngine();
