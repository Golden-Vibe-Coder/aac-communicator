/**
 * Shared vocabulary types.
 *
 * The model deliberately mirrors the Open Board Format (OBF, https://www.openboardformat.org)
 * closely enough that boards can be exported/imported losslessly for the fields we use
 * (label, vocalization, colours, grid order, links to other boards).
 */

/**
 * Word classes used for colour coding. The palette follows the Modified Fitzgerald Key,
 * the most widely used AAC colour convention. Colour is always *supplementary*: every
 * button also has a text label, so nothing relies on colour alone (WCAG 1.4.1).
 */
export type WordClass =
  | 'pronoun' // people & pronouns — yellow
  | 'verb' // actions — green
  | 'noun' // things, places — orange
  | 'adjective' // describing words — blue
  | 'adverb' // brown
  | 'preposition' // location words — pink
  | 'social' // greetings, politeness — pink
  | 'question' // wh- words — purple
  | 'negation' // no, not, stop — red
  | 'conjunction' // and, but — white
  | 'determiner' // the, a, that — grey
  | 'misc';

export interface VocabItem {
  /** Stable id. Never change ids of shipped items: learning data and exports refer to them. */
  id: string;
  /** Text shown on the button. */
  label: string;
  /** Text spoken (and added to the message). Defaults to `label`. */
  speak?: string;
  /** Optional emoji symbol. Rendered decoratively (aria-hidden); the label is the accessible name. */
  icon?: string;
  wordClass?: WordClass;
}

export interface TopicBoard {
  id: string;
  label: string;
  icon: string;
  items: VocabItem[];
  /** True for boards created or imported by the user (deletable). */
  custom?: boolean;
}

export interface PhraseItem {
  id: string;
  text: string;
  icon?: string;
}

export interface PhraseCategory {
  id: string;
  label: string;
  icon: string;
  phrases: PhraseItem[];
}
