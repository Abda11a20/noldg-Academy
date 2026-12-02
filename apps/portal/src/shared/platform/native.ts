import type { StoredThemeMode } from "@noldg/api/auth/preferences-store";

interface NoldgNativePlugin {
  setSecureScreen?: (options: { enabled: boolean }) => Promise<void>;
  setFullscreenOrientation?: (options: { fullscreen: boolean }) => Promise<void>;
  setStatusBarTheme?: (options: { theme: StoredThemeMode }) => Promise<void>;
}

interface CapacitorPushPlugin {
  checkPermissions?: () => Promise<{ receive: string }>;
  requestPermissions?: () => Promise<{ receive: string }>;
  register?: () => Promise<void>;
  addListener?: (
    eventName: string,
    listenerFunc: (payload: { value?: string }) => void,
  ) => Promise<{ remove: () => Promise<void> }>;
}

interface CapacitorBridge {
  isNativePlatform?: () => boolean;
  getPlatform?: () => string;
  Plugins?: {
    NoldgNative?: NoldgNativePlugin;
    PushNotifications?: CapacitorPushPlugin;
  };
}

function getCapacitor(): CapacitorBridge | undefined {
  if (typeof window === "undefined") return undefined;
  return (window as Window & { Capacitor?: CapacitorBridge }).Capacitor;
}

/** Detects whether the portal is running inside a native mobile wrapper (Capacitor Android APK). */
export function isNativeApp(): boolean {
  if (import.meta.env.VITE_APP_PLATFORM === "native") return true;
  return getCapacitor()?.isNativePlatform?.() === true;
}

/** Returns the Capacitor platform identifier ("android" | "ios" | "web"). */
export function getNativePlatform(): "android" | "ios" | "web" {
  const platform = getCapacitor()?.getPlatform?.();
  if (platform === "android" || platform === "ios") return platform;
  return isNativeApp() ? "android" : "web";
}

/** Exposes the Capacitor PushNotifications runtime plugin when installed in the native wrapper. */
export function getNativePushPlugin(): CapacitorPushPlugin | undefined {
  return getCapacitor()?.Plugins?.PushNotifications;
}

/** Toggles native screen-capture blocking (Android FLAG_SECURE) during protected video playback. */
export async function setVideoProtectionMode(enabled: boolean): Promise<void> {
  const plugin = getCapacitor()?.Plugins?.NoldgNative;
  if (!plugin?.setSecureScreen) return;
  try {
    await plugin.setSecureScreen({ enabled });
  } catch {
    // Non-fatal on platforms without native window flags.
  }
}

/** Switches native orientation to landscape while a lesson video enters fullscreen. */
export async function setVideoFullscreenOrientation(fullscreen: boolean): Promise<void> {
  const plugin = getCapacitor()?.Plugins?.NoldgNative;
  if (!plugin?.setFullscreenOrientation) return;
  try {
    await plugin.setFullscreenOrientation({ fullscreen });
  } catch {
    // Non-fatal on browsers or platforms without orientation locks.
  }
}

/** Syncs the native Android status bar palette to match the active editorial theme. */
export async function syncNativeStatusBar(theme: StoredThemeMode): Promise<void> {
  const plugin = getCapacitor()?.Plugins?.NoldgNative;
  if (!plugin?.setStatusBarTheme) return;
  try {
    await plugin.setStatusBarTheme({ theme });
  } catch {
    // Non-fatal outside the native Android shell.
  }
}
