/**
 * On-device, privacy-preserving language learning for faster communication.
 *
 * What it learns (only when the user speaks a message, and only if learning is enabled):
 *   - unigrams: how often each word is used
 *   - bigrams:  which word tends to follow which (next-word prediction)
 *   - phrases:  whole messages the user says repeatedly ("Frequent" list)
 *
 * Every count is an *exponentially decayed* count with a 30-day half-life, so the model
 * follows the user's life (a hospital stay, a new grandchild) instead of being dominated
 * by stale history. Nothing leaves the device.
 *
 * IMPORTANT design rule (see docs/RESEARCH.md): learned data only changes the *contents*
 * of the suggestion strip and the Frequent list, which live in fixed places. It never
 * re-orders core or topic buttons, because stable positions are what make AAC fast.
 */

export const HALF_LIFE_MS = 30 * 24 * 60 * 60 * 1000;
const MAX_UNIGRAMS = 4000;
const MAX_BIGRAM_HEADS = 2000;
const MAX_BIGRAM_TAILS = 40;
const MAX_PHRASES = 300;

export interface Counter {
  /** decayed count, as of `t` */
  s: number;
  /** last update, epoch ms */
  t: number;
}

export interface LearningData {
  version: 1;
  /** key: lowercase word */
  unigrams: Record<string, Counter & { w: string }>;
  /** key: lowercase previous word ('^' = start of message) → lowercase next word */
  bigrams: Record<string, Record<string, Counter>>;
  /** key: normalised message */
  phrases: Record<string, Counter & { text: string }>;
}

export function emptyLearning(): LearningData {
  return { version: 1, unigrams: {}, bigrams: {}, phrases: {} };
}

export function decayed(c: Counter | undefined, now: number): number {
  if (!c) return 0;
  const dt = Math.max(0, now - c.t);
  return c.s * Math.pow(0.5, dt / HALF_LIFE_MS);
}

function bump<T extends Counter>(c: T | undefined, now: number, init: Omit<T, 's' | 't'>): T {
  return { ...(init as T), ...(c ?? {}), s: decayed(c, now) + 1, t: now };
}

/** Lowercase key for a word, with surrounding punctuation removed. */
export function wordKey(word: string): string {
  return word
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, '');
}

/** Split a message into words (keeps apostrophes, drops punctuation-only tokens). */
export function tokenize(text: string): string[] {
  return text
    .split(/\s+/)
    .map((t) => t.replace(/[’‘]/g, "'").replace(/^[^\p{L}\p{N}']+|[^\p{L}\p{N}']+$/gu, ''))
    .filter(Boolean);
}

/** "i" → "I", "i'm" → "I'm"; other words keep the form the user last used. */
export function displayForm(word: string): string {
  if (/^i('|$)/.test(word)) return 'I' + word.slice(1);
  return word;
}

export function normalisePhrase(text: string): string {
  return text.trim().replace(/\s+/g, ' ').toLowerCase();
}

/** Learn from a message the user actually spoke. Returns a new object (immutable update). */
export function learnMessage(data: LearningData, text: string, now = Date.now()): LearningData {
  const words = tokenize(text);
  if (words.length === 0) return data;

  const unigrams = { ...data.unigrams };
  const bigrams = { ...data.bigrams };
  let prev = '^';
  for (const raw of words) {
    const key = wordKey(raw);
    if (!key) continue;
    unigrams[key] = bump(unigrams[key], now, { w: displayForm(raw) });
    // Keep the most recent surface form (e.g. a name the user capitalises).
    unigrams[key].w = displayForm(raw);
    const tails = { ...(bigrams[prev] ?? {}) };
    tails[key] = bump(tails[key], now, {});
    bigrams[prev] = pruneRecord(tails, MAX_BIGRAM_TAILS, now);
    prev = key;
  }

  const phrases = { ...data.phrases };
  const norm = normalisePhrase(text);
  if (words.length >= 2 || text.trim().length > 12) {
    phrases[norm] = bump(phrases[norm], now, { text: text.trim() });
    phrases[norm].text = text.trim();
  }

  return {
    version: 1,
    unigrams: pruneRecord(unigrams, MAX_UNIGRAMS, now),
    bigrams: pruneRecord(bigrams, MAX_BIGRAM_HEADS, now, (tails) =>
      Object.values(tails).reduce((a, c) => a + decayed(c, now), 0),
    ),
    phrases: pruneRecord(phrases, MAX_PHRASES, now),
  };
}

function pruneRecord<V>(
  rec: Record<string, V>,
  max: number,
  now: number,
  score: (v: V) => number = (v) => decayed(v as unknown as Counter, now),
): Record<string, V> {
  const keys = Object.keys(rec);
  if (keys.length <= max) return rec;
  const kept = keys
    .map((k) => [k, score(rec[k]!)] as const)
    .sort((a, b) => b[1] - a[1])
    .slice(0, max);
  return Object.fromEntries(kept.map(([k]) => [k, rec[k]!]));
}

export interface PredictContext {
  /** Words already in the message (committed). */
  previous: string[];
  /** Letters typed so far for the current word ('' when not typing). */
  prefix: string;
}

const BIGRAM_WEIGHT = 4;
const UNIGRAM_WEIGHT = 1;
/** Base-list prior; small enough that any word the user has used once outranks it. */
const PRIOR_WEIGHT = 0.6;

/**
 * Rank candidate words for the suggestion strip.
 * - With a prefix: completions of the current word.
 * - Without a prefix: next-word predictions.
 */
export function predict(
  data: LearningData,
  baseWords: readonly string[],
  ctx: PredictContext,
  limit: number,
  now = Date.now(),
): string[] {
  const prefix = wordKey(ctx.prefix);
  const prevRaw = ctx.previous[ctx.previous.length - 1];
  const prev = prevRaw ? wordKey(prevRaw) : '^';
  const tails = data.bigrams[prev] ?? {};
  const scores = new Map<string, { score: number; form: string }>();

  const add = (key: string, score: number, form: string) => {
    if (!key || (prefix && !key.startsWith(prefix))) return;
    if (prefix && key === prefix && score < 1) return; // don't suggest what's already typed, unless learned
    const cur = scores.get(key);
    if (cur) cur.score += score;
    else scores.set(key, { score, form });
  };

  for (const [key, c] of Object.entries(tails)) {
    const form = data.unigrams[key]?.w ?? displayForm(key);
    add(key, BIGRAM_WEIGHT * decayed(c, now), form);
  }
  for (const [key, c] of Object.entries(data.unigrams)) {
    add(key, UNIGRAM_WEIGHT * decayed(c, now), c.w);
  }
  const n = baseWords.length;
  baseWords.forEach((w, rank) => {
    const key = wordKey(w);
    // Smooth rank prior: 0.6 for the top word, decaying towards ~0.05.
    add(key, PRIOR_WEIGHT * (1 - rank / (n + 1)) ** 3 + 0.01, displayForm(w));
  });

  return [...scores.entries()]
    .sort((a, b) => b[1].score - a[1].score || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([, v]) => v.form);
}

/** Messages the user has said at least `minCount` times, most frequent/recent first. */
export function frequentPhrases(data: LearningData, limit: number, minCount = 2, now = Date.now()): string[] {
  return Object.values(data.phrases)
    .filter((p) => p.s >= minCount - 1e-9 || decayed(p, now) >= minCount * 0.75)
    .sort((a, b) => decayed(b, now) - decayed(a, now))
    .slice(0, limit)
    .map((p) => p.text);
}

/** Defensive parse for data coming from storage or a backup file. */
export function parseLearning(input: unknown): LearningData {
  if (
    input &&
    typeof input === 'object' &&
    (input as LearningData).version === 1 &&
    typeof (input as LearningData).unigrams === 'object' &&
    typeof (input as LearningData).bigrams === 'object' &&
    typeof (input as LearningData).phrases === 'object'
  ) {
    return input as LearningData;
  }
  return emptyLearning();
}
