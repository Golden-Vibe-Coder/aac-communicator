/**
 * Local persistence. Everything stays on this device (localStorage). Nothing is ever sent
 * to a server — a person's AAC history is as private as their speech.
 *
 * Safari note: for sites opened in a Safari tab, WebKit may delete script-written storage
 * after 7 days without a visit. Installing the app to the Home Screen (PWA) exempts it, and
 * we also request persistent storage where supported. Users should keep a backup
 * (Settings → Backup) — see docs/CLINICIAN_GUIDE.md.
 */

const PREFIX = 'aac-communicator:v1:';

export function load<T>(key: string, fallback: T, parse?: (raw: unknown) => T): T {
  try {
    const raw = globalThis.localStorage?.getItem(PREFIX + key);
    if (raw == null) return fallback;
    const value: unknown = JSON.parse(raw);
    return parse ? parse(value) : (value as T);
  } catch {
    return fallback;
  }
}

export function save(key: string, value: unknown): boolean {
  try {
    globalThis.localStorage?.setItem(PREFIX + key, JSON.stringify(value));
    return true;
  } catch {
    // Quota exceeded or storage disabled (e.g. some private modes). The app keeps working
    // in memory; the Settings screen shows a warning via storageAvailable().
    return false;
  }
}

export function remove(key: string): void {
  try {
    globalThis.localStorage?.removeItem(PREFIX + key);
  } catch {
    /* ignore */
  }
}

export function storageAvailable(): boolean {
  try {
    const k = PREFIX + '__probe';
    globalThis.localStorage.setItem(k, '1');
    globalThis.localStorage.removeItem(k);
    return true;
  } catch {
    return false;
  }
}

/** Ask the browser not to evict our data under storage pressure. Best effort. */
export async function requestPersistence(): Promise<boolean> {
  try {
    if (navigator.storage?.persisted && (await navigator.storage.persisted())) return true;
    return (await navigator.storage?.persist?.()) ?? false;
  } catch {
    return false;
  }
}

/** Trigger a file download of `data` (used for backups and OBF/OBZ export). */
export function downloadFile(filename: string, data: BlobPart, type: string): void {
  const blob = new Blob([data], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
