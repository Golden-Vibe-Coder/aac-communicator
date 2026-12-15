import { dismissToast } from '../state/actions';
import { useAppState } from '../state/store';

/**
 * Status messages with an optional large Undo. Announced politely to screen readers
 * (WCAG 4.1.3 Status Messages). Every destructive action offers Undo instead of a
 * confirmation dialog — faster for the user and safer than "Are you sure?".
 */
export function Toast() {
  const toast = useAppState((s) => s.toast);
  return (
    <section className="toast-region" aria-label="Notifications">
      <div role="status" aria-live="polite">
      {toast ? (
        <div className="toast" key={toast.id}>
          <span className="toast__msg">{toast.message}</span>
          {toast.action && toast.actionLabel ? (
            <button type="button" className="toast__action" onClick={toast.action}>
              {toast.actionLabel}
            </button>
          ) : null}
          <button type="button" className="toast__close" onClick={dismissToast} aria-label="Dismiss">
            ×
          </button>
        </div>
      ) : null}
      </div>
    </section>
  );
}
