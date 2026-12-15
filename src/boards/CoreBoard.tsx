import { AacButton } from '../components/AacButton';
import { Grid } from '../components/Grid';
import { CORE_LAYOUTS, gridSpec } from '../data/coreVocabulary';
import { selectWord } from '../state/actions';
import { useAppState } from '../state/store';

/** Core words in a fixed, hand-authored layout for the chosen grid size. */
export function CoreBoard() {
  const size = useAppState((s) => s.settings.gridSize);
  const spec = gridSpec(size);
  return (
    <Grid
      id={`core-${size}`}
      label="Core words"
      cols={spec.cols}
      rows={spec.rows}
      items={CORE_LAYOUTS[size]}
      keyOf={(w) => w.id}
      renderItem={(w) => (
        <AacButton label={w.label} wordClass={w.wordClass} onActivate={() => selectWord(w.speak ?? w.label)} />
      )}
    />
  );
}
