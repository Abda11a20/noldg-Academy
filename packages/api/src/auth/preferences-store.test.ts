import { afterEach, describe, expect, it, vi } from "vitest";
import {
  readPlaybackRatePreference,
  readThemePreference,
  writePlaybackRatePreference,
  writeThemePreference,
} from "./preferences-store";

describe("preferences-store", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("reads defaults when window is unavailable", () => {
    expect(readThemePreference()).toBe("green");
    expect(readPlaybackRatePreference()).toBe(1);
    writeThemePreference("sky");
    writePlaybackRatePreference(1.5);
  });

  it("persists allowed theme and playback rate values to localStorage and Capacitor Preferences", async () => {
    const store = new Map<string, string>();
    const set = vi.fn().mockRejectedValue(new Error("native unavailable"));
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
      },
      Capacitor: { Plugins: { Preferences: { set } } },
    });

    expect(readPlaybackRatePreference()).toBe(1);
    writeThemePreference("sky");
    expect(readThemePreference()).toBe("sky");
    writePlaybackRatePreference(1.5);
    expect(readPlaybackRatePreference()).toBe(1.5);
    writePlaybackRatePreference(99);
    expect(readPlaybackRatePreference()).toBe(1.5);
    await Promise.resolve();
    expect(set).toHaveBeenCalledTimes(2);

    store.set("noldg:theme", "invalid");
    store.set("noldg:playback-rate", "42");
    expect(readThemePreference()).toBe("green");
    expect(readPlaybackRatePreference()).toBe(1);
  });

  it("falls back cleanly when localStorage throws", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("denied");
        },
        setItem: () => {
          throw new Error("denied");
        },
      },
    });

    expect(readThemePreference()).toBe("green");
    expect(readPlaybackRatePreference()).toBe(1);
    expect(() => writeThemePreference("green")).not.toThrow();
    expect(() => writePlaybackRatePreference(1.25)).not.toThrow();
  });
});
