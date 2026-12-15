import { ChevronLeft } from 'lucide-react';
import { AacButton } from '../components/AacButton';
import { Grid } from '../components/Grid';
import { gridSpec } from '../data/coreVocabulary';
import { TOPICS } from '../data/topics';
import type { TopicBoard } from '../data/types';
import { openTopic, selectWord } from '../state/actions';
import { useAppState } from '../state/store';

/** Topic folders (fringe vocabulary). Opening a folder shows its words; Back is always top-left. */
export function TopicsBoard() {
  const topicId = useAppState((s) => s.topicId);
  const custom = useAppState((s) => s.customBoards);
  const size = useAppState((s) => s.settings.gridSize);
  const spec = gridSpec(size);
  const all: TopicBoard[] = [...TOPICS, ...custom];
  const open = topicId ? all.find((t) => t.id === topicId) : undefined;

  if (open) {
    return (
      <div className="board-with-header">
        <div className="board-header">
          <AacButton
            variant="nav"
            label="Back"
            ariaLabel="Back to topics"
            glyph={<ChevronLeft />}
            onActivate={() => openTopic(null)}
            className="board-header__back"
          />
          <h2 className="board-header__title">
            <span aria-hidden="true">{open.icon} </span>
            {open.label}
          </h2>
        </div>
        <Grid
          id={`topic-${open.id}-${size}`}
          label={`${open.label} words`}
          cols={spec.cols}
          rows={Math.max(2, spec.rows - 1)}
          items={open.items}
          keyOf={(w) => w.id}
          renderItem={(w) => (
            <AacButton label={w.label} icon={w.icon} wordClass={w.wordClass} onActivate={() => selectWord(w.speak ?? w.label)} />
          )}
        />
      </div>
    );
  }

  const cols = spec.cols <= 5 ? 3 : 4;
  const rows = Math.max(3, Math.ceil(all.length / cols));
  return (
    <Grid
      id="topics"
      label="Topics"
      cols={cols}
      rows={Math.min(rows, spec.rows)}
      items={all}
      keyOf={(t) => t.id}
      renderItem={(t) => (
        <AacButton variant="folder" label={t.label} icon={t.icon} srSuffix="folder" onActivate={() => openTopic(t.id)} />
      )}
    />
  );
}
