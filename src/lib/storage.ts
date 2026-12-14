const PREFIX = 'giru.';

/** Tiny JSON wrapper around localStorage that never throws (private mode, quota...). */
export const storage = {
  get<T>(key: string, fallback: T): T {
    try {
      const raw = localStorage.getItem(PREFIX + key);
      return raw == null ? fallback : (JSON.parse(raw) as T);
    } catch {
      return fallback;
    }
  },
  set(key: string, value: unknown): void {
    try {
      localStorage.setItem(PREFIX + key, JSON.stringify(value));
    } catch {
      /* ignore */
    }
  },
};

export function randomId(len = 10): string {
  const alphabet = 'abcdefghijkmnopqrstuvwxyz23456789';
  const bytes = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('');
}

/** A stable id for this device, so a guest who reloads gets their seat back. */
export function deviceId(): string {
  let id = storage.get<string | null>('deviceId', null);
  if (!id) {
    id = randomId(12);
    storage.set('deviceId', id);
  }
  return id;
}
