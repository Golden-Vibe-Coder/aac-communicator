import { describe, expect, it, vi } from 'vitest';
import { SpeechEngine, splitIntoChunks, spokenCharacter } from './speech';

class FakeUtterance {
  voice: unknown = null;
  lang = '';
  rate = 1;
  pitch = 1;
  volume = 1;
  onend: (() => void) | null = null;
  onerror: (() => void) | null = null;
  constructor(public text: string) {}
}

function fakeWindow(voices: Array<Partial<SpeechSynthesisVoice>>) {
  const spoken: FakeUtterance[] = [];
  const synth = {
    speaking: false,
    pending: false,
    paused: false,
    getVoices: () => voices as SpeechSynthesisVoice[],
    speak: vi.fn((u: FakeUtterance) => spoken.push(u)),
    cancel: vi.fn(),
    resume: vi.fn(),
    addEventListener: vi.fn(),
  };
  (globalThis as unknown as { SpeechSynthesisUtterance: unknown }).SpeechSynthesisUtterance = FakeUtterance;
  return { win: { speechSynthesis: synth } as unknown as Window & typeof globalThis, synth, spoken };
}

const settings = { voiceURI: null, rate: 1, pitch: 1, volume: 1 };

describe('spokenCharacter', () => {
  it('spells letter names so voices do not read "a" as the article', () => {
    expect(spokenCharacter('a')).toBe('ay');
    expect(spokenCharacter('W')).toBe('double you');
    expect(spokenCharacter('?')).toBe('question mark');
    expect(spokenCharacter('7')).toBe('7');
  });
});

describe('splitIntoChunks', () => {
  it('splits by sentence and caps long runs', () => {
    expect(splitIntoChunks('Hi. How are you? Fine!')).toEqual(['Hi.', 'How are you?', 'Fine!']);
    const long = Array.from({ length: 100 }, () => 'word').join(' ');
    expect(splitIntoChunks(long, 50).every((c) => c.length <= 50)).toBe(true);
  });
});

describe('SpeechEngine', () => {
  it('prefers premium/enhanced voices in the user language and skips novelty voices', () => {
    const { win } = fakeWindow([
      { voiceURI: 'z', name: 'Zarvox', lang: 'en-US', localService: true },
      { voiceURI: 'f', name: 'Thomas', lang: 'fr-FR', localService: true },
      { voiceURI: 's', name: 'Samantha', lang: 'en-US', localService: true },
      { voiceURI: 'p', name: 'Ava (Premium)', lang: 'en-US', localService: true },
    ]);
    const e = new SpeechEngine(win);
    const list = e.listVoices('en-US');
    expect(list.map((v) => v.uri)).toEqual(['p', 's', 'f']);
    expect(e.resolveVoice(null)?.voiceURI).toBe('p');
    expect(e.resolveVoice('s')?.voiceURI).toBe('s');
    expect(e.resolveVoice('missing')?.voiceURI).toBe('p');
  });

  it('speaks synchronously, interrupting current speech', () => {
    const { win, synth, spoken } = fakeWindow([{ voiceURI: 's', name: 'Samantha', lang: 'en-US', localService: true }]);
    const e = new SpeechEngine(win);
    synth.speaking = true;
    e.speak('Hello there. Bye.', { ...settings, rate: 5 });
    expect(synth.cancel).toHaveBeenCalled();
    expect(spoken.map((u) => u.text)).toEqual(['Hello there.', 'Bye.']);
    expect(spoken[0]!.rate).toBe(2);
    expect(spoken[0]!.lang).toBe('en-US');
  });

  it('does nothing when unsupported', () => {
    const e = new SpeechEngine({} as Window & typeof globalThis);
    expect(e.supported).toBe(false);
    expect(() => e.speak('hi', settings)).not.toThrow();
  });
});
