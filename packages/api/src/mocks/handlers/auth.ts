import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import {
  MOCK_AUTH_USERS,
  MOCK_ACADEMIC_CATALOG,
  MOCK_ACCESS_TOKEN,
  MOCK_EXPIRED_ACCESS_TOKEN,
  AUTH_OTP_SCENARIOS,
  AUTH_SCENARIO_PHONES,
} from "../fixtures/auth";
import {
  mockActiveStudentSession,
  mockPendingTeacherState,
  resetMockActiveStudentSession,
} from "../state";
import {
  applyMockProfileOverride,
  createMockStudentDeviceRequest,
  getMockLatestDeviceRequest,
  resetAccountMockState,
} from "./account-store";
import { pushMockNotification } from "./notifications-store";

let activeUserPhone: string | undefined;
let registrationName: string | undefined;
let registrationPhone: string | undefined;
let registrationTrackId: string | undefined;
let registrationRole: "student" | "teacher" = "student";
let refreshShouldFail = false;

/** Exposes the active mocked session phone for cross-handler profile and role lookups. */
export function getActiveMockUserPhone(): string | undefined {
  return activeUserPhone ?? registrationPhone;
}

/** Resets per-browser mock session state between isolated test requests. */
export function resetAuthMockState(): void {
  activeUserPhone = undefined;
  registrationName = undefined;
  registrationPhone = undefined;
  registrationTrackId = undefined;
  registrationRole = "student";
  refreshShouldFail = false;
  resetMockActiveStudentSession();
  resetAccountMockState();
}

function authError(code: string, status: number, details?: unknown, retryAfterSeconds?: number) {
  return HttpResponse.json(
    { error: { code, message: code, ...(details === undefined ? {} : { details }) } },
    {
      status,
      ...(retryAfterSeconds ? { headers: { "retry-after": String(retryAfterSeconds) } } : {}),
    },
  );
}

function registeredStudentForPhone(phone: string) {
  const isRegistered = phone === registrationPhone;
  return {
    id: "registered-student-id",
    name: isRegistered && registrationName ? registrationName : "New Student",
    role: "student" as const,
    status: "active" as const,
    phone,
    emailVerified: true,
    ...(isRegistered && registrationTrackId ? { trackId: registrationTrackId } : {}),
  };
}

function userForPhone(phone: string) {
  if (phone === registrationPhone && registrationRole === "teacher") {
    return {
      id: "registered-teacher-id",
      name: registrationName || "New Teacher",
      role: "teacher" as const,
      status: "active" as const,
      phone,
      emailVerified: true,
      applicationStatus: "pending" as const,
    };
  }
  const user = MOCK_AUTH_USERS[phone] ?? registeredStudentForPhone(phone);
  const resolved = applyMockProfileOverride(user);
  if (phone !== AUTH_SCENARIO_PHONES.teacher) return resolved;
  return {
    ...resolved,
    applicationStatus: mockPendingTeacherState.status,
    ...(mockPendingTeacherState.rejectionReason
      ? { rejectionReason: mockPendingTeacherState.rejectionReason }
      : {}),
  };
}

function syncActiveStudentSession(phone: string): void {
  const knownUser = MOCK_AUTH_USERS[phone];
  const isRegisteredStudent =
    !knownUser && (phone !== registrationPhone || registrationRole === "student");
  const useRegistrationProfile = isRegisteredStudent && phone === registrationPhone;
  mockActiveStudentSession.name = useRegistrationProfile ? registrationName : knownUser?.name;
  mockActiveStudentSession.phone = phone;
  mockActiveStudentSession.trackId = useRegistrationProfile
    ? registrationTrackId
    : knownUser?.trackId;
  mockActiveStudentSession.isNewlyRegistered = isRegisteredStudent;
}

export const authHandlers = [
  http.post(`${API_BASE_URL}/auth/login`, async ({ request }) => {
    const body = (await request.json()) as { phone?: string; password?: string };
    const phone = body.phone ?? "";
    if (phone === AUTH_SCENARIO_PHONES.networkFailure) return HttpResponse.error();
    if (phone === AUTH_SCENARIO_PHONES.rateLimited)
      return authError("RATE_LIMITED", 429, undefined, 30);
    if (phone === AUTH_SCENARIO_PHONES.deviceBlocked)
      return authError("DEVICE_NOT_REGISTERED", 403);
    if (phone === AUTH_SCENARIO_PHONES.suspended) return authError("ACCOUNT_SUSPENDED", 403);
    if (phone === AUTH_SCENARIO_PHONES.wrongPassword || body.password === "wrong-password") {
      return authError("INVALID_CREDENTIALS", 401);
    }
    activeUserPhone = phone;
    syncActiveStudentSession(phone);
    return HttpResponse.json({
      accessToken:
        phone === AUTH_SCENARIO_PHONES.sessionExpired
          ? MOCK_EXPIRED_ACCESS_TOKEN
          : MOCK_ACCESS_TOKEN,
      expiresInSeconds: 900,
      user: userForPhone(phone),
    });
  }),
  http.post(`${API_BASE_URL}/auth/register/student`, async ({ request }) => {
    const body = (await request.json()) as {
      phone?: string;
      name?: string;
      trackId?: string;
    };
    if (body.phone === AUTH_SCENARIO_PHONES.phoneTaken) return authError("PHONE_TAKEN", 409);
    if (body.phone === AUTH_SCENARIO_PHONES.validationError) {
      return authError("VALIDATION_ERROR", 400, { phone: "invalid" });
    }
    if (!body.name || !body.phone) {
      return authError("VALIDATION_ERROR", 400, {
        name: "required",
        phone: "required",
      });
    }
    registrationName = body.name;
    registrationPhone = body.phone;
    registrationTrackId = body.trackId;
    registrationRole = "student";
    return HttpResponse.json({ emailVerificationRequired: false }, { status: 201 });
  }),
  http.post(`${API_BASE_URL}/auth/register/teacher`, async ({ request }) => {
    const body = await request.formData();
    if (body.get("phone") === AUTH_SCENARIO_PHONES.phoneTaken) return authError("PHONE_TAKEN", 409);
    registrationName = String(body.get("name") ?? "");
    registrationPhone = String(body.get("phone") ?? "");
    registrationTrackId = undefined;
    registrationRole = "teacher";
    return HttpResponse.json(
      { applicationStatus: "pending", emailVerificationRequired: false },
      { status: 201 },
    );
  }),
  http.post(`${API_BASE_URL}/auth/forgot-password`, () => HttpResponse.json({ success: true })),
  http.post(`${API_BASE_URL}/auth/reset-password`, async ({ request }) => {
    const body = (await request.json()) as { code?: string };
    if (body.code === AUTH_OTP_SCENARIOS.invalid) return authError("OTP_INVALID", 400);
    if (body.code === AUTH_OTP_SCENARIOS.expired) return authError("OTP_EXPIRED", 400);
    if (body.code === AUTH_OTP_SCENARIOS.rateLimited)
      return authError("OTP_RATE_LIMITED", 429, undefined, 60);
    return HttpResponse.json({ success: true });
  }),
  http.post(`${API_BASE_URL}/auth/refresh`, () => {
    if (refreshShouldFail) {
      refreshShouldFail = false;
      return authError("UNAUTHORIZED", 401);
    }
    return HttpResponse.json({ accessToken: MOCK_ACCESS_TOKEN });
  }),
  http.post(`${API_BASE_URL}/auth/logout`, () => {
    activeUserPhone = undefined;
    resetMockActiveStudentSession();
    return new HttpResponse(null, { status: 204 });
  }),
  http.get(`${API_BASE_URL}/auth/me`, ({ request }) => {
    if (
      request.headers.get("token") === MOCK_EXPIRED_ACCESS_TOKEN ||
      request.headers.get("authorization") === `Bearer ${MOCK_EXPIRED_ACCESS_TOKEN}`
    ) {
      refreshShouldFail = true;
      return authError("UNAUTHORIZED", 401);
    }
    if (
      request.headers.get("token") !== MOCK_ACCESS_TOKEN &&
      request.headers.get("authorization") !== `Bearer ${MOCK_ACCESS_TOKEN}`
    ) {
      return authError("UNAUTHORIZED", 401);
    }
    const phone = activeUserPhone ?? registrationPhone ?? AUTH_SCENARIO_PHONES.student;
    return HttpResponse.json(userForPhone(phone));
  }),
  http.delete(`${API_BASE_URL}/auth/me`, async ({ request }) => {
    const body = (await request.json()) as { password?: string };
    if (!body.password || body.password === "wrong-password") {
      return authError("PASSWORD_INCORRECT", 400);
    }
    activeUserPhone = undefined;
    return HttpResponse.json({ success: true, deleted: true });
  }),
  http.get(`${API_BASE_URL}/academic/public/catalog`, () =>
    HttpResponse.json(MOCK_ACADEMIC_CATALOG),
  ),
  http.post(`${API_BASE_URL}/devices/change-requests`, async ({ request }) => {
    if (activeUserPhone === AUTH_SCENARIO_PHONES.sessionExpired) {
      refreshShouldFail = true;
      return authError("UNAUTHORIZED", 401);
    }
    const body = (await request.json()) as { reason?: string };
    const created = createMockStudentDeviceRequest(body.reason);
    pushMockNotification({
      type: "device_change_requested",
      title: "طلب تغيير جهاز جديد",
      body: body.reason ?? "قدّم طالب طلب تغيير جهاز للمراجعة.",
      data: { requestId: created.id, newDeviceLabel: created.newDeviceLabel ?? "New device" },
      entityId: created.id,
    });
    return HttpResponse.json(created, { status: 201 });
  }),
  http.get(`${API_BASE_URL}/devices/change-requests/me`, () => {
    const latest = getMockLatestDeviceRequest();
    return latest ? HttpResponse.json(latest) : authError("DEVICE_NOT_REGISTERED", 404);
  }),
];
