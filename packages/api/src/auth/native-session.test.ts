import { afterEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../constants/http";
import { nodeServer } from "../mocks/node";
import { tokenStore } from "./token-store";
import {
  clearNativeAuthTokens,
  getNativeDeviceId,
  getNativeRefreshToken,
  getNativeRequestHeaders,
  isNativeApiClient,
  setNativeClientModeForTest,
  setNativeDeviceChangeToken,
  setNativeRefreshToken,
} from "./native-session";
import { deleteMyAccount } from "../endpoints/account";

afterEach(() => {
  setNativeClientModeForTest(undefined);
  clearNativeAuthTokens();
  tokenStore.clear();
  nodeServer.resetHandlers();
  vi.unstubAllGlobals();
});

describe("native-session and deleteMyAccount", () => {
  it("stays inert on web builds and attaches native headers + refresh token inside Capacitor", async () => {
    setNativeClientModeForTest(false);
    expect(isNativeApiClient()).toBe(false);
    expect(getNativeRequestHeaders("/auth/login")).toEqual({});
    expect(getNativeRefreshToken()).toBeNull();
    setNativeRefreshToken("ignored-on-web");
    expect(getNativeRefreshToken()).toBeNull();

    const store = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => store.set(key, value),
        removeItem: (key: string) => store.delete(key),
      },
      Capacitor: { isNativePlatform: () => true },
    });

    setNativeClientModeForTest(undefined);
    expect(isNativeApiClient()).toBe(true);
    const id1 = getNativeDeviceId();
    expect(id1.length).toBeGreaterThanOrEqual(8);
    expect(getNativeDeviceId()).toBe(id1);
    // Re-read existing persisted device ID + refresh token from localStorage after cold start
    store.set("noldg:native-refresh-token", "persisted-rot-token");
    setNativeClientModeForTest(true);
    expect(getNativeDeviceId()).toBe(id1);
    expect(getNativeRefreshToken()).toBe("persisted-rot-token");

    setNativeRefreshToken("rot-token-123");
    expect(getNativeRefreshToken()).toBe("rot-token-123");
    setNativeDeviceChangeToken("dev-change-jwt");
    expect(getNativeRequestHeaders("/devices/change-requests")).toMatchObject({
      "x-client": "native",
      "x-device-id": id1,
      "x-device-change-token": "dev-change-jwt",
    });
    expect(getNativeRequestHeaders("/auth/me")).not.toHaveProperty("x-device-change-token");

    // Native refresh handler sends rotated refreshToken in JSON body and stores replacement
    let receivedHeaders: Record<string, string | null> = {};
    let receivedBody: unknown;
    nodeServer.use(
      http.post(`${API_BASE_URL}/auth/refresh`, async ({ request }) => {
        receivedHeaders = {
          client: request.headers.get("x-client"),
          deviceId: request.headers.get("x-device-id"),
        };
        receivedBody = await request.json();
        return HttpResponse.json({ accessToken: "fresh-access", refreshToken: "rot-token-456" });
      }),
    );
    const refreshed = await tokenStore.refresh();
    expect(refreshed).toBe("fresh-access");
    expect(receivedHeaders).toEqual({ client: "native", deviceId: id1 });
    expect(receivedBody).toEqual({ refreshToken: "rot-token-123" });
    expect(getNativeRefreshToken()).toBe("rot-token-456");

    clearNativeAuthTokens();
    expect(getNativeRefreshToken()).toBeNull();
    expect(await tokenStore.refresh()).toBeNull();
  });

  it("handles restricted storage gracefully and deletes the signed-in account", async () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("denied");
        },
        setItem: () => {
          throw new Error("denied");
        },
        removeItem: () => {
          throw new Error("denied");
        },
      },
    });
    setNativeClientModeForTest(true);
    expect(getNativeDeviceId().length).toBeGreaterThanOrEqual(8);
    expect(getNativeRefreshToken()).toBeNull();
    setNativeRefreshToken("mem-only-token");
    expect(getNativeRefreshToken()).toBe("mem-only-token");
    clearNativeAuthTokens();

    // Non-browser environment (no window) fallback
    vi.stubGlobal("window", undefined);
    setNativeClientModeForTest(undefined);
    expect(isNativeApiClient()).toBe(false);
    setNativeClientModeForTest(true);
    expect(getNativeRefreshToken()).toBeNull();
    expect(getNativeDeviceId().length).toBeGreaterThanOrEqual(8);

    await expect(deleteMyAccount("wrong-password")).rejects.toMatchObject({
      code: "PASSWORD_INCORRECT",
      status: 400,
    });
    await expect(deleteMyAccount("ValidPassword123!")).resolves.toBeUndefined();
  });
});
