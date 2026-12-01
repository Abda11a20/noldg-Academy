import { beforeAll, beforeEach, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { nodeServer } from "../../mocks/node";
import { resetAuthMockState } from "../../mocks/handlers/auth";
import { API_BASE_URL } from "../../constants/http";
import { tokenStore } from "../../auth/token-store";
import type * as AuthApi from "./index";

let authApi: typeof AuthApi;
const validPassword = "Example!123";

beforeAll(async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_AUTH_HEADER_STRATEGY", "legacy");
  vi.stubEnv("VITE_AUTH_CAP_PUBLIC_CATALOG", "true");
  authApi = await import("./index");
});

beforeEach(() => {
  tokenStore.clear();
  resetAuthMockState();
});

it("maps current login, profile, teacher application, and logout response shapes", async () => {
  nodeServer.use(
    http.post(`${API_BASE_URL}/auth/login`, () =>
      HttpResponse.json({ success: true, token: "legacy-access" }),
    ),
    http.get(`${API_BASE_URL}/auth/me`, () =>
      HttpResponse.json({
        success: true,
        data: {
          _id: "teacher-id",
          name: "Salma Hassan",
          phone: "01022223333",
          roles: "teacher",
          status: "active",
          isVerified: true,
        },
      }),
    ),
    http.get(`${API_BASE_URL}/teachers/me/application`, () =>
      HttpResponse.json({
        success: true,
        data: {
          approvalStatus: "pending",
          offerings: [],
        },
      }),
    ),
    http.post(`${API_BASE_URL}/auth/logout`, () =>
      HttpResponse.json({ success: true, message: "Signed out" }),
    ),
  );
  const result = await authApi.login({ phone: "01022223333", password: "legacy-pass" });
  expect(result).toMatchObject({
    accessToken: "legacy-access",
    expiresInSeconds: 18_000,
    user: { role: "teacher", applicationStatus: "pending", phone: "01022223333" },
  });
  expect(tokenStore.getAccessToken()).toBe("legacy-access");
  await authApi.logout();
  expect(tokenStore.getAccessToken()).toBeNull();
});

it("registers a student via the updated live student endpoint and adapts the response", async () => {
  let body: Record<string, unknown> = {};
  nodeServer.use(
    http.post(`${API_BASE_URL}/auth/register/student`, async ({ request }) => {
      body = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json(
        { success: true, data: { id: "new-student-id", isVerified: true } },
        { status: 201 },
      );
    }),
  );
  const studentInput = {
    name: "Mona Ali",
    phone: "01001234567",
    parentPhone: "01009998888",
    trackId: "track-1",
    acceptTerms: true as const,
    password: validPassword,
  };
  const result = await authApi.registerStudent(studentInput);
  expect(result).toEqual({ emailVerificationRequired: false, userId: "new-student-id" });
  expect(body).toEqual(studentInput);
});

it("falls back to legacy student registration when studentProfileFields is disabled", async () => {
  vi.stubEnv("VITE_AUTH_CAP_STUDENT_PROFILE_FIELDS", "false");
  vi.resetModules();
  let body: Record<string, unknown> = {};
  nodeServer.use(
    http.post(`${API_BASE_URL}/auth/register`, async ({ request }) => {
      body = (await request.json()) as Record<string, unknown>;
      return HttpResponse.json({ success: true, data: { _id: "legacy-student" } }, { status: 201 });
    }),
  );
  try {
    const legacyAuth = await import("./index");
    const legacyInput = {
      name: "Mona Ali",
      phone: "01001234567",
      password: validPassword,
    };
    expect(await legacyAuth.registerStudent(legacyInput)).toEqual({
      emailVerificationRequired: false,
      userId: "legacy-student",
    });
    expect(body).toEqual(legacyInput);
  } finally {
    vi.stubEnv("VITE_AUTH_CAP_STUDENT_PROFILE_FIELDS", "true");
    vi.resetModules();
  }
});

it("maps the teacher signup multipart route with acceptTerms and adapts response", async () => {
  let form: FormData | undefined;
  nodeServer.use(
    http.post(`${API_BASE_URL}/teachers/signup`, async ({ request }) => {
      form = await request.formData();
      return HttpResponse.json(
        {
          success: true,
          data: {
            user: { _id: "teacher-id" },
            application: { approvalStatus: "pending" },
          },
        },
        { status: 201 },
      );
    }),
  );
  const result = await authApi.registerTeacher({
    name: "Teacher One",
    phone: "01001234567",
    password: validPassword,
    bio: "Teaching",
    offerings: [{ trackId: "track-1", subjectId: "subject-1" }],
    image: new File(["image"], "teacher.png", { type: "image/png" }),
    acceptTerms: true,
  });
  expect(result).toEqual({
    userId: "teacher-id",
    applicationStatus: "pending",
    emailVerificationRequired: false,
  });
  expect(form?.get("offerings")).toBe(
    JSON.stringify([{ trackId: "track-1", subjectId: "subject-1" }]),
  );
  expect(form?.get("acceptTerms")).toBe("true");
});

it("supports WhatsApp recovery, refresh, and device change endpoints in live mode", async () => {
  nodeServer.use(
    http.post(`${API_BASE_URL}/auth/forgot-password`, () =>
      HttpResponse.json({ success: true, message: "Recovery requested" }),
    ),
    http.post(`${API_BASE_URL}/auth/reset-password`, () =>
      HttpResponse.json({ success: true, message: "Password updated" }),
    ),
    http.post(`${API_BASE_URL}/auth/refresh`, () =>
      HttpResponse.json({ accessToken: "refreshed-access" }),
    ),
    http.post(`${API_BASE_URL}/devices/change-requests`, () =>
      HttpResponse.json({ id: "req-1", status: "pending" }, { status: 201 }),
    ),
    http.get(`${API_BASE_URL}/devices/change-requests/me`, () =>
      HttpResponse.json({ id: "req-1", status: "pending" }),
    ),
  );
  await expect(authApi.forgotPassword({ phone: "01011112222" })).resolves.toMatchObject({
    success: true,
  });
  await expect(
    authApi.resetPassword({
      phone: "01011112222",
      code: "123456",
      password: validPassword,
    }),
  ).resolves.toMatchObject({ success: true });
  await expect(authApi.refresh()).resolves.toBe("refreshed-access");
  await expect(authApi.createDeviceChangeRequest({ reason: "New phone" })).resolves.toMatchObject({
    status: "pending",
  });
  await expect(authApi.getMyDeviceChangeRequest()).resolves.toMatchObject({
    status: "pending",
  });
});

it("maps profile, application, logout, and catalog transport failures safely", async () => {
  nodeServer.use(
    http.get(`${API_BASE_URL}/auth/me`, () =>
      HttpResponse.json({ success: false, message: "Expired token" }, { status: 401 }),
    ),
    http.post(`${API_BASE_URL}/auth/logout`, () =>
      HttpResponse.json({ success: false, message: "Expired token" }, { status: 401 }),
    ),
    http.get(`${API_BASE_URL}/academic/public/catalog`, () =>
      HttpResponse.json({ success: false, message: "Catalog unavailable" }, { status: 503 }),
    ),
  );
  await expect(authApi.getMe()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  await expect(authApi.logout()).rejects.toMatchObject({ code: "UNAUTHORIZED" });
  await expect(authApi.getPublicCatalog()).rejects.toMatchObject({
    code: "AUTH_REQUEST_FAILED",
    status: 503,
  });
  expect(tokenStore.getAccessToken()).toBeNull();
});

it("allows a teacher profile when no legacy application exists", async () => {
  nodeServer.use(
    http.get(`${API_BASE_URL}/auth/me`, () =>
      HttpResponse.json({
        success: true,
        data: {
          _id: "teacher-id",
          name: "Salma Hassan",
          phone: "01022223333",
          roles: "teacher",
          status: "active",
          isVerified: true,
        },
      }),
    ),
    http.get(`${API_BASE_URL}/teachers/me/application`, () =>
      HttpResponse.json({ success: false, message: "Not found" }, { status: 404 }),
    ),
  );
  const user = await authApi.getMe();
  expect(user).toMatchObject({
    id: "teacher-id",
    role: "teacher",
    emailVerified: true,
  });
  expect(user).not.toHaveProperty("applicationStatus");
});

it("preserves the session and status when the profile request returns 404", async () => {
  tokenStore.setSession({ accessToken: "saved-access" });
  nodeServer.use(
    http.get(`${API_BASE_URL}/auth/me`, () =>
      HttpResponse.json({ success: false, message: "Not found" }, { status: 404 }),
    ),
  );

  await expect(authApi.getMe()).rejects.toMatchObject({ status: 404 });
  expect(tokenStore.getAccessToken()).toBe("saved-access");
});

it("preserves the session when the profile request returns a server error", async () => {
  tokenStore.setSession({ accessToken: "saved-access" });
  nodeServer.use(
    http.get(`${API_BASE_URL}/auth/me`, () =>
      HttpResponse.json({ success: false, message: "Unavailable" }, { status: 500 }),
    ),
  );

  await expect(authApi.getMe()).rejects.toMatchObject({ status: 500 });
  expect(tokenStore.getAccessToken()).toBe("saved-access");
});

it("preserves the session when the profile request has a network failure", async () => {
  tokenStore.setSession({ accessToken: "saved-access" });
  nodeServer.use(http.get(`${API_BASE_URL}/auth/me`, () => HttpResponse.error()));

  await expect(authApi.getMe()).rejects.toMatchObject({ status: 0, code: "NETWORK_ERROR" });
  expect(tokenStore.getAccessToken()).toBe("saved-access");
});

it("does not swallow non-404 teacher application errors during getMe", async () => {
  nodeServer.use(
    http.get(`${API_BASE_URL}/auth/me`, () =>
      HttpResponse.json({
        success: true,
        data: {
          _id: "teacher-id",
          name: "Salma Hassan",
          phone: "01022223333",
          roles: "teacher",
          status: "active",
          isVerified: true,
        },
      }),
    ),
    http.get(`${API_BASE_URL}/teachers/me/application`, () =>
      HttpResponse.json({ success: false, message: "Server error" }, { status: 500 }),
    ),
  );
  await expect(authApi.getMe()).rejects.toMatchObject({ status: 500 });
});

it("maps a recognizable credential error into the target error code", async () => {
  nodeServer.use(
    http.post(`${API_BASE_URL}/auth/login`, () =>
      HttpResponse.json(
        {
          success: false,
          message: "Invalid credentials",
        },
        { status: 401 },
      ),
    ),
  );
  await expect(authApi.login({ phone: "01011112222", password: "wrong" })).rejects.toMatchObject({
    code: "INVALID_CREDENTIALS",
    message_key: "errors:auth.INVALID_CREDENTIALS",
  });
});
