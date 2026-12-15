import { Delete, Maximize2, Square, Star, Volume2, X } from 'lucide-react';
import { useLayoutEffect, useRef } from 'react';
import { backspaceWord, clearMessage, saveMessageAsPhrase, setShowOpen, speakMessage, stopSpeaking } from '../state/actions';
import { isEmpty, messageText } from '../state/message';
import { useAppState } from '../state/store';
import { AacButton } from './AacButton';

/**
 * The message window ("speech display bar"). Shows the message being built; tapping it
 * — or the large Speak button — says the whole message. Speak turns into Stop while talking.
 */
export function MessageBar() {
  const message = useAppState((s) => s.message);
  const speaking = useAppState((s) => s.speaking);
  const empty = isEmpty(message);
  const text = messageText(message);
  const scroller = useRef<HTMLSpanElement>(null);

  // Always keep the newest words in view (older lines scroll up out of sight).
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [message]);

  return (
    <header className="message-bar">
      <h1 className="sr-only">Voice Board</h1>
      <div className="message-display-wrap">
        <AacButton
          variant="control"
          className="message-display"
          label={empty ? 'Tap words to build a message' : text}
          ariaLabel={empty ? 'Message is empty' : `Speak message: ${text}`}
          disabled={empty}
          onActivate={speakMessage}
        />
        {/* Visual rendering as word chips; the button underneath carries the accessible name. */}
        <span className="message-display__chips" aria-hidden="true" ref={scroller}>
          {empty ? (
            <span className="message-display__placeholder">Tap words to build a message</span>
          ) : (
            <>
              {message.words.map((w, i) => (
                <span className="chip-word" key={`${i}-${w}`}>
                  {w}
                </span>
              ))}
              {message.draft ? <span className="chip-word chip-word--draft">{message.draft}</span> : null}
              <span className="caret" />
            </>
          )}
        </span>
      </div>
      <div className="message-bar__actions">
        <AacButton
          variant="control"
          label="Delete"
          ariaLabel="Delete last word"
          glyph={<Delete />}
          disabled={empty}
          onActivate={backspaceWord}
        />
        <AacButton variant="control" label="Clear" ariaLabel="Clear message" glyph={<X />} disabled={empty} onActivate={clearMessage} />
        <AacButton
          variant="control"
          label="Save"
          ariaLabel="Save message to My phrases"
          glyph={<Star />}
          disabled={empty}
          onActivate={saveMessageAsPhrase}
          className="hide-compact"
        />
        <AacButton
          variant="control"
          label="Show"
          ariaLabel="Show message in large text"
          glyph={<Maximize2 />}
          disabled={empty}
          onActivate={() => setShowOpen(true)}
        />
        <AacButton
          variant="control"
          className="aac-btn--primary speak-btn"
          label={speaking ? 'Stop' : 'Speak'}
          ariaLabel={speaking ? 'Stop speaking' : 'Speak message'}
          glyph={speaking ? <Square /> : <Volume2 />}
          disabled={empty && !speaking}
          onActivate={speaking ? stopSpeaking : speakMessage}
        />
      </div>
    </header>
  );
}
