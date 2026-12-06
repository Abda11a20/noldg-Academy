import { afterEach, describe, expect, it, vi } from "vitest";
import { renderHook } from "../testing/render-hook";
import { useLayoutMode } from "./useLayoutMode";

interface MockWindow extends Window {
  Capacitor?: unknown;
}

afterEach(() => {
  delete (window as MockWindow).Capacitor;
  vi.restoreAllMocks();
});

describe("useLayoutMode", () => {
  it("forces mobile layout inside native Capacitor app regardless of viewport width", () => {
    (window as MockWindow).Capacitor = { isNativePlatform: () => true };
    const hook = renderHook(() => useLayoutMode());
    expect(hook.result).toBe("mobile");
  });

  it("defaults to desktop on wide web viewports", () => {
    vi.stubGlobal(
      "matchMedia",
      vi.fn().mockReturnValue({
        matches: false,
        addEventListener: vi.fn(),
        removeEventListener: vi.fn(),
      }),
    );
    const hook = renderHook(() => useLayoutMode());
    expect(hook.result).toBe("desktop");
  });
});
