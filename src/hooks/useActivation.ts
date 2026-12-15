/**
 * Forgiving selection for every communication button.
 *
 * Why not just `onClick`? A plain click is unforgiving for people with tremor, spasticity,
 * fatigue or limited finger isolation (ALS/MND, stroke, cerebral palsy, Parkinson's):
 *   - the browser cancels a tap if the finger slides a few pixels (it becomes a scroll),
 *   - a second resting finger or palm causes stray selections,
 *   - tremor produces rapid double selections,
 *   - you can't require a deliberate hold.
 *
 * This hook implements the access options found on dedicated AAC devices and in Apple's
 * Touch Accommodations (see src/state/settings.ts and docs/RESEARCH.md):
 *   activation: release | press | hold,  selection point: first | last touch,
 *   ignore-repeat window, one-finger-at-a-time, optional haptics.
 *
 * Keyboard, switch-access, VoiceOver and Voice Control users activate through the native
 * `click` event (no pointer events precede it), which we honour directly — hold times never
 * apply to assistive technology activations.
 */
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { store } from '../state/store';

const registry = new WeakMap<Element, () => void>();

let activePointer: number | null = null;
let activeEl: HTMLElement | null = null;
let activeSince = 0;
let hoverEl: HTMLElement | null = null;
let holdTimer: ReturnType<typeof setTimeout> | null = null;
let holdFired = false;
let lastActivation = -Infinity;
let lastPointerEvent = -Infinity;

/** How long after a pointer interaction a synthetic `click` is ignored (it's a duplicate). */
const CLICK_SUPPRESS_MS = 800;
/** Recover if the browser never sent pointerup/cancel (e.g. app switch mid-touch). */
const STALE_POINTER_MS = 10_000;
/** Finger may wander this far outside the button during a hold before it's cancelled. */
const HOLD_SLOP_PX = 24;

const now = () => performance.now();

function setFlag(el: HTMLElement | null, name: string, on: boolean) {
  if (!el) return;
  if (on) el.setAttribute(`data-${name}`, '');
  else el.removeAttribute(`data-${name}`);
}

function activatableAt(x: number, y: number): HTMLElement | null {
  const hit = document.elementFromPoint(x, y);
  const el = hit?.closest<HTMLElement>('[data-aac]') ?? null;
  return el && registry.has(el) && !(el as HTMLButtonElement).disabled ? el : null;
}

/** Run an activation, applying the ignore-repeat window and feedback. Returns true if it ran. */
function fire(el: HTMLElement): boolean {
  const fn = registry.get(el);
  if (!fn) return false;
  const { ignoreRepeatMs, haptics } = store.get().settings;
  const t = now();
  if (t - lastActivation < ignoreRepeatMs) return false;
  lastActivation = t;
  if (haptics && typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(12);
    } catch {
      /* unsupported (e.g. iOS) */
    }
  }
  setFlag(el, 'flash', true);
  setTimeout(() => setFlag(el, 'flash', false), 220);
  fn();
  return true;
}

function reset() {
  if (holdTimer) clearTimeout(holdTimer);
  holdTimer = null;
  setFlag(activeEl, 'pressed', false);
  setFlag(activeEl, 'holding', false);
  setFlag(hoverEl, 'pressed', false);
  activePointer = null;
  activeEl = null;
  hoverEl = null;
  holdFired = false;
}

export interface ActivationProps {
  ref: React.RefObject<HTMLButtonElement>;
  'data-aac': '';
  onPointerDown: React.PointerEventHandler<HTMLButtonElement>;
  onPointerMove: React.PointerEventHandler<HTMLButtonElement>;
  onPointerUp: React.PointerEventHandler<HTMLButtonElement>;
  onPointerCancel: React.PointerEventHandler<HTMLButtonElement>;
  onLostPointerCapture: React.PointerEventHandler<HTMLButtonElement>;
  onClick: React.MouseEventHandler<HTMLButtonElement>;
  onContextMenu: React.MouseEventHandler<HTMLButtonElement>;
}

export function useActivation(onActivate: () => void): ActivationProps {
  const ref = useRef<HTMLButtonElement>(null);
  const cb = useRef(onActivate);
  useLayoutEffect(() => {
    cb.current = onActivate;
  });

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    registry.set(el, () => cb.current());
    return () => {
      registry.delete(el);
      if (activeEl === el) reset();
    };
  }, []);

  const onPointerDown = useCallback<React.PointerEventHandler<HTMLButtonElement>>((e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const el = e.currentTarget;
    lastPointerEvent = now();
    if (activePointer !== null) {
      if (now() - activeSince < STALE_POINTER_MS) return; // another finger is already down: ignore
      reset();
    }
    activePointer = e.pointerId;
    activeEl = el;
    activeSince = now();
    try {
      el.setPointerCapture(e.pointerId);
    } catch {
      /* not supported */
    }
    setFlag(el, 'pressed', true);
    const { activation, holdMs } = store.get().settings;
    if (activation === 'press') {
      fire(el);
      holdFired = true; // nothing more to do on release
    } else if (activation === 'hold') {
      setFlag(el, 'holding', true);
      holdTimer = setTimeout(() => {
        holdTimer = null;
        setFlag(el, 'holding', false);
        holdFired = true;
        fire(el);
      }, holdMs);
    }
  }, []);

  const onPointerMove = useCallback<React.PointerEventHandler<HTMLButtonElement>>((e) => {
    if (e.pointerId !== activePointer || !activeEl) return;
    const { activation, selectionPoint } = store.get().settings;
    if (activation === 'hold' && holdTimer) {
      const r = activeEl.getBoundingClientRect();
      const outside =
        e.clientX < r.left - HOLD_SLOP_PX ||
        e.clientX > r.right + HOLD_SLOP_PX ||
        e.clientY < r.top - HOLD_SLOP_PX ||
        e.clientY > r.bottom + HOLD_SLOP_PX;
      if (outside) {
        clearTimeout(holdTimer);
        holdTimer = null;
        setFlag(activeEl, 'holding', false);
        setFlag(activeEl, 'pressed', false);
      }
    } else if (activation === 'release' && selectionPoint === 'last') {
      const target = activatableAt(e.clientX, e.clientY);
      if (target !== hoverEl) {
        setFlag(hoverEl ?? activeEl, 'pressed', false);
        setFlag(activeEl, 'pressed', false);
        hoverEl = target;
        setFlag(target, 'pressed', true);
      }
    }
  }, []);

  const onPointerUp = useCallback<React.PointerEventHandler<HTMLButtonElement>>((e) => {
    if (e.pointerId !== activePointer || !activeEl) return;
    lastPointerEvent = now();
    const { activation, selectionPoint } = store.get().settings;
    if (activation === 'release' && !holdFired) {
      const target = selectionPoint === 'last' ? activatableAt(e.clientX, e.clientY) : activeEl;
      if (target) fire(target);
    }
    reset();
  }, []);

  const onPointerCancel = useCallback<React.PointerEventHandler<HTMLButtonElement>>((e) => {
    if (e.pointerId !== activePointer) return;
    lastPointerEvent = now();
    reset();
  }, []);

  const onClick = useCallback<React.MouseEventHandler<HTMLButtonElement>>((e) => {
    // Clicks that follow a pointer interaction are duplicates of what we already handled.
    if (now() - lastPointerEvent < CLICK_SUPPRESS_MS) {
      e.preventDefault();
      return;
    }
    // Keyboard (Enter/Space), switch control, screen readers, voice control.
    fire(e.currentTarget);
  }, []);

  const onContextMenu = useCallback<React.MouseEventHandler<HTMLButtonElement>>((e) => {
    // Suppress long-press menus (Android/desktop) that would interrupt a hold.
    e.preventDefault();
  }, []);

  return {
    ref,
    'data-aac': '',
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onLostPointerCapture: onPointerCancel,
    onClick,
    onContextMenu,
  };
}

/** Test helper: reset module state between tests. */
export function __resetActivationForTests(): void {
  reset();
  lastActivation = -Infinity;
  lastPointerEvent = -Infinity;
}
