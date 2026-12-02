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

function isStoredTheme(value: string | null): value is StoredThemeMode {
  return value === "green" || value === "sky";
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
