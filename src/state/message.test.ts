import { describe, expect, it } from 'vitest';
import { EMPTY_MESSAGE, acceptSuggestion, addWord, appendRaw, deleteChar, deleteWord, messageText, typeChar } from './message';

const type = (s: string) => [...s].reduce(typeChar, EMPTY_MESSAGE);

describe('message editing', () => {
  it('adds words and joins them', () => {
    expect(messageText(addWord(addWord(EMPTY_MESSAGE, 'I'), 'want'))).toBe('I want');
  });

  it('types letters into a draft and commits on space', () => {
    expect(type('hi there')).toEqual({ words: ['hi'], draft: 'there' });
    expect(messageText(type('hi there'))).toBe('hi there');
  });

  it('attaches punctuation to the word', () => {
    expect(type('ok?').words).toEqual(['ok?']);
    expect(typeChar(addWord(EMPTY_MESSAGE, 'yes'), '!').words).toEqual(['yes!']);
    expect(typeChar(EMPTY_MESSAGE, '.')).toEqual(EMPTY_MESSAGE);
  });

  it('button words commit the draft first', () => {
    expect(addWord(type('hel'), 'please').words).toEqual(['hel', 'please']);
  });

  it('suggestions replace the draft', () => {
    expect(acceptSuggestion(type('I wa'), 'want')).toEqual({ words: ['I', 'want'], draft: '' });
  });

  it('deleteChar edits the draft, then reopens the previous word', () => {
    const m = addWord(EMPTY_MESSAGE, 'cat');
    expect(deleteChar(m)).toEqual({ words: [], draft: 'ca' });
    expect(deleteChar(type('ab'))).toEqual({ words: [], draft: 'a' });
    expect(deleteChar(EMPTY_MESSAGE)).toEqual(EMPTY_MESSAGE);
  });

  it('deleteWord removes the draft or the last word', () => {
    expect(deleteWord(type('a bc'))).toEqual({ words: ['a'], draft: '' });
    expect(deleteWord(addWord(addWord(EMPTY_MESSAGE, 'a'), 'b'))).toEqual({ words: ['a'], draft: '' });
  });

  it('appendRaw builds numbers like 10:30', () => {
    expect(messageText([..."10:30"].reduce(appendRaw, EMPTY_MESSAGE))).toBe('10:30');
  });
});
