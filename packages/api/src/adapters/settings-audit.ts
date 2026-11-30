import { z } from "zod";
import { AppError } from "../errors/app-error";
import {
  AdminAccountListSchema,
  AdminAccountSchema,
  AuditLogDetailSchema,
  AuditLogListSchema,
  PlatformSettingsSchema,
  type AdminAccount,
  type AdminAccountList,
  type AuditLogDetail,
  type AuditLogList,
  type PlatformSettings,
} from "../contracts/settings-audit";

const INVALID_RESPONSE = {
  code: "RESPONSE_VALIDATION_FAILED",
  status: 502,
  message_key: "errors:invalidResponse",
} as const;

const ADMIN_ERROR_KEYS: Readonly<Record<string, string>> = {
  EMAIL_TAKEN: "errors:emailTaken",
  PHONE_TAKEN: "errors:phoneTaken",
  PASSWORD_TOO_LONG: "errors:passwordTooLong",
};

function parseStrict<T>(schema: z.ZodType<T>, payload: unknown): T {
  const parsed = schema.safeParse(payload);
  if (!parsed.success) {
    throw new AppError({ ...INVALID_RESPONSE, details: parsed.error.issues });
  }
  return parsed.data;
}

const LegacyAuditItemSchema = z.object({
  id: z.string().min(1),
  actorId: z.string().min(1),
  action: z.string().min(1),
  entityId: z.string().min(1),
  createdAt: z.string().min(1),
});

const LegacyAuditListSchema = z.object({
  items: z.array(LegacyAuditItemSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});

const LegacyAdminUserSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  email: z.string().email(),
  phone: z.string().min(4),
  roles: z.string().optional(),
  role: z.string().optional(),
  status: z.enum(["active", "suspended"]),
  createdAt: z.string().min(1),
});

/** Validates typed platform settings response. */
export function adaptPlatformSettings(payload: unknown): PlatformSettings {
  return parseStrict(PlatformSettingsSchema, payload);
}

/** Normalizes settings update errors, preserving `SETTINGS_INVALID` field details. */
export function adaptSettingsError(error: unknown): AppError {
  if (error instanceof AppError) {
    if (error.code === "SETTINGS_INVALID") {
      return new AppError({
        code: "SETTINGS_INVALID",
        status: error.status,
        message_key: "errors:settingsInvalid",
        ...(error.details === undefined ? {} : { details: error.details }),
      });
    }
    return error;
  }
  return new AppError({
    code: "NETWORK_ERROR",
    status: 0,
    message_key: "errors:network",
  });
}

/** Validates target append-only audit log list response. */
export function adaptAuditLogList(payload: unknown): AuditLogList {
  return parseStrict(AuditLogListSchema, payload);
}

/** Adapts legacy `GET /api/audit-logs` items into the target list shape. */
export function adaptLiveAuditLogList(payload: unknown): AuditLogList {
  const legacy = parseStrict(LegacyAuditListSchema, payload);
  return parseStrict(AuditLogListSchema, {
    items: legacy.items.map((row) => ({
      id: row.id,
      actor: { id: row.actorId, name: row.actorId, role: "super_admin" as const },
      action: row.action,
      entityType: "record",
      entityId: row.entityId,
      createdAt: row.createdAt,
    })),
    page: legacy.page,
    pageSize: legacy.pageSize,
    total: legacy.total,
  });
}

/** Validates single audit log detail response with plain-JSON `before`/`after`. */
export function adaptAuditLogDetail(payload: unknown): AuditLogDetail {
  return parseStrict(AuditLogDetailSchema, payload);
}

/** Validates admin account list response. */
export function adaptAdminAccountList(payload: unknown): AdminAccountList {
  return parseStrict(AdminAccountListSchema, payload);
}

/** Validates target or legacy (`{ data }` wrapped) admin account record. */
export function adaptAdminAccount(payload: unknown): AdminAccount {
  if (typeof payload === "object" && payload !== null && "data" in payload) {
    const raw = parseStrict(LegacyAdminUserSchema, (payload as { data: unknown }).data);
    const normalizedRole =
      (raw.role ?? raw.roles ?? "admin").toLowerCase() === "super_admin" ? "super_admin" : "admin";
    return parseStrict(AdminAccountSchema, {
      id: raw.id,
      name: raw.name,
      email: raw.email,
      phone: raw.phone,
      role: normalizedRole,
      status: raw.status,
      createdAt: raw.createdAt,
    });
  }
  return parseStrict(AdminAccountSchema, payload);
}

/** Maps admin creation error codes (`EMAIL_TAKEN`, `PHONE_TAKEN`, `PASSWORD_TOO_LONG`). */
export function adaptAdminAccountError(error: unknown): AppError {
  if (error instanceof AppError) {
    const mapped = ADMIN_ERROR_KEYS[error.code];
    if (mapped) {
      return new AppError({ code: error.code, status: error.status, message_key: mapped });
    }
    return error;
  }
  return new AppError({
    code: "NETWORK_ERROR",
    status: 0,
    message_key: "errors:network",
  });
}
