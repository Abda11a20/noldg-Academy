interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
  };
}

const NATIVE_DEVICE_ID_KEY = "noldg:native-device-id";
const NATIVE_REFRESH_TOKEN_KEY = "noldg:native-refresh-token";

let nativeClientOverride: boolean | undefined;
let memoryDeviceId: string | null = null;
let memoryRefreshToken: string | null = null;
let memoryDeviceChangeToken: string | null = null;

/** Test-only helper to toggle native client header behavior deterministically. */
export function setNativeClientModeForTest(enabled: boolean | undefined): void {
  nativeClientOverride = enabled;
  memoryDeviceId = null;
  memoryRefreshToken = null;
  memoryDeviceChangeToken = null;
}

/** Returns true only inside the native mobile wrapper (Capacitor Android/iOS), never on web. */
export function isNativeApiClient(): boolean {
  if (nativeClientOverride !== undefined) return nativeClientOverride;
  if (import.meta.env.VITE_APP_PLATFORM === "native") return true;
  if (typeof window === "undefined") return false;
  return (window as CapacitorWindow).Capacitor?.isNativePlatform?.() === true;
}

function generateDeviceId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `native-${Date.now()}-${Math.random().toString(36).slice(2, 12)}`;
}

/** Returns a stable per-install device identifier for native Android/iOS requests. */
export function getNativeDeviceId(): string {
  if (memoryDeviceId) return memoryDeviceId;
  if (typeof window !== "undefined") {
    try {
      const existing = window.localStorage.getItem(NATIVE_DEVICE_ID_KEY);
      if (existing && existing.length >= 8) {
        memoryDeviceId = existing;
        return existing;
      }
      const created = generateDeviceId();
      window.localStorage.setItem(NATIVE_DEVICE_ID_KEY, created);
      memoryDeviceId = created;
      return created;
    } catch {
      // Fall back to in-memory device id in restricted environments.
    }
  }
  memoryDeviceId = generateDeviceId();
  return memoryDeviceId;
}

/** Reads the rotated native refresh token (never used on web builds). */
export function getNativeRefreshToken(): string | null {
  if (!isNativeApiClient()) return null;
  if (memoryRefreshToken) return memoryRefreshToken;
  if (typeof window === "undefined") return null;
  try {
    const stored = window.localStorage.getItem(NATIVE_REFRESH_TOKEN_KEY);
    if (stored) {
      memoryRefreshToken = stored;
      return stored;
    }
  } catch {
    // Ignore storage read errors.
  }
  return null;
}

/** Stores the rotated native refresh token inside the native app sandbox (never on web). */
export function setNativeRefreshToken(token: string | undefined): void {
  if (!isNativeApiClient() || !token) return;
  memoryRefreshToken = token;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(NATIVE_REFRESH_TOKEN_KEY, token);
  } catch {
    // Ignore storage write errors.
  }
}

/** Clears native refresh and short-lived device-change tokens on logout or account deletion. */
export function clearNativeAuthTokens(): void {
  memoryRefreshToken = null;
  memoryDeviceChangeToken = null;
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(NATIVE_REFRESH_TOKEN_KEY);
  } catch {
    // Ignore storage clear errors.
  }
}

/** Stores the short-lived in-memory blocked-device token returned on native 403 DEVICE_NOT_REGISTERED. */
export function setNativeDeviceChangeToken(token: string | null): void {
  memoryDeviceChangeToken = token;
}

/** Builds native-only headers (`x-client`, `x-device-id`, and scoped `x-device-change-token`). */
export function getNativeRequestHeaders(path: string): Record<string, string> {
  if (!isNativeApiClient()) return {};
  const headers: Record<string, string> = {
    "x-client": "native",
    "x-device-id": getNativeDeviceId(),
  };
  if (memoryDeviceChangeToken && path.includes("devices/change-requests")) {
    headers["x-device-change-token"] = memoryDeviceChangeToken;
  }
  return headers;
}
