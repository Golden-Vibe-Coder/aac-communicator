import type { ReactNode } from 'react';
import type { WordClass } from '../data/types';
import { useActivation } from '../hooks/useActivation';
import { useAppState } from '../state/store';

export type AacButtonVariant = 'word' | 'folder' | 'phrase' | 'key' | 'suggestion' | 'control' | 'nav';

interface Props {
  label: string;
  onActivate: () => void;
  icon?: string;
  /** A React icon (e.g. lucide) for control/nav buttons. Always decorative. */
  glyph?: ReactNode;
  wordClass?: WordClass;
  variant?: AacButtonVariant;
  /** Extra text for screen readers, appended to the visible label (e.g. "folder"). */
  srSuffix?: string;
  /** Full accessible name override. Must contain the visible label (WCAG 2.5.3 Label in Name). */
  ariaLabel?: string;
  pressed?: boolean;
  disabled?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

/**
 * The single button primitive used for everything a person selects to communicate.
 * Uses `useActivation` for forgiving touch handling. The visible face is an inner element so
 * that the outer button can extend its hit area into the surrounding gap (see CSS
 * `.aac-btn::before`) — a near-miss between two buttons still selects the closer one.
 */
export function AacButton({
  label,
  onActivate,
  icon,
  glyph,
  wordClass,
  variant = 'word',
  srSuffix,
  ariaLabel,
  pressed,
  disabled,
  className,
  style,
}: Props) {
  const act = useActivation(onActivate);
  const showSymbols = useAppState((s) => s.settings.showSymbols);
  const colorCoding = useAppState((s) => s.settings.colorCoding);
  // Longest word length lets CSS shrink long labels ("different") so they never break mid-word.
  const longest = Math.max(3, ...label.split(/\s+/).map((w) => w.length));
  return (
    <button
      type="button"
      className={`aac-btn aac-btn--${variant}${className ? ` ${className}` : ''}`}
      data-wc={colorCoding && wordClass ? wordClass : undefined}
      aria-label={ariaLabel}
      aria-pressed={pressed}
      disabled={disabled}
      style={{ '--len': longest, ...style } as React.CSSProperties}
      {...act}
    >
      <span className="aac-btn__face">
        {glyph ? (
          <span className="aac-btn__glyph" aria-hidden="true">
            {glyph}
          </span>
        ) : null}
        {icon && showSymbols ? (
          <span className="aac-btn__icon" aria-hidden="true">
            {icon}
          </span>
        ) : null}
        <span className="aac-btn__label">{label}</span>
        {srSuffix ? <span className="sr-only">, {srSuffix}</span> : null}
        <span className="aac-btn__hold" aria-hidden="true" />
      </span>
    </button>
  );
}
