interface CapacitorBridge {
  isNativePlatform?: () => boolean;
}

/** Detects whether the portal is running inside a native mobile wrapper (Capacitor Android APK). */
export function isNativeApp(): boolean {
  if (import.meta.env.VITE_APP_PLATFORM === "native") return true;
  if (typeof window === "undefined") return false;
  const cap = (window as Window & { Capacitor?: CapacitorBridge }).Capacitor;
  return cap?.isNativePlatform?.() === true;
}
