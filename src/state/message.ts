/**
 * Pure message-editing logic (easy to unit test).
 *
 * A message is a list of committed `words` plus a `draft` — the word currently being typed
 * letter-by-letter on the keyboard or number pad.
 */

export interface Message {
  words: string[];
  draft: string;
}

export const EMPTY_MESSAGE: Message = { words: [], draft: '' };

export function messageText(m: Message): string {
  return [...m.words, m.draft].filter(Boolean).join(' ').trim();
}

export function isEmpty(m: Message): boolean {
  return m.words.length === 0 && m.draft === '';
}

/** Commit the draft (if any) as a word. */
export function commitDraft(m: Message): Message {
  if (!m.draft) return m;
  return { words: [...m.words, m.draft], draft: '' };
}

/** Add a whole word or phrase (from a button). Commits any typed draft first. */
export function addWord(m: Message, word: string): Message {
  const c = commitDraft(m);
  return { words: [...c.words, word], draft: '' };
}

/** Typing a character. Space commits the draft; punctuation attaches to the current/previous word. */
export function typeChar(m: Message, ch: string): Message {
  if (ch === ' ') return commitDraft(m);
  if (/^[.,!?;:]$/.test(ch)) {
    if (m.draft) return { words: [...m.words, m.draft + ch], draft: '' };
    if (m.words.length) {
      const words = [...m.words];
      words[words.length - 1] = words[words.length - 1] + ch;
      return { words, draft: '' };
    }
    return m;
  }
  return { ...m, draft: m.draft + ch };
}

/** Accept a suggestion: replaces the current draft, or adds a next word. */
export function acceptSuggestion(m: Message, word: string): Message {
  return { words: [...m.words, word], draft: '' };
}

/** Delete one character (keyboard backspace). If there's no draft, reopens the last word. */
export function deleteChar(m: Message): Message {
  if (m.draft) return { ...m, draft: m.draft.slice(0, -1) };
  if (m.words.length === 0) return m;
  const words = [...m.words];
  const last = words.pop()!;
  return { words, draft: last.slice(0, -1) };
}

/** Delete the last whole word (message-bar backspace). */
export function deleteWord(m: Message): Message {
  if (m.draft) return { ...m, draft: '' };
  return { words: m.words.slice(0, -1), draft: '' };
}

/** Append to the draft without punctuation semantics (e.g. "3.5", "10:30"). */
export function appendRaw(m: Message, s: string): Message {
  return { ...m, draft: m.draft + s };
}
