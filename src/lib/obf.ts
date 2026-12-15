/**
 * Open Board Format (OBF) import/export — the open interchange format for AAC boards
 * (https://www.openboardformat.org, format string "open-board-0.1").
 *
 *  - .obf  = one board as JSON
 *  - .obz  = ZIP package of boards with a manifest.json
 *
 * Export writes a "Home" root board linking to the core board (at the user's grid size),
 * every topic board, every phrase category and the user's own phrases.
 * Import turns each board containing speakable buttons into a custom topic board.
 * Images and sounds are not imported (labels, vocalizations and order are).
 */

import { CORE_LAYOUTS, gridSpec, type GridSize } from '../data/coreVocabulary';
import type { PhraseCategory, TopicBoard, VocabItem, WordClass } from '../data/types';
import { createZip, readZip } from './zip';

export const OBF_FORMAT = 'open-board-0.1';

export interface ObfButton {
  id: string;
  label?: string;
  vocalization?: string;
  background_color?: string;
  border_color?: string;
  load_board?: { id?: string; path?: string; name?: string };
  action?: string;
  [k: string]: unknown;
}

export interface ObfBoard {
  format: string;
  id: string;
  locale?: string;
  name?: string;
  description_html?: string;
  buttons: ObfButton[];
  grid?: { rows: number; columns: number; order: Array<Array<string | null>> };
  images?: unknown[];
  sounds?: unknown[];
  [k: string]: unknown;
}

/** Modified Fitzgerald Key colours as OBF rgb() strings (fill, border). */
const OBF_COLORS: Record<WordClass, [string, string]> = {
  pronoun: ['rgb(255, 240, 160)', 'rgb(200, 170, 0)'],
  verb: ['rgb(204, 240, 200)', 'rgb(60, 150, 60)'],
  noun: ['rgb(255, 214, 170)', 'rgb(220, 120, 20)'],
  adjective: ['rgb(200, 225, 255)', 'rgb(40, 110, 200)'],
  adverb: ['rgb(225, 205, 185)', 'rgb(130, 90, 50)'],
  preposition: ['rgb(255, 210, 230)', 'rgb(200, 70, 130)'],
  social: ['rgb(255, 210, 230)', 'rgb(200, 70, 130)'],
  question: ['rgb(225, 210, 250)', 'rgb(120, 70, 200)'],
  negation: ['rgb(255, 200, 200)', 'rgb(200, 40, 40)'],
  conjunction: ['rgb(255, 255, 255)', 'rgb(150, 150, 150)'],
  determiner: ['rgb(225, 225, 225)', 'rgb(120, 120, 120)'],
  misc: ['rgb(255, 255, 255)', 'rgb(150, 150, 150)'],
};

function itemToButton(item: VocabItem, id: string): ObfButton {
  const [bg, border] = OBF_COLORS[item.wordClass ?? 'misc'];
  const b: ObfButton = { id, label: item.label, background_color: bg, border_color: border };
  if (item.speak && item.speak !== item.label) b.vocalization = item.speak;
  return b;
}

function gridFor(ids: string[], cols: number): ObfBoard['grid'] {
  const rows = Math.max(1, Math.ceil(ids.length / cols));
  const order: Array<Array<string | null>> = [];
  for (let r = 0; r < rows; r++) {
    order.push(Array.from({ length: cols }, (_, c) => ids[r * cols + c] ?? null));
  }
  return { rows, columns: cols, order };
}

function board(id: string, name: string, items: VocabItem[], cols: number): ObfBoard {
  const buttons = items.map((it, i) => itemToButton(it, `${id}-${i + 1}`));
  return {
    format: OBF_FORMAT,
    id,
    locale: 'en',
    name,
    buttons,
    grid: gridFor(buttons.map((b) => b.id), cols),
    images: [],
    sounds: [],
  };
}

export interface ExportInput {
  gridSize: GridSize;
  topics: TopicBoard[];
  phraseCategories: PhraseCategory[];
  myPhrases: Array<{ id: string; text: string }>;
}

export function buildObfBoards(input: ExportInput): { root: ObfBoard; boards: ObfBoard[] } {
  const spec = gridSpec(input.gridSize);
  const boards: ObfBoard[] = [board('core', 'Core words', CORE_LAYOUTS[input.gridSize], spec.cols)];
  for (const t of input.topics) boards.push(board(`topic-${t.id}`, t.label, t.items, 6));
  const phraseBoards = [...input.phraseCategories];
  if (input.myPhrases.length) {
    phraseBoards.push({ id: 'mine', label: 'My phrases', icon: '⭐', phrases: input.myPhrases });
  }
  for (const c of phraseBoards) {
    boards.push(
      board(
        `phrases-${c.id}`,
        `${c.label} phrases`,
        c.phrases.map((p) => ({ id: p.id, label: p.text, wordClass: 'social' as const })),
        3,
      ),
    );
  }
  const rootButtons: ObfButton[] = boards.map((b, i) => ({
    id: `home-${i + 1}`,
    label: b.name ?? b.id,
    background_color: 'rgb(255, 255, 255)',
    border_color: 'rgb(150, 150, 150)',
    load_board: { id: b.id, path: `boards/${b.id}.obf`, name: b.name },
  }));
  const root: ObfBoard = {
    format: OBF_FORMAT,
    id: 'home',
    locale: 'en',
    name: 'Home',
    buttons: rootButtons,
    grid: gridFor(rootButtons.map((b) => b.id), 4),
    images: [],
    sounds: [],
  };
  return { root, boards };
}

export function buildObz(input: ExportInput): Uint8Array {
  const { root, boards } = buildObfBoards(input);
  const enc = new TextEncoder();
  const all = [root, ...boards];
  const manifest = {
    format: OBF_FORMAT,
    root: `boards/${root.id}.obf`,
    paths: {
      boards: Object.fromEntries(all.map((b) => [b.id, `boards/${b.id}.obf`])),
      images: {},
      sounds: {},
    },
  };
  return createZip([
    { name: 'manifest.json', data: enc.encode(JSON.stringify(manifest, null, 2)) },
    ...all.map((b) => ({ name: `boards/${b.id}.obf`, data: enc.encode(JSON.stringify(b, null, 2)) })),
  ]);
}

/** Order buttons by the board's grid if present, else by button order. */
function orderedButtons(b: ObfBoard): ObfButton[] {
  const byId = new Map(b.buttons.map((btn) => [String(btn.id), btn]));
  if (b.grid?.order?.length) {
    const seen = new Set<string>();
    const out: ObfButton[] = [];
    for (const row of b.grid.order) {
      for (const id of row ?? []) {
        if (id == null) continue;
        const btn = byId.get(String(id));
        if (btn && !seen.has(String(id))) {
          seen.add(String(id));
          out.push(btn);
        }
      }
    }
    return out;
  }
  return b.buttons;
}

function isObfBoard(x: unknown): x is ObfBoard {
  return !!x && typeof x === 'object' && Array.isArray((x as ObfBoard).buttons);
}

export function obfToTopic(b: ObfBoard, uid: string): TopicBoard | null {
  const items: VocabItem[] = [];
  orderedButtons(b).forEach((btn, i) => {
    if (btn.load_board || (btn.action && !btn.vocalization)) return; // navigation/actions
    const label = String(btn.label ?? btn.vocalization ?? '').trim();
    if (!label) return;
    const speak = typeof btn.vocalization === 'string' ? btn.vocalization.trim() : undefined;
    items.push({ id: `${uid}:${i}`, label, ...(speak && speak !== label ? { speak } : {}) });
  });
  if (items.length === 0) return null;
  return { id: uid, label: String(b.name ?? 'Imported board').slice(0, 40), icon: '📥', items, custom: true };
}

/** Parse an .obf (JSON) or .obz (ZIP) file into custom topic boards. */
export async function importBoardFile(name: string, bytes: Uint8Array): Promise<TopicBoard[]> {
  const stamp = Date.now().toString(36);
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b;
  const parsed: ObfBoard[] = [];
  if (isZip) {
    const entries = await readZip(bytes);
    const dec = new TextDecoder();
    for (const e of entries) {
      if (!e.name.toLowerCase().endsWith('.obf')) continue;
      try {
        const json: unknown = JSON.parse(dec.decode(e.data));
        if (isObfBoard(json)) parsed.push(json);
      } catch {
        /* skip unreadable board */
      }
    }
  } else {
    const json: unknown = JSON.parse(new TextDecoder().decode(bytes));
    if (isObfBoard(json)) parsed.push(json);
  }
  if (parsed.length === 0) throw new Error(`No Open Board Format boards found in ${name}`);
  return parsed
    .map((b, i) => obfToTopic(b, `import-${stamp}-${i}`))
    .filter((t): t is TopicBoard => t !== null);
}
