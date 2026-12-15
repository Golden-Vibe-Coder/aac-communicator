import { useSyncExternalStore } from 'react';
import type { PhraseItem, TopicBoard } from '../data/types';
import { emptyLearning, parseLearning, type LearningData } from '../lib/predictor';
import { load, save } from '../lib/storage';
import { EMPTY_MESSAGE, type Message } from './message';
import { parseSettings, type Settings } from './settings';

export type TabId = 'words' | 'topics' | 'phrases' | 'keyboard' | 'numbers';

export interface HistoryEntry {
  text: string;
  t: number;
}

export interface Toast {
  id: number;
  message: string;
  actionLabel?: string;
  action?: () => void;
}

export interface AppState {
  settings: Settings;
  message: Message;
  /** Snapshot for "Undo" after clearing the message. */
  undo: Message | null;
  tab: TabId;
  /** Open topic board on the Topics tab (null = topic list). */
  topicId: string | null;
  phraseCategory: string;
  /** Page index per paged board id. */
  pages: Record<string, number>;
  learning: LearningData;
  myPhrases: PhraseItem[];
  history: HistoryEntry[];
  customBoards: TopicBoard[];
  toast: Toast | null;
  speaking: boolean;
  settingsOpen: boolean;
  showOpen: boolean;
}

/** Keys persisted to localStorage. Message & navigation are kept too, so an accidental reload
 * (or iOS killing a background tab) never loses what the person was saying. */
const PERSISTED = ['settings', 'message', 'tab', 'phraseCategory', 'learning', 'myPhrases', 'history', 'customBoards'] as const;
type PersistedKey = (typeof PERSISTED)[number];

function initialState(): AppState {
  return {
    settings: load('settings', parseSettings(undefined), parseSettings),
    message: load('message', EMPTY_MESSAGE, (raw) => {
      const m = raw as Message;
      return m && Array.isArray(m.words) && typeof m.draft === 'string' ? m : EMPTY_MESSAGE;
    }),
    undo: null,
    tab: load<TabId>('tab', 'words'),
    topicId: null,
    phraseCategory: load('phraseCategory', 'quick'),
    pages: {},
    learning: load('learning', emptyLearning(), parseLearning),
    myPhrases: load<PhraseItem[]>('myPhrases', [], (r) => (Array.isArray(r) ? (r as PhraseItem[]) : [])),
    history: load<HistoryEntry[]>('history', [], (r) => (Array.isArray(r) ? (r as HistoryEntry[]) : [])),
    customBoards: load<TopicBoard[]>('customBoards', [], (r) => (Array.isArray(r) ? (r as TopicBoard[]) : [])),
    toast: null,
    speaking: false,
    settingsOpen: false,
    showOpen: false,
  };
}

type Listener = () => void;

export class Store {
  private state: AppState;
  private listeners = new Set<Listener>();
  private saveTimer: ReturnType<typeof setTimeout> | null = null;
  private dirty = new Set<PersistedKey>();

  constructor(state: AppState = initialState()) {
    this.state = state;
    if (typeof window !== 'undefined') {
      // Flush pending writes when the app is backgrounded (iOS may kill it without warning).
      window.addEventListener('pagehide', () => this.flush());
      document.addEventListener('visibilitychange', () => {
        if (document.visibilityState === 'hidden') this.flush();
      });
    }
  }

  get = (): AppState => this.state;

  subscribe = (l: Listener): (() => void) => {
    this.listeners.add(l);
    return () => this.listeners.delete(l);
  };

  set(patch: Partial<AppState> | ((s: AppState) => Partial<AppState>)): void {
    const p = typeof patch === 'function' ? patch(this.state) : patch;
    this.state = { ...this.state, ...p };
    for (const k of Object.keys(p)) {
      if ((PERSISTED as readonly string[]).includes(k)) this.dirty.add(k as PersistedKey);
    }
    if (this.dirty.size) this.scheduleSave();
    this.listeners.forEach((l) => l());
  }

  private scheduleSave() {
    if (this.saveTimer) return;
    this.saveTimer = setTimeout(() => this.flush(), 250);
  }

  flush(): void {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = null;
    for (const k of this.dirty) save(k, this.state[k]);
    this.dirty.clear();
  }
}

export const store = new Store();

export function useAppState<T>(selector: (s: AppState) => T): T {
  return useSyncExternalStore(store.subscribe, () => selector(store.get()), () => selector(store.get()));
}
