import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AacButton } from '../components/AacButton';
import { store } from '../state/store';
import { defaultSettings, type Settings } from '../state/settings';
import { __resetActivationForTests } from './useActivation';

function setup(patch: Partial<Settings> = {}) {
  store.set({ settings: { ...defaultSettings(), ignoreRepeatMs: 0, ...patch } });
  const a = vi.fn();
  const b = vi.fn();
  render(
    <>
      <AacButton label="alpha" onActivate={a} />
      <AacButton label="beta" onActivate={b} />
    </>,
  );
  return { a, b, alpha: screen.getByRole('button', { name: 'alpha' }), beta: screen.getByRole('button', { name: 'beta' }) };
}

const down = (el: Element, id = 1, x = 0, y = 0) => fireEvent.pointerDown(el, { pointerId: id, button: 0, pointerType: 'touch', clientX: x, clientY: y });
const up = (el: Element, id = 1, x = 0, y = 0) => fireEvent.pointerUp(el, { pointerId: id, button: 0, pointerType: 'touch', clientX: x, clientY: y });

beforeEach(() => {
  vi.useFakeTimers();
  __resetActivationForTests();
});
afterEach(() => {
  vi.useRealTimers();
  document.body.innerHTML = '';
});

describe('useActivation', () => {
  it('release mode selects on lift, not on touch', () => {
    const { a, alpha } = setup({ activation: 'release' });
    down(alpha);
    expect(a).not.toHaveBeenCalled();
    up(alpha);
    expect(a).toHaveBeenCalledTimes(1);
  });

  it('ignores the click event that follows a pointer selection (no double selection)', () => {
    const { a, alpha } = setup();
    down(alpha);
    up(alpha);
    fireEvent.click(alpha, { detail: 1 });
    expect(a).toHaveBeenCalledTimes(1);
  });

  it('keyboard / assistive-technology clicks select directly', () => {
    const { a, alpha } = setup({ activation: 'hold', holdMs: 2000 });
    fireEvent.click(alpha, { detail: 0 });
    expect(a).toHaveBeenCalledTimes(1);
  });

  it('press mode selects immediately on touch', () => {
    const { a, alpha } = setup({ activation: 'press' });
    down(alpha);
    expect(a).toHaveBeenCalledTimes(1);
    up(alpha);
    expect(a).toHaveBeenCalledTimes(1);
  });

  it('hold mode requires the finger to stay down for the hold time', () => {
    const { a, alpha } = setup({ activation: 'hold', holdMs: 500 });
    down(alpha);
    act(() => vi.advanceTimersByTime(300));
    up(alpha);
    expect(a).not.toHaveBeenCalled();
    down(alpha);
    expect(alpha).toHaveAttribute('data-holding');
    act(() => vi.advanceTimersByTime(500));
    expect(a).toHaveBeenCalledTimes(1);
    up(alpha);
    expect(a).toHaveBeenCalledTimes(1);
  });

  it('ignores a second finger while one is down', () => {
    const { a, b, alpha, beta } = setup();
    down(alpha, 1);
    down(beta, 2);
    up(beta, 2);
    up(alpha, 1);
    expect(b).not.toHaveBeenCalled();
    expect(a).toHaveBeenCalledTimes(1);
  });

  it('ignore-repeat window swallows tremor double taps', () => {
    const { a, alpha } = setup({ ignoreRepeatMs: 300 });
    vi.setSystemTime(1000);
    down(alpha);
    up(alpha);
    act(() => vi.advanceTimersByTime(100));
    down(alpha);
    up(alpha);
    expect(a).toHaveBeenCalledTimes(1);
    act(() => vi.advanceTimersByTime(400));
    down(alpha);
    up(alpha);
    expect(a).toHaveBeenCalledTimes(2);
  });

  it('selection point "first" keeps the first-touched button when the finger slides', () => {
    const { a, b, alpha, beta } = setup({ selectionPoint: 'first' });
    document.elementFromPoint = () => beta;
    down(alpha);
    fireEvent.pointerMove(alpha, { pointerId: 1, clientX: 100, clientY: 0 });
    up(alpha, 1, 100, 0);
    expect(a).toHaveBeenCalledTimes(1);
    expect(b).not.toHaveBeenCalled();
  });

  it('selection point "last" selects the button under the finger at lift-off', () => {
    const { a, b, alpha, beta } = setup({ selectionPoint: 'last' });
    document.elementFromPoint = () => beta;
    down(alpha);
    fireEvent.pointerMove(alpha, { pointerId: 1, clientX: 100, clientY: 0 });
    expect(beta).toHaveAttribute('data-pressed');
    up(alpha, 1, 100, 0);
    expect(b).toHaveBeenCalledTimes(1);
    expect(a).not.toHaveBeenCalled();
  });

  it('a cancelled touch selects nothing', () => {
    const { a, alpha } = setup();
    down(alpha);
    fireEvent.pointerCancel(alpha, { pointerId: 1 });
    up(alpha);
    expect(a).not.toHaveBeenCalled();
  });
});
