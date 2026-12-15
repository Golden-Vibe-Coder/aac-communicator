import { X } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';

interface Props {
  open: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  className?: string;
  /** Hide the visible title (still used as the accessible name). */
  hideTitle?: boolean;
  closeLabel?: string;
}

/**
 * Accessible modal built on the native <dialog> element: focus is moved in and trapped by the
 * browser, Escape closes it, and the rest of the page is made inert.
 */
export function Dialog({ open, onClose, title, children, className, hideTitle, closeLabel = 'Close' }: Props) {
  const ref = useRef<HTMLDialogElement>(null);
  const titleId = `dlg-${title.replace(/\W+/g, '-').toLowerCase()}`;

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) {
      try {
        d.showModal();
      } catch {
        d.setAttribute('open', '');
      }
    } else if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className={`dialog${className ? ` ${className}` : ''}`}
      aria-labelledby={titleId}
      onClose={onClose}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
    >
      {open ? (
        <div className="dialog__inner">
          <div className={`dialog__header${hideTitle ? ' dialog__header--bare' : ''}`}>
            <h2 id={titleId} className={hideTitle ? 'sr-only' : 'dialog__title'}>
              {title}
            </h2>
            <button type="button" className="icon-btn dialog__close" onClick={onClose}>
              <X aria-hidden="true" />
              <span>{closeLabel}</span>
            </button>
          </div>
          {children}
        </div>
      ) : null}
    </dialog>
  );
}
