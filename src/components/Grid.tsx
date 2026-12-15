import { ChevronRight } from 'lucide-react';
import { useCallback, type KeyboardEvent, type ReactNode } from 'react';
import { setPage } from '../state/actions';
import { useAppState } from '../state/store';
import { AacButton } from './AacButton';

interface Props<T> {
  /** Stable id (used to remember the page). */
  id: string;
  label: string;
  cols: number;
  rows: number;
  items: T[];
  renderItem: (item: T, index: number) => ReactNode;
  keyOf: (item: T) => string;
  className?: string;
}

/**
 * Fixed-size grid of buttons. Empty cells are kept as placeholders so that every item always
 * occupies the same cell (motor planning). When there are more items than cells, the last
 * cell becomes a large "More" button that cycles pages — a single, always-in-the-same-place
 * target instead of a scroll gesture (WCAG 2.5.7; scrolling is error-prone for many users).
 *
 * Arrow keys move focus between cells for keyboard and switch users.
 */
export function Grid<T>({ id, label, cols, rows, items, renderItem, keyOf, className }: Props<T>) {
  const cells = cols * rows;
  const paged = items.length > cells;
  const perPage = paged ? cells - 1 : cells;
  const pageCount = Math.max(1, Math.ceil(items.length / perPage));
  const storedPage = useAppState((s) => s.pages[id] ?? 0);
  const page = Math.min(storedPage, pageCount - 1);
  const visible = items.slice(page * perPage, page * perPage + perPage);
  const placeholders = Math.max(0, perPage - visible.length);

  const onKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      const keys: Record<string, number> = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols };
      const delta = keys[e.key];
      if (delta === undefined && e.key !== 'Home' && e.key !== 'End') return;
      const buttons = Array.from(e.currentTarget.querySelectorAll<HTMLButtonElement>(':scope > .grid-cell > button:not([disabled])'));
      const idx = buttons.indexOf(document.activeElement as HTMLButtonElement);
      if (idx < 0) return;
      let next = idx;
      if (e.key === 'Home') next = 0;
      else if (e.key === 'End') next = buttons.length - 1;
      else next = idx + (delta ?? 0);
      if (next >= 0 && next < buttons.length) {
        e.preventDefault();
        buttons[next]!.focus();
      }
    },
    [cols],
  );

  return (
    // eslint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- arrow-key navigation helper; all children are native buttons
    <div
      role="group"
      aria-label={paged ? `${label}, page ${page + 1} of ${pageCount}` : label}
      className={`grid${className ? ` ${className}` : ''}`}
      style={{ '--cols': cols, '--rows': rows } as React.CSSProperties}
      onKeyDown={onKeyDown}
    >
      {visible.map((item, i) => (
        <div className="grid-cell" key={keyOf(item)}>
          {renderItem(item, page * perPage + i)}
        </div>
      ))}
      {Array.from({ length: placeholders }, (_, i) => (
        <div className="grid-cell grid-cell--empty" key={`empty-${i}`} aria-hidden="true" />
      ))}
      {paged ? (
        <div className="grid-cell">
          <AacButton
            variant="nav"
            label={`More (${page + 1}/${pageCount})`}
            ariaLabel={`More, page ${page + 1} of ${pageCount}. Show page ${((page + 1) % pageCount) + 1}`}
            glyph={<ChevronRight />}
            onActivate={() => setPage(id, (page + 1) % pageCount)}
          />
        </div>
      ) : null}
    </div>
  );
}
