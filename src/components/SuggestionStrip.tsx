import { useMemo } from 'react';
import { BASE_WORDS } from '../data/wordList';
import { useElementSize } from '../hooks/useElementSize';
import { predict } from '../lib/predictor';
import { selectSuggestion } from '../state/actions';
import { useAppState } from '../state/store';
import { AacButton } from './AacButton';

/**
 * Word prediction strip. It is always in the same place with a fixed number of slots, so its
 * *location* is predictable even though its contents adapt to what the person is saying and
 * to their personal, on-device language model (src/lib/predictor.ts).
 */
export function SuggestionStrip() {
  const message = useAppState((s) => s.message);
  const learning = useAppState((s) => s.learning);
  const [ref, { width }] = useElementSize<HTMLElement>();
  const slots = width === 0 ? 4 : Math.max(3, Math.min(8, Math.floor(width / 130)));

  const words = useMemo(
    () => predict(learning, BASE_WORDS, { previous: message.words, prefix: message.draft }, slots),
    [learning, message, slots],
  );

  return (
    <section className="suggestions" ref={ref} aria-label={message.draft ? 'Word completions' : 'Next word suggestions'}>
      {Array.from({ length: slots }, (_, i) => {
        const w = words[i];
        return w ? (
          <AacButton key={`s${i}`} variant="suggestion" label={w} onActivate={() => selectSuggestion(w)} />
        ) : (
          <span key={`s${i}`} className="suggestions__empty" aria-hidden="true" />
        );
      })}
    </section>
  );
}
