import { describe, expect, it } from 'vitest';
import { PHRASE_CATEGORIES } from '../data/phrases';
import { TOPICS } from '../data/topics';
import { CORE_LAYOUTS, GRID_SIZES } from '../data/coreVocabulary';
import { OBF_FORMAT, buildObz, importBoardFile, obfToTopic, type ObfBoard } from './obf';
import { createZip, crc32, readZip } from './zip';

describe('core layouts', () => {
  it('every grid size is exactly filled with unique words', () => {
    for (const g of GRID_SIZES) {
      const items = CORE_LAYOUTS[g.id];
      expect(items).toHaveLength(g.cols * g.rows);
      expect(new Set(items.map((i) => i.id)).size).toBe(items.length);
    }
  });
});

describe('zip', () => {
  it('crc32 matches the reference value', () => {
    expect(crc32(new TextEncoder().encode('123456789'))).toBe(0xcbf43926);
  });

  it('round-trips stored entries', async () => {
    const enc = new TextEncoder();
    const zip = createZip([
      { name: 'a.txt', data: enc.encode('hello') },
      { name: 'dir/b.txt', data: enc.encode('world') },
    ]);
    const entries = await readZip(zip);
    expect(entries.map((e) => [e.name, new TextDecoder().decode(e.data)])).toEqual([
      ['a.txt', 'hello'],
      ['dir/b.txt', 'world'],
    ]);
  });
});

describe('Open Board Format', () => {
  it('exports a valid .obz package with manifest and linked boards', async () => {
    const bytes = buildObz({ gridSize: 'standard', topics: TOPICS, phraseCategories: PHRASE_CATEGORIES, myPhrases: [{ id: 'm1', text: 'Call Sam' }] });
    const entries = await readZip(bytes);
    const manifest = JSON.parse(new TextDecoder().decode(entries.find((e) => e.name === 'manifest.json')!.data));
    expect(manifest.format).toBe(OBF_FORMAT);
    expect(manifest.root).toBe('boards/home.obf');
    const boards = entries.filter((e) => e.name.endsWith('.obf'));
    expect(boards.length).toBe(1 + 1 + TOPICS.length + PHRASE_CATEGORIES.length + 1);
    for (const path of Object.values(manifest.paths.boards) as string[]) {
      expect(entries.some((e) => e.name === path)).toBe(true);
    }
    const core = JSON.parse(new TextDecoder().decode(entries.find((e) => e.name === 'boards/core.obf')!.data)) as ObfBoard;
    expect(core.grid).toMatchObject({ rows: 6, columns: 5 });
    expect(core.buttons[0]).toMatchObject({ label: 'I' });
  });

  it('re-imports its own export as custom topic boards', async () => {
    const bytes = buildObz({ gridSize: 'large', topics: TOPICS.slice(0, 1), phraseCategories: [], myPhrases: [] });
    const imported = await importBoardFile('x.obz', bytes);
    // Home board only contains links, so it is skipped.
    expect(imported.map((b) => b.label)).toEqual(['Core words', 'People']);
    expect(imported[0]!.items).toHaveLength(16);
    expect(imported.every((b) => b.custom)).toBe(true);
  });

  it('imports a plain .obf using grid order and vocalizations', () => {
    const board: ObfBoard = {
      format: OBF_FORMAT,
      id: 'b',
      name: 'Snacks',
      buttons: [
        { id: '1', label: 'chips' },
        { id: '2', label: 'nuts', vocalization: 'I would like some nuts' },
        { id: '3', label: 'more', load_board: { path: 'x.obf' } },
      ],
      grid: { rows: 1, columns: 3, order: [['2', '1', '3']] },
    };
    const t = obfToTopic(board, 'u')!;
    expect(t.items.map((i) => [i.label, i.speak])).toEqual([
      ['nuts', 'I would like some nuts'],
      ['chips', undefined],
    ]);
  });

  it('rejects files without boards', async () => {
    await expect(importBoardFile('x.obf', new TextEncoder().encode('{"hello":1}'))).rejects.toThrow();
  });
});
