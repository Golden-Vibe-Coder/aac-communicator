/**
 * User intents. Every function that may speak is called synchronously from a gesture
 * handler so that iOS Safari allows speech.
 */
import { learnMessage, emptyLearning } from '../lib/predictor';
import { speech, spokenCharacter } from '../lib/speech';
import * as msg from './message';
import { store, type AppState, type TabId, type Toast } from './store';
import type { Settings } from './settings';
import type { PhraseItem, TopicBoard } from '../data/types';

const HISTORY_MAX = 60;
let toastSeq = 0;
let toastTimer: ReturnType<typeof setTimeout> | null = null;

const s = () => store.get();

export function say(text: string): void {
  speech.speak(text, s().settings.voice);
}

function setMessage(m: msg.Message) {
  store.set({ message: m, undo: null });
}

/** A word button (core, topic, number word) was selected. */
export function selectWord(word: string): void {
  setMessage(msg.addWord(s().message, word));
  if (s().settings.speakOnSelect) say(word);
}

/** A suggestion-strip word was selected. */
export function selectSuggestion(word: string): void {
  setMessage(msg.acceptSuggestion(s().message, word));
  if (s().settings.speakOnSelect) say(word);
}

/** A pre-stored phrase was selected: spoken immediately (quickfire), optionally added to the message. */
export function selectPhrase(text: string): void {
  if (s().settings.phrasesToMessage) setMessage(msg.addWord(s().message, text));
  say(text);
  recordSpoken(text);
}

/** A keyboard character key. */
export function typeKey(ch: string): void {
  const before = s().message;
  const after = msg.typeChar(before, ch);
  setMessage(after);
  const st = s().settings;
  if (ch === ' ') {
    if (st.speakWordOnSpace && before.draft) say(before.draft);
  } else if (/^[.,!?;:]$/.test(ch)) {
    if (st.speakLetters) say(spokenCharacter(ch));
  } else if (st.speakLetters) {
    say(spokenCharacter(ch));
  }
}

/** Number-pad characters: digits, decimal point and colon join the current number. */
export function typeNumberChar(ch: string): void {
  setMessage(msg.appendRaw(s().message, ch));
  if (s().settings.speakLetters) say(ch === '.' ? 'point' : spokenCharacter(ch));
}

export function backspaceChar(): void {
  setMessage(msg.deleteChar(s().message));
}

export function backspaceWord(): void {
  setMessage(msg.deleteWord(s().message));
}

/** Speak the whole message bar. */
export function speakMessage(): void {
  const m = msg.commitDraft(s().message);
  const text = msg.messageText(m);
  if (!text) return;
  say(text);
  recordSpoken(text);
  if (s().settings.clearAfterSpeak) {
    store.set({ message: msg.EMPTY_MESSAGE, undo: m });
  } else {
    store.set({ message: m });
  }
}

/** Remember a spoken message: history always (local only), learning only if enabled. */
function recordSpoken(text: string) {
  const now = Date.now();
  const history = [{ text, t: now }, ...s().history.filter((h) => h.text !== text)].slice(0, HISTORY_MAX);
  const patch: Partial<AppState> = { history };
  if (s().settings.learning) patch.learning = learnMessage(s().learning, text, now);
  store.set(patch);
}

export function clearMessage(): void {
  const m = s().message;
  if (msg.isEmpty(m)) return;
  speech.cancel();
  store.set({ message: msg.EMPTY_MESSAGE, undo: m });
  showToast({ message: 'Message cleared', actionLabel: 'Undo', action: undoClear });
}

export function undoClear(): void {
  const u = s().undo;
  if (u) store.set({ message: u, undo: null });
  dismissToast();
}

export function stopSpeaking(): void {
  speech.cancel();
}

export function saveMessageAsPhrase(): void {
  const text = msg.messageText(s().message);
  if (!text) return;
  if (s().myPhrases.some((p) => p.text.toLowerCase() === text.toLowerCase())) {
    showToast({ message: 'Already in My phrases' });
    return;
  }
  const phrase: PhraseItem = { id: `mine:${Date.now().toString(36)}`, text };
  store.set({ myPhrases: [phrase, ...s().myPhrases] });
  showToast({
    message: 'Saved to My phrases',
    actionLabel: 'Undo',
    action: () => {
      store.set({ myPhrases: s().myPhrases.filter((p) => p.id !== phrase.id) });
      dismissToast();
    },
  });
}

export function addMyPhrase(text: string): void {
  const t = text.trim();
  if (!t) return;
  store.set({ myPhrases: [{ id: `mine:${Date.now().toString(36)}`, text: t }, ...s().myPhrases] });
}

export function removeMyPhrase(id: string): void {
  const removed = s().myPhrases.find((p) => p.id === id);
  const before = s().myPhrases;
  store.set({ myPhrases: before.filter((p) => p.id !== id) });
  if (removed) {
    showToast({
      message: 'Phrase deleted',
      actionLabel: 'Undo',
      action: () => {
        store.set({ myPhrases: before });
        dismissToast();
      },
    });
  }
}

export function setTab(tab: TabId): void {
  store.set({ tab, ...(tab !== 'topics' ? {} : { topicId: null }) });
}

export function openTopic(id: string | null): void {
  store.set({ topicId: id });
}

export function setPhraseCategory(id: string): void {
  store.set({ phraseCategory: id });
}

export function setPage(boardId: string, page: number): void {
  store.set({ pages: { ...s().pages, [boardId]: page } });
}

export function updateSettings(patch: Partial<Settings>): void {
  store.set({ settings: { ...s().settings, ...patch } });
}

export function updateVoice(patch: Partial<Settings['voice']>): void {
  store.set({ settings: { ...s().settings, voice: { ...s().settings.voice, ...patch } } });
}

export function clearLearning(): void {
  store.set({ learning: emptyLearning(), history: [] });
  showToast({ message: 'Learning data and history erased' });
}

export function addCustomBoards(boards: TopicBoard[]): void {
  store.set({ customBoards: [...s().customBoards, ...boards] });
}

export function removeCustomBoard(id: string): void {
  store.set({ customBoards: s().customBoards.filter((b) => b.id !== id), topicId: null });
}

export function setSettingsOpen(open: boolean): void {
  store.set({ settingsOpen: open });
}

export function setShowOpen(open: boolean): void {
  store.set({ showOpen: open });
}

export function showToast(t: Omit<Toast, 'id'>, ms = 6000): void {
  if (toastTimer) clearTimeout(toastTimer);
  store.set({ toast: { ...t, id: ++toastSeq } });
  toastTimer = setTimeout(dismissToast, ms);
}

export function dismissToast(): void {
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = null;
  store.set({ toast: null });
}

// Keep `speaking` in the store for UI (Stop button state).
speech.onSpeakingChanged((speaking) => store.set({ speaking }));
