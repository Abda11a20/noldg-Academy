import { afterEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { tokenStore } from "../../auth/token-store";
import { nodeServer } from "../../mocks/node";
import { API_BASE_URL } from "../../constants/http";
import {
  createDeviceChangeRequest,
  forgotPassword,
  getMe,
  getMyDeviceChangeRequest,
  getPublicCatalog,
  login,
  logout,
  refresh,
  registerStudent,
  registerTeacher,
  resetPassword,
} from "./index";
import { AUTH_SCENARIO_PHONES } from "../../mocks/fixtures/auth";

const validPassword = "Example!123";

afterEach(() => {
  tokenStore.clear();
  vi.restoreAllMocks();
});

describe("target auth endpoints in mock mode", () => {
  it("logs in, fetches the current user, refreshes, and clears the session on logout", async () => {
    const result = await login({ phone: AUTH_SCENARIO_PHONES.student, password: validPassword });
    expect(result.user.role).toBe("student");
    expect(tokenStore.getAccessToken()).toBe(result.accessToken);
    await expect(getMe()).resolves.toMatchObject({ id: "student-id" });
    await expect(refresh()).resolves.toBe(result.accessToken);
    await logout();
    expect(tokenStore.getAccessToken()).toBeNull();
  });

  it("registers auto-verified students and teachers with phone-only request bodies", async () => {
    await expect(
      registerStudent({
        name: "Mona Ali",
        phone: "01001234567",
        parentPhone: "01009876543",
        password: validPassword,
        trackId: "track-secondary-1",
        acceptTerms: true,
      }),
    ).resolves.toMatchObject({ emailVerificationRequired: false });
    const image = new File(["image"], "teacher.png", { type: "image/png" });
    await expect(
      registerTeacher({
        name: "Salma Hassan",
        phone: "01001234568",
        password: validPassword,
        bio: "Teaching experience",
        offerings: [{ trackId: "track-secondary-1", subjectId: "subject-arabic" }],
        image,
        acceptTerms: true,
      }),
    ).resolves.toMatchObject({ applicationStatus: "pending", emailVerificationRequired: false });
  });

  it("supports WhatsApp recovery endpoints with safe error normalization", async () => {
    await expect(forgotPassword({ phone: AUTH_SCENARIO_PHONES.student })).resolves.toMatchObject({
      success: true,
    });
    await expect(
      resetPassword({
        phone: AUTH_SCENARIO_PHONES.student,
        code: "123456",
        password: validPassword,
      }),
    ).resolves.toMatchObject({ success: true });
    await expect(
      resetPassword({
        phone: AUTH_SCENARIO_PHONES.student,
        code: "000000",
        password: validPassword,
      }),
    ).rejects.toMatchObject({ code: "OTP_INVALID" });
  });

  it("loads the public catalog and manages a device change request", async () => {
    const catalog = await getPublicCatalog();
    expect(catalog.tracks[0]?.id).toBe("track-secondary-1");
    await expect(createDeviceChangeRequest({ reason: "New phone" })).resolves.toMatchObject({
      status: "pending",
    });
    await expect(getMyDeviceChangeRequest()).resolves.toMatchObject({ status: "pending" });
  });

  it("maps duplicate fields, validation, rate-limit and network scenarios", async () => {
    await expect(
      registerStudent({
        name: "Mona Ali",
        phone: AUTH_SCENARIO_PHONES.phoneTaken,
        parentPhone: "01009876543",
        password: validPassword,
        trackId: "track-secondary-1",
        acceptTerms: true,
      }),
    ).rejects.toMatchObject({ code: "PHONE_TAKEN" });
    await expect(
      login({ phone: AUTH_SCENARIO_PHONES.student, password: "wrong-password" }),
    ).rejects.toMatchObject({ code: "INVALID_CREDENTIALS" });
    await expect(
      login({ phone: AUTH_SCENARIO_PHONES.rateLimited, password: validPassword }),
    ).rejects.toMatchObject({ code: "RATE_LIMITED", details: { retryAfterSeconds: 30 } });
    await expect(
      login({ phone: AUTH_SCENARIO_PHONES.networkFailure, password: validPassword }),
    ).rejects.toMatchObject({ code: "NETWORK_ERROR" });
    await expect(
      login({ phone: AUTH_SCENARIO_PHONES.suspended, password: validPassword }),
    ).rejects.toMatchObject({ code: "ACCOUNT_SUSPENDED" });
    await expect(
      login({ phone: AUTH_SCENARIO_PHONES.deviceBlocked, password: validPassword }),
    ).rejects.toMatchObject({ code: "DEVICE_NOT_REGISTERED" });
    await expect(
      login({ phone: AUTH_SCENARIO_PHONES.teacher, password: validPassword }),
    ).resolves.toMatchObject({ user: { applicationStatus: "pending" } });
    await expect(
      login({ phone: AUTH_SCENARIO_PHONES.rejectedTeacher, password: validPassword }),
    ).resolves.toMatchObject({ user: { applicationStatus: "rejected" } });
    await expect(
      login({ phone: AUTH_SCENARIO_PHONES.admin, password: validPassword }),
    ).resolves.toMatchObject({ user: { role: "admin" } });
    await expect(
      registerStudent({
        name: "Mona Ali",
        phone: "01001234569",
        parentPhone: "01009876543",
        password: validPassword,
        trackId: "track-secondary-1",
        acceptTerms: true,
      }),
    ).resolves.toMatchObject({ emailVerificationRequired: false });
    await expect(
      resetPassword({
        phone: AUTH_SCENARIO_PHONES.student,
        code: "111111",
        password: validPassword,
      }),
    ).rejects.toMatchObject({ code: "OTP_EXPIRED" });
    await expect(
      resetPassword({
        phone: AUTH_SCENARIO_PHONES.student,
        code: "222222",
        password: validPassword,
      }),
    ).rejects.toMatchObject({ code: "OTP_RATE_LIMITED" });
  });

  it("preserves multipart requests without adding a JSON content type", async () => {
    let contentType = "";
    nodeServer.use(
      http.post(`${API_BASE_URL}/multipart-check`, ({ request }) => {
        contentType = request.headers.get("content-type") ?? "";
        return HttpResponse.json({ success: true });
      }),
    );
    const { request } = await import("../../http/client");
    const { z } = await import("zod");
    const form = new FormData();
    form.set("key", "value");
    await request("/multipart-check", z.object({ success: z.boolean() }), {
      method: "POST",
      body: form,
    });
    expect(contentType).toContain("multipart/form-data");
  });
});
