import { describe, expect, it } from 'vitest';
import { HALF_LIFE_MS, decayed, emptyLearning, frequentPhrases, learnMessage, predict, tokenize, wordKey } from './predictor';

const BASE = ['I', 'you', 'the', 'want', 'water', 'what', 'wait', 'coffee'];

describe('tokenize / wordKey', () => {
  it('splits on whitespace and strips punctuation but keeps apostrophes', () => {
    expect(tokenize("Hello, I'm  here!")).toEqual(['Hello', "I'm", 'here']);
    expect(wordKey('Water?')).toBe('water');
    expect(wordKey('don’t')).toBe("don't");
  });
});

describe('decayed counts', () => {
  it('halve after one half-life', () => {
    expect(decayed({ s: 4, t: 0 }, HALF_LIFE_MS)).toBeCloseTo(2);
  });
});

describe('learnMessage', () => {
  it('records unigrams, bigrams and phrases', () => {
    const d = learnMessage(emptyLearning(), 'I want coffee', 1000);
    expect(Object.keys(d.unigrams).sort()).toEqual(['coffee', 'i', 'want']);
    expect(d.unigrams.i!.w).toBe('I');
    expect(d.bigrams['^']!.i).toBeDefined();
    expect(d.bigrams.want!.coffee!.s).toBe(1);
    expect(d.phrases['i want coffee']!.text).toBe('I want coffee');
  });

  it('does not store single short words as phrases', () => {
    const d = learnMessage(emptyLearning(), 'yes', 1);
    expect(Object.keys(d.phrases)).toHaveLength(0);
  });

  it('is immutable', () => {
    const a = emptyLearning();
    learnMessage(a, 'hello there', 1);
    expect(a.unigrams).toEqual({});
  });
});

describe('predict', () => {
  it('falls back to the base list by rank', () => {
    expect(predict(emptyLearning(), BASE, { previous: [], prefix: '' }, 3)).toEqual(['I', 'you', 'the']);
  });

  it('completes the current word from the base list', () => {
    expect(predict(emptyLearning(), BASE, { previous: [], prefix: 'wa' }, 3)).toEqual(['want', 'water', 'wait']);
  });

  it('learned next words outrank the base list', () => {
    const now = 10_000;
    let d = emptyLearning();
    d = learnMessage(d, 'I want coffee', now);
    d = learnMessage(d, 'I want coffee', now);
    const next = predict(d, BASE, { previous: ['I', 'want'], prefix: '' }, 3, now);
    expect(next[0]).toBe('coffee');
  });

  it('personal words are completed with their learned casing', () => {
    const d = learnMessage(emptyLearning(), 'call Sarah please', 1);
    expect(predict(d, BASE, { previous: ['call'], prefix: 'sa' }, 3, 1)[0]).toBe('Sarah');
  });

  it('recent usage beats old usage', () => {
    let d = emptyLearning();
    for (let i = 0; i < 3; i++) d = learnMessage(d, 'want water', 0);
    d = learnMessage(d, 'want wait', HALF_LIFE_MS * 3);
    const r = predict(d, [], { previous: ['want'], prefix: '' }, 2, HALF_LIFE_MS * 3);
    expect(r[0]).toBe('wait');
  });
});

describe('frequentPhrases', () => {
  it('lists only repeated messages, most frequent first', () => {
    let d = emptyLearning();
    d = learnMessage(d, 'I need help', 1);
    d = learnMessage(d, 'Turn on the TV', 1);
    d = learnMessage(d, 'Turn on the TV', 2);
    d = learnMessage(d, 'Turn on the TV', 3);
    d = learnMessage(d, 'I need help', 4);
    expect(frequentPhrases(d, 5, 2, 5)).toEqual(['Turn on the TV', 'I need help']);
  });
});
