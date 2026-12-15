import { Pencil, Plus, Trash2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { AacButton } from '../components/AacButton';
import { Dialog } from '../components/Dialog';
import { Grid } from '../components/Grid';
import { PHRASE_CATEGORIES } from '../data/phrases';
import { useElementSize } from '../hooks/useElementSize';
import { frequentPhrases } from '../lib/predictor';
import { addMyPhrase, removeMyPhrase, selectPhrase, setPhraseCategory } from '../state/actions';
import { useAppState } from '../state/store';

interface Cat {
  id: string;
  label: string;
  icon: string;
}

/** Categories in a fixed order. Learned content lives only in "Frequent" and "Recent". */
const CATEGORIES: Cat[] = [
  { id: 'frequent', label: 'Frequent', icon: '📈' },
  { id: 'recent', label: 'Recent', icon: '🕘' },
  ...PHRASE_CATEGORIES.map(({ id, label, icon }) => ({ id, label, icon })),
  { id: 'mine', label: 'My phrases', icon: '⭐' },
];

type Row = { kind: 'phrase'; id: string; text: string; icon?: string; removable?: boolean } | { kind: 'add'; id: string };

export function PhrasesBoard() {
  const catId = useAppState((s) => s.phraseCategory);
  const learning = useAppState((s) => s.learning);
  const history = useAppState((s) => s.history);
  const mine = useAppState((s) => s.myPhrases);
  const [editing, setEditing] = useState(false);
  const [adding, setAdding] = useState(false);
  const [draft, setDraft] = useState('');
  const [gridRef, size] = useElementSize<HTMLDivElement>();

  const rows: Row[] = useMemo(() => {
    switch (catId) {
      case 'frequent':
        return frequentPhrases(learning, 40).map((text, i) => ({ kind: 'phrase' as const, id: `f${i}:${text}`, text }));
      case 'recent':
        return history.slice(0, 40).map((h) => ({ kind: 'phrase' as const, id: `r${h.t}`, text: h.text }));
      case 'mine':
        return [
          { kind: 'add' as const, id: 'add' },
          ...mine.map((p) => ({ kind: 'phrase' as const, id: p.id, text: p.text, removable: true })),
        ];
      default: {
        const cat = PHRASE_CATEGORIES.find((c) => c.id === catId) ?? PHRASE_CATEGORIES[0]!;
        return cat.phrases.map((p) => ({ kind: 'phrase' as const, id: p.id, text: p.text, icon: p.icon }));
      }
    }
  }, [catId, learning, history, mine]);

  // Phrase grid adapts to the screen: 1–4 columns, rows of at least ~72px.
  const cols = size.width < 330 ? 1 : size.width < 760 ? 2 : size.width < 1100 ? 3 : 4;
  const gridRows = Math.max(2, Math.min(7, Math.floor((size.height || 400) / 76)));
  const current = CATEGORIES.find((c) => c.id === catId) ?? CATEGORIES[2]!;

  const emptyText =
    catId === 'frequent'
      ? 'Messages you say often will appear here automatically.'
      : catId === 'recent'
        ? 'Messages you speak will appear here.'
        : null;

  return (
    <div className="phrases">
      <div className="chip-row" role="group" aria-label="Phrase categories">
        {CATEGORIES.map((c) => (
          <AacButton
            key={c.id}
            variant="nav"
            className="chip"
            label={c.label}
            icon={c.icon}
            pressed={c.id === catId}
            onActivate={() => {
              setEditing(false);
              setPhraseCategory(c.id);
            }}
          />
        ))}
      </div>

      {catId === 'mine' && mine.length > 0 ? (
        <div className="phrases__toolbar">
          <button type="button" className="text-btn" aria-pressed={editing} onClick={() => setEditing((e) => !e)}>
            <Pencil aria-hidden="true" /> {editing ? 'Done editing' : 'Edit phrases'}
          </button>
        </div>
      ) : null}

      <div className="phrases__grid" ref={gridRef}>
        {rows.length === 0 && emptyText ? (
          <p className="empty-state">{emptyText}</p>
        ) : (
          <Grid
            id={`phrases-${catId}-${cols}x${gridRows}`}
            label={`${current.label} phrases`}
            cols={cols}
            rows={gridRows}
            items={rows}
            keyOf={(r) => r.id}
            renderItem={(r) =>
              r.kind === 'add' ? (
                <AacButton variant="nav" label="Add a phrase" glyph={<Plus />} onActivate={() => setAdding(true)} />
              ) : editing && r.removable ? (
                <AacButton
                  variant="phrase"
                  className="aac-btn--danger"
                  label={r.text}
                  ariaLabel={`Delete ${r.text}`}
                  glyph={<Trash2 />}
                  onActivate={() => removeMyPhrase(r.id)}
                />
              ) : (
                <AacButton variant="phrase" label={r.text} icon={r.icon} onActivate={() => selectPhrase(r.text)} />
              )
            }
          />
        )}
      </div>

      <Dialog open={adding} onClose={() => setAdding(false)} title="Add a phrase" closeLabel="Cancel">
        <form
          className="form"
          onSubmit={(e) => {
            e.preventDefault();
            addMyPhrase(draft);
            setDraft('');
            setAdding(false);
          }}
        >
          <label className="field">
            <span className="field__label">Phrase to speak</span>
            <textarea
              className="field__input"
              rows={3}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              // eslint-disable-next-line jsx-a11y/no-autofocus -- dialog's primary field
              autoFocus
            />
          </label>
          <p className="hint">Tip: you can also build a message on the board and tap ⭐ Save.</p>
          <button type="submit" className="primary-btn" disabled={!draft.trim()}>
            Save phrase
          </button>
        </form>
      </Dialog>
    </div>
  );
}
