import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import {
  CreateAdminInputSchema,
  PlatformSettingsPatchSchema,
  UpdateAdminAccountStatusInputSchema,
} from "../../contracts/settings-audit";
import { MOCK_AUTH_USERS } from "../fixtures/auth";
import { getActiveMockUserEmail } from "./auth";
import {
  addMockAdminAccount,
  getMockAdminAccounts,
  getMockAuditLogs,
  getMockSettings,
  patchMockSettings,
  setMockAdminAccountStatus,
} from "./settings-audit-store";

function apiError(code: string, status: number, details?: unknown) {
  return HttpResponse.json(
    { error: { code, message: code, ...(details === undefined ? {} : { details }) } },
    { status },
  );
}

function getSuperAdminActor() {
  const email = getActiveMockUserEmail();
  if (!email) return { id: "super-admin-id", name: "Super Admin" };
  const user = MOCK_AUTH_USERS[email];
  if (user && user.role !== "super_admin") return null;
  return { id: user?.id ?? "super-admin-id", name: user?.name ?? "Super Admin" };
}

function matchesAuditDate(createdAt: string, url: URL): boolean {
  const date = createdAt.slice(0, 10);
  const from = url.searchParams.get("from");
  const to = url.searchParams.get("to");
  if (from && date < from) return false;
  return !to || date <= to;
}

function matchesAuditEntry(entry: ReturnType<typeof getMockAuditLogs>[number], url: URL): boolean {
  if (!matchesAuditDate(entry.createdAt, url)) return false;
  const actorId = url.searchParams.get("actorId");
  const action = url.searchParams.get("action");
  const entityType = url.searchParams.get("entityType");
  const entityId = (url.searchParams.get("entityId") ?? "").trim().toLowerCase();
  if (actorId && entry.actor.id !== actorId) return false;
  if (action && entry.action !== action) return false;
  if (entityType && entry.entityType !== entityType) return false;
  return !entityId || entry.entityId.toLowerCase().includes(entityId);
}

export const settingsAuditHandlers = [
  http.get(`${API_BASE_URL}/admin/settings`, () => {
    if (!getSuperAdminActor()) return apiError("FORBIDDEN", 403);
    return HttpResponse.json(getMockSettings());
  }),
  http.patch(`${API_BASE_URL}/admin/settings`, async ({ request }) => {
    const actor = getSuperAdminActor();
    if (!actor) return apiError("FORBIDDEN", 403);
    const parsed = PlatformSettingsPatchSchema.safeParse(await request.json());
    if (!parsed.success) {
      const details: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        details[issue.path.join(".") || "settings"] = issue.message;
      }
      return apiError("SETTINGS_INVALID", 400, details);
    }
    return HttpResponse.json(patchMockSettings(parsed.data, actor));
  }),
  http.get(`${API_BASE_URL}/admin/audit-logs`, ({ request }) => {
    if (!getSuperAdminActor()) return apiError("FORBIDDEN", 403);
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = Math.max(1, Number(url.searchParams.get("pageSize") ?? 20));
    const filtered = getMockAuditLogs().filter((entry) => matchesAuditEntry(entry, url));

    const items = filtered.slice((page - 1) * pageSize, page * pageSize).map((entry) => ({
      id: entry.id,
      actor: entry.actor,
      action: entry.action,
      entityType: entry.entityType,
      entityId: entry.entityId,
      createdAt: entry.createdAt,
    }));
    return HttpResponse.json({ items, page, pageSize, total: filtered.length });
  }),
  http.get(`${API_BASE_URL}/admin/audit-logs/:auditId`, ({ params }) => {
    if (!getSuperAdminActor()) return apiError("FORBIDDEN", 403);
    const found = getMockAuditLogs().find((entry) => entry.id === params.auditId);
    return found ? HttpResponse.json(found) : apiError("NOT_FOUND", 404);
  }),
  http.get(`${API_BASE_URL}/admin/admins`, ({ request }) => {
    if (!getSuperAdminActor()) return apiError("FORBIDDEN", 403);
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = Math.max(1, Number(url.searchParams.get("pageSize") ?? 20));
    const list = getMockAdminAccounts();
    return HttpResponse.json({
      items: list.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total: list.length,
    });
  }),
  http.post(`${API_BASE_URL}/admin/admins`, async ({ request }) => {
    const actor = getSuperAdminActor();
    if (!actor) return apiError("FORBIDDEN", 403);
    const parsed = CreateAdminInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      const tooLong = parsed.error.issues.some((i) => i.message === "PASSWORD_TOO_LONG");
      return apiError(tooLong ? "PASSWORD_TOO_LONG" : "VALIDATION_ERROR", 400);
    }
    const existing = getMockAdminAccounts();
    if (existing.some((a) => a.email.toLowerCase() === parsed.data.email.toLowerCase())) {
      return apiError("EMAIL_TAKEN", 409);
    }
    if (existing.some((a) => a.phone === parsed.data.phone)) {
      return apiError("PHONE_TAKEN", 409);
    }
    const created = addMockAdminAccount({
      name: parsed.data.name,
      email: parsed.data.email,
      phone: parsed.data.phone,
      actor,
    });
    return HttpResponse.json(created, { status: 201 });
  }),
  http.patch(`${API_BASE_URL}/admin/admins/:adminId/status`, async ({ params, request }) => {
    const actor = getSuperAdminActor();
    if (!actor) return apiError("FORBIDDEN", 403);
    const parsed = UpdateAdminAccountStatusInputSchema.safeParse(await request.json());
    if (!parsed.success) return apiError("VALIDATION_ERROR", 400);
    const updated = setMockAdminAccountStatus(
      String(params.adminId),
      parsed.data.status,
      parsed.data.reason,
      actor,
    );
    return updated ? HttpResponse.json(updated) : apiError("NOT_FOUND", 404);
  }),
];
