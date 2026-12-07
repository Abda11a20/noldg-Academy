export type StoredThemeMode = "green" | "sky";

interface CapacitorPreferencesPlugin {
  set?: (options: { key: string; value: string }) => Promise<void>;
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    Plugins?: {
      Preferences?: CapacitorPreferencesPlugin;
    };
  };
}

const THEME_PREFERENCE_KEY = "noldg:theme";
const PLAYBACK_RATE_PREFERENCE_KEY = "noldg:playback-rate";
const ALLOWED_PLAYBACK_RATES = [0.75, 1, 1.25, 1.5, 1.75, 2] as const;

function isStoredTheme(value: string | null): value is StoredThemeMode {
  return value === "green" || value === "sky";
}

function isAllowedPlaybackRate(value: number): boolean {
  return (ALLOWED_PLAYBACK_RATES as readonly number[]).includes(value);
}

/** Reads the persisted UI color theme from localStorage (defaults to green). */
export function readThemePreference(): StoredThemeMode {
  if (typeof window === "undefined") return "green";
  try {
    const value = window.localStorage.getItem(THEME_PREFERENCE_KEY);
    return isStoredTheme(value) ? value : "green";
  } catch {
    return "green";
  }
}

/** Persists the selected non-secret UI color theme in localStorage and native Preferences when present. */
export function writeThemePreference(theme: StoredThemeMode): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(THEME_PREFERENCE_KEY, theme);
  } catch {
    // Ignore storage errors in restricted environments.
  }
  const prefs = (window as CapacitorWindow).Capacitor?.Plugins?.Preferences;
  if (prefs?.set) {
    void prefs.set({ key: THEME_PREFERENCE_KEY, value: theme }).catch(() => undefined);
  }
}

/** Reads the persisted non-secret playback speed preference (defaults to 1x). */
export function readPlaybackRatePreference(): number {
  if (typeof window === "undefined") return 1;
  try {
    const raw = window.localStorage.getItem(PLAYBACK_RATE_PREFERENCE_KEY);
    const parsed = raw ? Number(raw) : 1;
    return isAllowedPlaybackRate(parsed) ? parsed : 1;
  } catch {
    return 1;
  }
}

/** Persists the student's preferred video playback rate in localStorage and native Preferences when present. */
export function writePlaybackRatePreference(rate: number): void {
  if (typeof window === "undefined" || !isAllowedPlaybackRate(rate)) return;
  const serialized = String(rate);
  try {
    window.localStorage.setItem(PLAYBACK_RATE_PREFERENCE_KEY, serialized);
  } catch {
    // Ignore storage errors in restricted environments.
  }
  const prefs = (window as CapacitorWindow).Capacitor?.Plugins?.Preferences;
  if (prefs?.set) {
    void prefs.set({ key: PLAYBACK_RATE_PREFERENCE_KEY, value: serialized }).catch(() => undefined);
  }
}
