import { afterEach, describe, expect, it, vi } from "vitest";

describe("API mode and same-origin base URL resolution", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.resetModules();
  });

  it("keeps demo mode in mock transport and defaults production builds without mock flags to live", async () => {
    vi.stubEnv("VITE_API_MODE", "");
    vi.stubEnv("VITE_E2E_MOCKS", "");
    vi.stubEnv("VITE_DEMO_MODE", "true");
    vi.stubEnv("PROD", true);
    vi.resetModules();
    const demoMod = await import("./mode");
    expect(demoMod.apiMode).toBe("mock");

    vi.stubEnv("VITE_DEMO_MODE", "");
    vi.resetModules();
    const prodMod = await import("./mode");
    expect(prodMod.apiMode).toBe("live");
  });

  it("expands relative VITE_API_BASE_URL against window.location.origin in browser contexts", async () => {
    vi.stubEnv("VITE_API_BASE_URL", "/api");
    vi.stubGlobal("window", { location: { origin: "https://demo.example.test" } });
    vi.resetModules();
    const mod = await import("../constants/http");
    expect(mod.API_BASE_URL).toBe("https://demo.example.test/api");
  });
});
