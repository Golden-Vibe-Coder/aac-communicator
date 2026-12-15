import { FlipVertical2, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { setShowOpen, speakMessage } from '../state/actions';
import { messageText } from '../state/message';
import { useAppState } from '../state/store';
import { Dialog } from './Dialog';

/**
 * "Show" mode: the message in very large text for a listener — useful in noisy places,
 * for people with hearing loss, or to confirm a message. "Flip" rotates the text 180° so a
 * person sitting across the table can read it.
 */
export function ShowOverlay() {
  const open = useAppState((s) => s.showOpen);
  const message = useAppState((s) => s.message);
  const [flipped, setFlipped] = useState(false);
  const text = messageText(message);
  return (
    <Dialog open={open} onClose={() => setShowOpen(false)} title="Message for your listener" hideTitle className="dialog--show">
      <p className={`show-text${flipped ? ' show-text--flipped' : ''}`} lang="en">
        {text}
      </p>
      <div className="show-actions">
        <button type="button" className="secondary-btn" aria-pressed={flipped} onClick={() => setFlipped((f) => !f)}>
          <FlipVertical2 aria-hidden="true" /> Flip for listener
        </button>
        <button type="button" className="primary-btn" onClick={speakMessage}>
          <Volume2 aria-hidden="true" /> Speak
        </button>
      </div>
    </Dialog>
  );
}
