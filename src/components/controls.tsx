import { Minus, Plus } from 'lucide-react';
import { useId, type ReactNode } from 'react';

/** Large on/off switch (role="switch"). */
export function Toggle({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description?: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  const id = useId();
  return (
    <div className="setting-row">
      <div className="setting-row__text">
        <span id={`${id}-l`} className="setting-row__label">
          {label}
        </span>
        {description ? (
          <span id={`${id}-d`} className="setting-row__desc">
            {description}
          </span>
        ) : null}
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-labelledby={`${id}-l`}
        aria-describedby={description ? `${id}-d` : undefined}
        className="switch"
        onClick={() => onChange(!checked)}
      >
        <span className="switch__track" aria-hidden="true">
          <span className="switch__thumb" />
        </span>
        <span className="switch__state" aria-hidden="true">
          {checked ? 'On' : 'Off'}
        </span>
      </button>
    </div>
  );
}

/**
 * Number control with big − / + buttons. Used instead of sliders, which require precise
 * dragging (WCAG 2.5.7 Dragging Movements).
 */
export function Stepper({
  label,
  description,
  value,
  min,
  max,
  step,
  format,
  onChange,
}: {
  label: string;
  description?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
}) {
  const id = useId();
  const round = (v: number) => Math.round(v / step) * step;
  const set = (v: number) => onChange(Number(Math.min(max, Math.max(min, round(v))).toFixed(3)));
  return (
    <div className="setting-row" role="group" aria-labelledby={`${id}-l`}>
      <div className="setting-row__text">
        <span id={`${id}-l`} className="setting-row__label">
          {label}
        </span>
        {description ? <span className="setting-row__desc">{description}</span> : null}
      </div>
      <div className="stepper">
        <button type="button" className="stepper__btn" onClick={() => set(value - step)} disabled={value <= min} aria-label={`Decrease ${label}`}>
          <Minus aria-hidden="true" />
        </button>
        <output className="stepper__value" aria-live="polite">
          {format(value)}
        </output>
        <button type="button" className="stepper__btn" onClick={() => set(value + step)} disabled={value >= max} aria-label={`Increase ${label}`}>
          <Plus aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/** A radio group shown as large selectable cards. Uses native radios for full AT support. */
export function RadioCards<T extends string>({
  legend,
  description,
  name,
  value,
  options,
  onChange,
  columns = 2,
}: {
  legend: string;
  description?: ReactNode;
  name: string;
  value: T;
  options: Array<{ value: T; label: string; description?: string }>;
  onChange: (v: T) => void;
  columns?: number;
}) {
  return (
    <fieldset className="radio-cards" style={{ '--radio-cols': columns } as React.CSSProperties}>
      <legend className="setting-row__label">{legend}</legend>
      {description ? <p className="setting-row__desc">{description}</p> : null}
      <div className="radio-cards__grid">
        {options.map((o) => (
          <label key={o.value} className="radio-card">
            <input type="radio" name={name} value={o.value} checked={value === o.value} onChange={() => onChange(o.value)} />
            <span className="radio-card__body">
              <span className="radio-card__label">{o.label}</span>
              {o.description ? <span className="radio-card__desc">{o.description}</span> : null}
            </span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Section({ title, children, id }: { title: string; children: ReactNode; id?: string }) {
  return (
    <section className="settings-section" aria-labelledby={id}>
      <h3 className="settings-section__title" id={id}>
        {title}
      </h3>
      {children}
    </section>
  );
}
