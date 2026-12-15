import type { PhraseCategory, PhraseItem } from './types';

/**
 * Pre-stored messages ("quickfires"). For adults who have lost speech (ALS/MND, stroke,
 * head & neck cancer, ICU), research consistently shows that speed is the biggest barrier
 * to using AAC, and that pre-stored phrases for needs, small talk and conversation repair
 * are a major rate enhancement alongside spelling and prediction.
 */

function cat(id: string, label: string, icon: string, phrases: Array<[string, string?]>): PhraseCategory {
  return {
    id,
    label,
    icon,
    phrases: phrases.map(([text, i], n): PhraseItem => ({ id: `${id}:${n}`, text, ...(i ? { icon: i } : {}) })),
  };
}

export const PHRASE_CATEGORIES: PhraseCategory[] = [
  cat('quick', 'Quick', '⚡', [
    ['Yes', '👍'],
    ['No', '👎'],
    ['Maybe', '🤷'],
    ["I don't know", '❔'],
    ['Please wait, I am typing', '⌨️'],
    ['Thank you', '🙏'],
    ['Okay', '👌'],
    ['Just a moment', '✋'],
    ['I use this device to talk. Please be patient with me.', '💬'],
  ]),
  cat('needs', 'Needs', '🆘', [
    ['I need help', '🆘'],
    ['I need the bathroom', '🚻'],
    ["I'm in pain", '😣'],
    ["I'm thirsty", '💧'],
    ["I'm hungry", '🍽️'],
    ["I'm cold", '❄️'],
    ["I'm too hot", '🔥'],
    ["I'm tired. I need to rest.", '😴'],
    ['Please move me / change my position', '🔄'],
    ['I need my medicine', '💊'],
    ['Please turn the light on', '💡'],
    ['Please turn the light off', '🌙'],
    ['Please call my family', '📞'],
  ]),
  cat('social', 'Chat', '💬', [
    ['Hello!', '👋'],
    ['How are you?', '🙂'],
    ["I'm good, thanks. And you?", '😊'],
    ['Good morning', '🌅'],
    ['Good night', '🌙'],
    ['Nice to see you', '🤗'],
    ['I love you', '❤️'],
    ["What's new?", '🗞️'],
    ["That's funny!", '😂'],
    ['I agree', '✅'],
    ["I don't agree", '❌'],
    ['Tell me more', '👂'],
    ['Goodbye, see you soon', '👋'],
  ]),
  cat('repair', 'Repair', '🔧', [
    ['Can you repeat that?', '🔁'],
    ['Please give me time to answer', '⏳'],
    ["That's not what I meant", '↩️'],
    ['Let me spell it', '🔤'],
    ['Please ask me yes or no questions', '☑️'],
    ['I have something to say', '✋'],
    ["I'm not finished", '…'],
    ['Please talk to me, not about me', '🫵'],
    ['Please speak more slowly', '🐢'],
  ]),
  cat('medical', 'Medical', '🩺', [
    ['Please call the nurse', '🔔'],
    ["I'm short of breath", '🫁'],
    ['I need suction', '🫧'],
    ['I feel sick', '🤢'],
    ['I feel dizzy', '😵'],
    ['My pain is mild', '🟢'],
    ['My pain is moderate', '🟠'],
    ['My pain is severe', '🔴'],
    ['It hurts here', '👇'],
    ["I don't understand. Please explain again.", '❓'],
    ['Please write it down for me', '📝'],
    ['I understand', '✅'],
  ]),
];
