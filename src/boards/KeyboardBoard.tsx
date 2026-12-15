import { Delete, Volume2 } from 'lucide-react';
import { AacButton } from '../components/AacButton';
import { backspaceChar, selectWord, speakMessage, typeKey, typeNumberChar } from '../state/actions';
import { useAppState } from '../state/store';
import { spokenCharacter } from '../lib/speech';

interface Key {
  id: string;
  label: string;
  span?: number;
  ariaLabel?: string;
  glyph?: React.ReactNode;
  onActivate: () => void;
  variant?: 'key' | 'control';
}

const letter = (ch: string): Key => ({
  id: ch,
  label: ch,
  ariaLabel: /[a-z]/.test(ch) ? undefined : spokenCharacter(ch),
  onActivate: () => typeKey(ch),
});

const QWERTY = ['qwertyuiop', "asdfghjkl'", 'zxcvbnm,.?'];
/** Alphabetical, 6 per row: keys ~60% wider than QWERTY on phones, easier for limited dexterity. */
const ABC = ['abcdef', 'ghijkl', 'mnopqr', 'stuvwx', "yz',.?"];

/**
 * On-screen keyboard for spelling. Letters go into the message draft; the suggestion strip
 * above offers completions so a word can usually be finished after 2–3 letters.
 */
export function KeyboardBoard() {
  const layout = useAppState((s) => s.settings.keyboardLayout);
  const rows = layout === 'abc' ? ABC : QWERTY;
  const cols = rows[0]!.length;

  const bottom: Key[] = [
    {
      id: 'backspace',
      label: 'Delete',
      ariaLabel: 'Delete letter',
      glyph: <Delete />,
      span: 2,
      variant: 'control',
      onActivate: backspaceChar,
    },
    { id: 'space', label: 'space', span: cols - 4, onActivate: () => typeKey(' ') },
    { id: 'speak', label: 'Speak', glyph: <Volume2 />, span: 2, variant: 'control', onActivate: speakMessage },
  ];
  const keys: Key[] = [...rows.flatMap((r) => [...r].map(letter)), ...bottom];

  return (
    <div
      className="keyboard"
      role="group"
      aria-label={layout === 'abc' ? 'Keyboard, alphabetical' : 'Keyboard, QWERTY'}
      style={{ '--cols': cols, '--rows': rows.length + 1 } as React.CSSProperties}
    >
      {keys.map((k) => (
        <div className="grid-cell" key={k.id} style={k.span ? { gridColumn: `span ${k.span}` } : undefined}>
          <AacButton
            variant={k.variant ?? 'key'}
            label={k.label}
            ariaLabel={k.ariaLabel}
            glyph={k.glyph}
            onActivate={k.onActivate}
            className={k.id === 'speak' ? 'aac-btn--primary' : undefined}
          />
        </div>
      ))}
    </div>
  );
}

const NUMBER_WORDS = ["o'clock", 'dollars', 'percent', 'minutes', 'hours', 'days', 'half', 'hundred', 'thousand'];

/** Number pad (phone layout: 1-2-3 on top) plus common number words. */
export function NumbersBoard() {
  const digits = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', ':'];
  const keys: Key[] = [];
  for (let r = 0; r < 4; r++) {
    for (let c = 0; c < 3; c++) {
      const d = digits[r * 3 + c]!;
      keys.push({
        id: `d${d}`,
        label: d,
        ariaLabel: d === '.' ? 'point' : d === ':' ? 'colon' : undefined,
        onActivate: () => typeNumberChar(d),
      });
    }
    for (let c = 0; c < 3; c++) {
      const w = NUMBER_WORDS[r * 3 + c];
      if (w) keys.push({ id: `w${w}`, label: w, onActivate: () => selectWord(w) });
      else if (r === 3 && c === 0)
        keys.push({ id: 'backspace', label: 'Delete', glyph: <Delete />, variant: 'control', onActivate: backspaceChar, ariaLabel: 'Delete digit' });
      else if (r === 3 && c === 1) keys.push({ id: 'space', label: 'space', onActivate: () => typeKey(' ') });
      else keys.push({ id: 'speak', label: 'Speak', glyph: <Volume2 />, variant: 'control', onActivate: speakMessage });
    }
  }
  return (
    <div className="keyboard keyboard--numbers" role="group" aria-label="Numbers" style={{ '--cols': 6, '--rows': 4 } as React.CSSProperties}>
      {keys.map((k) => (
        <div className="grid-cell" key={k.id}>
          <AacButton
            variant={k.variant ?? (k.id.startsWith('w') ? 'word' : 'key')}
            wordClass={k.id.startsWith('w') ? 'noun' : undefined}
            label={k.label}
            ariaLabel={k.ariaLabel}
            glyph={k.glyph}
            onActivate={k.onActivate}
            className={k.id === 'speak' ? 'aac-btn--primary' : undefined}
          />
        </div>
      ))}
    </div>
  );
}
