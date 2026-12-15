import type { VocabItem, WordClass } from './types';

/**
 * Core vocabulary.
 *
 * Core words are the small set of words (a few hundred) that make up roughly 80% of what
 * people say, across topics and ages (Banajee et al. 2003; Beukelman et al.; Van Tatenhove).
 * They are mostly pronouns, verbs, describing words and little words — not nouns.
 *
 * Clinical principle implemented here — CONSISTENT MOTOR PLANNING:
 * every core word has a fixed cell for a given grid size. Positions are authored by hand
 * (see `CORE_LAYOUTS`) and NEVER re-ordered by usage. Adaptive "learning" happens only in
 * the separate suggestion strip and the Frequent phrases list. Moving buttons around
 * defeats motor automaticity and forces visual search on every selection.
 *
 * Columns follow left-to-right sentence order (who → doing → describing → little words →
 * social), as recommended by the Fitzgerald Key.
 */

const W = (label: string, wordClass: WordClass, speak?: string): VocabItem => ({
  id: `core:${label.toLowerCase()}`,
  label,
  wordClass,
  ...(speak ? { speak } : {}),
});

const words: VocabItem[] = [
  // pronouns / people
  W('I', 'pronoun'),
  W('you', 'pronoun'),
  W('it', 'pronoun'),
  W('we', 'pronoun'),
  W('he', 'pronoun'),
  W('she', 'pronoun'),
  W('they', 'pronoun'),
  W('me', 'pronoun'),
  W('my', 'pronoun'),
  W('your', 'pronoun'),
  // determiners
  W('that', 'determiner'),
  W('this', 'determiner'),
  W('the', 'determiner'),
  W('a', 'determiner'),
  // conjunction
  W('and', 'conjunction'),
  // questions
  W('what', 'question'),
  W('where', 'question'),
  W('who', 'question'),
  W('when', 'question'),
  W('why', 'question'),
  W('how', 'question'),
  // verbs
  W('want', 'verb'),
  W('need', 'verb'),
  W('help', 'verb'),
  W('is', 'verb'),
  W('can', 'verb'),
  W('have', 'verb'),
  W('will', 'verb'),
  W('go', 'verb'),
  W('get', 'verb'),
  W('do', 'verb'),
  W('make', 'verb'),
  W('put', 'verb'),
  W('stop', 'negation'),
  W('like', 'verb'),
  W('feel', 'verb'),
  W('think', 'verb'),
  W('know', 'verb'),
  W('look', 'verb'),
  W('come', 'verb'),
  W('eat', 'verb'),
  W('drink', 'verb'),
  W('sleep', 'verb'),
  W('hurt', 'verb'),
  W('play', 'verb'),
  W('turn', 'verb'),
  W('open', 'verb'),
  W('say', 'verb'),
  W('give', 'verb'),
  // describing
  W('good', 'adjective'),
  W('bad', 'adjective'),
  W('more', 'adjective'),
  W('big', 'adjective'),
  W('little', 'adjective'),
  W('hot', 'adjective'),
  W('cold', 'adjective'),
  W('different', 'adjective'),
  // little words
  W('in', 'preposition'),
  W('on', 'preposition'),
  W('to', 'preposition'),
  W('up', 'preposition'),
  W('down', 'preposition'),
  W('with', 'preposition'),
  W('here', 'adverb'),
  W('now', 'adverb'),
  // social / negation
  W('yes', 'social'),
  W('no', 'negation'),
  W('not', 'negation'),
  W('please', 'social'),
  W('thank you', 'social'),
  W('sorry', 'social'),
  W('done', 'social'),
];

export const CORE_WORDS: Record<string, VocabItem> = Object.fromEntries(
  words.map((w) => [w.label.toLowerCase(), w]),
);

export type GridSize = 'large' | 'standard' | 'more' | 'most';

export interface GridSpec {
  id: GridSize;
  label: string;
  description: string;
  cols: number;
  rows: number;
}

export const GRID_SIZES: GridSpec[] = [
  { id: 'large', label: 'Largest buttons', description: '16 words · 4 × 4', cols: 4, rows: 4 },
  { id: 'standard', label: 'Large buttons', description: '30 words · 5 × 6', cols: 5, rows: 6 },
  { id: 'more', label: 'More words', description: '48 words · 8 × 6', cols: 8, rows: 6 },
  { id: 'most', label: 'Most words', description: '70 words · 10 × 7', cols: 10, rows: 7 },
];

/**
 * Hand-authored layouts, one per grid size. Each string is a row; cells are separated by `|`.
 * Words that appear in a smaller layout keep the same *relative* region (pronouns left,
 * social right) in larger layouts so moving up a size is as easy as possible.
 */
const LAYOUT_SOURCE: Record<GridSize, string[]> = {
  large: [
    'I     | want | help | yes',
    'you   | need | stop | no',
    'it    | like | more | not',
    'what  | go   | done | please',
  ],
  standard: [
    'I     | want | go   | more  | yes',
    'you   | need | help | good  | no',
    'it    | like | do   | bad   | not',
    'we    | feel | get  | to    | please',
    'what  | is   | stop | in    | thank you',
    'where | can  | make | the   | done',
  ],
  more: [
    'I   | my   | what  | want | go   | like  | good | yes',
    'you | your | where | need | get  | feel  | bad  | no',
    'it  | that | who   | help | do   | think | more | not',
    'we  | they | when  | is   | make | know  | to   | please',
    'he  | the  | why   | can  | put  | look  | in   | thank you',
    'she | and  | how   | have | stop | come  | on   | done',
  ],
  most: [
    'I    | my   | what  | want | go   | like  | eat   | good      | in   | yes',
    'you  | your | where | need | get  | feel  | drink | bad       | on   | no',
    'it   | that | who   | help | do   | think | sleep | more      | to   | not',
    'we   | this | when  | is   | make | know  | hurt  | big       | up   | please',
    'he   | the  | why   | can  | put  | look  | play  | little    | down | thank you',
    'she  | a    | how   | have | stop | come  | turn  | hot       | with | sorry',
    'they | and  | me    | will | open | say   | give  | different | here | done',
  ],
};

function parseLayout(rows: string[]): VocabItem[] {
  return rows.flatMap((row) =>
    row.split('|').map((cell) => {
      const key = cell.trim().toLowerCase();
      const item = CORE_WORDS[key];
      if (!item) throw new Error(`Unknown core word in layout: "${key}"`);
      return item;
    }),
  );
}

export const CORE_LAYOUTS: Record<GridSize, VocabItem[]> = {
  large: parseLayout(LAYOUT_SOURCE.large),
  standard: parseLayout(LAYOUT_SOURCE.standard),
  more: parseLayout(LAYOUT_SOURCE.more),
  most: parseLayout(LAYOUT_SOURCE.most),
};

export function gridSpec(size: GridSize): GridSpec {
  return GRID_SIZES.find((g) => g.id === size) ?? GRID_SIZES[1]!;
}
