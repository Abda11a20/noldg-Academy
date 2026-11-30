import { z } from "zod";
import { createCapabilityError } from "../adapters/auth/errors";
import {
  adaptAdminAccount,
  adaptAdminAccountError,
  adaptAdminAccountList,
  adaptAuditLogDetail,
  adaptAuditLogList,
  adaptLiveAuditLogList,
  adaptPlatformSettings,
  adaptSettingsError,
} from "../adapters/settings-audit";
import { capabilities } from "../config/capabilities";
import {
  AuditLogQuerySchema,
  CreateAdminInputSchema,
  PlatformSettingsPatchSchema,
  UpdateAdminAccountStatusInputSchema,
  type AdminAccount,
  type AdminAccountList,
  type AuditLogDetail,
  type AuditLogList,
  type AuditLogQuery,
  type CreateAdminInput,
  type PlatformSettings,
  type PlatformSettingsPatch,
  type UpdateAdminAccountStatusInput,
} from "../contracts/settings-audit";
import { request } from "../http/client";
import { apiMode } from "../mocks/mode";

const unknownSchema = z.unknown();

/** Loads typed platform settings for super admins. */
export async function getAdminSettings(signal?: AbortSignal): Promise<PlatformSettings> {
  if (!capabilities.adminSettings) throw createCapabilityError("adminSettings");
  const raw = await request("/admin/settings", unknownSchema, { ...(signal ? { signal } : {}) });
  return adaptPlatformSettings(raw);
}

/** Updates typed platform settings after client range validation. */
export async function updateAdminSettings(patch: PlatformSettingsPatch): Promise<PlatformSettings> {
  if (!capabilities.adminSettings) throw createCapabilityError("adminSettings");
  const body = PlatformSettingsPatchSchema.parse(patch);
  try {
    const raw = await request("/admin/settings", unknownSchema, { method: "PATCH", body });
    return adaptPlatformSettings(raw);
  } catch (error) {
    throw adaptSettingsError(error);
  }
}

/** Lists append-only audit log entries with filters and pagination. */
export async function listAuditLogs(
  query?: Partial<AuditLogQuery>,
  signal?: AbortSignal,
): Promise<AuditLogList> {
  if (!capabilities.auditLog) throw createCapabilityError("auditLog");
  const parsed = AuditLogQuerySchema.parse(query ?? {});
  const params = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
  });
  for (const [key, value] of Object.entries({
    actorId: parsed.actorId,
    action: parsed.action,
    entityType: parsed.entityType,
    entityId: parsed.entityId,
    from: parsed.from,
    to: parsed.to,
  })) {
    if (value) params.set(key, value);
  }
  const path =
    apiMode === "live"
      ? `/audit-logs?${params.toString()}`
      : `/admin/audit-logs?${params.toString()}`;
  const raw = await request(path, unknownSchema, { ...(signal ? { signal } : {}) });
  return apiMode === "live" ? adaptLiveAuditLogList(raw) : adaptAuditLogList(raw);
}

/** Fetches one audit log entry with plain-JSON `before` and `after` details. */
export async function getAuditLogDetail(
  auditId: string,
  signal?: AbortSignal,
): Promise<AuditLogDetail> {
  if (!capabilities.auditLog) throw createCapabilityError("auditLog");
  const raw = await request(`/admin/audit-logs/${encodeURIComponent(auditId)}`, unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptAuditLogDetail(raw);
}

/** Lists admin accounts for super-admin management. */
export async function listAdminAccounts(
  page = 1,
  pageSize = 20,
  signal?: AbortSignal,
): Promise<AdminAccountList> {
  if (!capabilities.adminAccounts) throw createCapabilityError("adminAccounts");
  const params = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
  const raw = await request(`/admin/admins?${params.toString()}`, unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptAdminAccountList(raw);
}

/** Creates an admin account; enforces 72-byte UTF-8 password limit and never logs credentials. */
export async function createAdminAccount(input: CreateAdminInput): Promise<AdminAccount> {
  if (!capabilities.adminAccounts) throw createCapabilityError("adminAccounts");
  const body = CreateAdminInputSchema.parse(input);
  const path = apiMode === "live" ? "/users/admin" : "/admin/admins";
  try {
    const raw = await request(path, unknownSchema, { method: "POST", body });
    return adaptAdminAccount(raw);
  } catch (error) {
    throw adaptAdminAccountError(error);
  }
}

/** Suspends or reactivates an admin account with a required reason (no delete exists). */
export async function updateAdminAccountStatus(
  adminId: string,
  input: UpdateAdminAccountStatusInput,
): Promise<AdminAccount> {
  if (!capabilities.adminAccounts) throw createCapabilityError("adminAccounts");
  const body = UpdateAdminAccountStatusInputSchema.parse(input);
  const path =
    apiMode === "live"
      ? `/users/${encodeURIComponent(adminId)}/status`
      : `/admin/admins/${encodeURIComponent(adminId)}/status`;
  const raw = await request(path, unknownSchema, { method: "PATCH", body });
  return adaptAdminAccount(raw);
}
