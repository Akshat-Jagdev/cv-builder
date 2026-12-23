/**
 * localStorage persistence so the interview survives a page refresh —
 * the user never has to re-enter their resume info.
 */

export const RESUME_STORAGE_KEY = 'cv-builder-resume-data';
export const MESSAGES_STORAGE_KEY = 'cv-builder-chat-messages';

export function loadJson<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

export function saveJson(key: string, value: unknown): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage full or unavailable — ignore, the app still works in-memory
  }
}

export function clearStoredData(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(RESUME_STORAGE_KEY);
    window.localStorage.removeItem(MESSAGES_STORAGE_KEY);
  } catch {
    // ignore
  }
}
