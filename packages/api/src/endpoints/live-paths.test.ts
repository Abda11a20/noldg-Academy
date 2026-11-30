import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { nodeServer } from "../mocks/node";
import { API_BASE_URL } from "../constants/http";
import { tokenStore } from "../auth/token-store";
import type * as AccountApi from "./account";
import type * as OrdersApi from "./orders";

let accountApi: typeof AccountApi;
let ordersApi: typeof OrdersApi;

beforeAll(async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_AUTH_HEADER_STRATEGY", "legacy");
  vi.stubEnv("VITE_ACCOUNT_CAP_CHANGE_PASSWORD", "true");
  vi.stubEnv("VITE_ORDER_CAP_MANUAL", "true");
  accountApi = await import("./account");
  ordersApi = await import("./orders");
});

beforeEach(() => {
  tokenStore.setSession({ accessToken: "live-token" });
});

it("changes the password with PATCH /auth/password in live mode", async () => {
  let method = "";
  nodeServer.use(
    http.patch(`${API_BASE_URL}/auth/password`, ({ request }) => {
      method = request.method;
      return HttpResponse.json({ success: true });
    }),
  );
  await accountApi.changePassword({ currentPassword: "Old!pass1", newPassword: "NewPass!234" });
  expect(method).toBe("PATCH");
});

it("maps a live 401 on password change to PASSWORD_INCORRECT without ending the session", async () => {
  nodeServer.use(
    http.patch(`${API_BASE_URL}/auth/password`, () =>
      HttpResponse.json({ success: false, message: "Invalid credentials" }, { status: 401 }),
    ),
  );
  await expect(
    accountApi.changePassword({ currentPassword: "Wrong!pass1", newPassword: "NewPass!234" }),
  ).rejects.toMatchObject({ code: "PASSWORD_INCORRECT" });
  expect(tokenStore.getAccessToken()).toBe("live-token");
});

it("posts manual orders to /orders/manual in live mode", async () => {
  let hit = false;
  nodeServer.use(
    http.post(`${API_BASE_URL}/orders/manual`, () => {
      hit = true;
      return HttpResponse.json({ success: true, data: {} }, { status: 201 });
    }),
  );
  await ordersApi
    .createManualOrder({ studentId: "s1", productId: "p1", paymentMethod: "cash" }, "key-1")
    .catch(() => undefined);
  expect(hit).toBe(true);
});
