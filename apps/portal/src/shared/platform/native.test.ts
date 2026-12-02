import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getNativePlatform,
  isNativeApp,
  setVideoFullscreenOrientation,
  setVideoProtectionMode,
  syncNativeStatusBar,
} from "./native";
import { clearNativePushRegistration, syncNativePushToken } from "./push-bridge";

interface MockWindow extends Window {
  Capacitor?: unknown;
}

afterEach(async () => {
  await clearNativePushRegistration();
  delete (window as MockWindow).Capacitor;
  vi.unstubAllEnvs();
});

describe("native platform bridge and push registration", () => {
  it("no-ops cleanly on web when Capacitor is absent", async () => {
    expect(isNativeApp()).toBe(false);
    expect(getNativePlatform()).toBe("web");
    await expect(setVideoProtectionMode(true)).resolves.toBeUndefined();
    await expect(setVideoFullscreenOrientation(true)).resolves.toBeUndefined();
    await expect(syncNativeStatusBar("sky")).resolves.toBeUndefined();
    await expect(syncNativePushToken()).resolves.toBeUndefined();
  });

  it("forwards security, orientation, status bar, and push token registration when running in Capacitor", async () => {
    const setSecureScreen = vi.fn().mockResolvedValue(undefined);
    const setFullscreenOrientation = vi.fn().mockResolvedValue(undefined);
    const setStatusBarTheme = vi.fn().mockResolvedValue(undefined);
    const removeListener = vi.fn().mockResolvedValue(undefined);
    let registrationHandler: ((payload: { value?: string }) => void) | undefined;

    (window as MockWindow).Capacitor = {
      isNativePlatform: () => true,
      getPlatform: () => "android",
      Plugins: {
        NoldgNative: {
          setSecureScreen,
          setFullscreenOrientation,
          setStatusBarTheme,
        },
        PushNotifications: {
          checkPermissions: vi.fn().mockResolvedValue({ receive: "prompt" }),
          requestPermissions: vi.fn().mockResolvedValue({ receive: "granted" }),
          addListener: vi
            .fn()
            .mockImplementation((event: string, cb: (p: { value?: string }) => void) => {
              if (event === "registration") registrationHandler = cb;
              return Promise.resolve({ remove: removeListener });
            }),
          register: vi.fn().mockImplementation(() => {
            registrationHandler?.({ value: "android-fcm-token-123456789" });
            return Promise.resolve();
          }),
        },
      },
    };

    expect(isNativeApp()).toBe(true);
    expect(getNativePlatform()).toBe("android");

    await setVideoProtectionMode(true);
    await setVideoFullscreenOrientation(true);
    await syncNativeStatusBar("sky");
    expect(setSecureScreen).toHaveBeenCalledWith({ enabled: true });
    expect(setFullscreenOrientation).toHaveBeenCalledWith({ fullscreen: true });
    expect(setStatusBarTheme).toHaveBeenCalledWith({ theme: "sky" });

    await syncNativePushToken();
    await new Promise((resolve) => setTimeout(resolve, 20));
    await clearNativePushRegistration();
    expect(removeListener).toHaveBeenCalled();
  });
});
