import { registerPushToken, unregisterPushToken } from "@noldg/api/endpoints/notifications";
import { getNativePlatform, getNativePushPlugin, isNativeApp } from "./native";

let registeredPushToken: string | null = null;
let listenerInitialized = false;
let registrationListener: { remove: () => Promise<void> } | null = null;

async function persistTokenWithServer(token: string): Promise<void> {
  const trimmed = token.trim();
  if (trimmed.length < 10 || trimmed === registeredPushToken) return;
  const platform = getNativePlatform();
  await registerPushToken({ token: trimmed, platform });
  registeredPushToken = trimmed;
}

async function ensurePushPermission(
  plugin: NonNullable<ReturnType<typeof getNativePushPlugin>>,
): Promise<boolean> {
  const current = plugin.checkPermissions ? await plugin.checkPermissions() : { receive: "prompt" };
  let status = current.receive;
  if (status === "prompt" && plugin.requestPermissions) {
    status = (await plugin.requestPermissions()).receive;
  }
  return status === "granted";
}

/** Requests native push permissions (Android/iOS) and registers the FCM device token with the backend. */
export async function syncNativePushToken(): Promise<void> {
  if (!isNativeApp()) return;
  const plugin = getNativePushPlugin();
  if (!plugin?.register || !plugin.addListener) return;

  try {
    if (!(await ensurePushPermission(plugin))) return;
    if (!listenerInitialized) {
      listenerInitialized = true;
      registrationListener = await plugin.addListener("registration", (payload) => {
        if (typeof payload.value === "string") {
          void persistTokenWithServer(payload.value).catch(() => undefined);
        }
      });
    }
    await plugin.register();
  } catch {
    // Never interrupt app startup if Firebase/Play Services is unavailable on a device.
  }
}

/** Unregisters the active device push token on logout so the next account never receives stale pushes. */
export async function clearNativePushRegistration(): Promise<void> {
  const tokenToRemove = registeredPushToken;
  registeredPushToken = null;
  if (registrationListener) {
    void registrationListener.remove().catch(() => undefined);
    registrationListener = null;
    listenerInitialized = false;
  }
  if (!tokenToRemove) return;
  try {
    await unregisterPushToken({ token: tokenToRemove });
  } catch {
    // Best-effort cleanup during logout.
  }
}
