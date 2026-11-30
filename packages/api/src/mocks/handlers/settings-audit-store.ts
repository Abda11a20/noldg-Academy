import type {
  AdminAccount,
  AuditLogDetail,
  PlatformSettings,
  PlatformSettingsPatch,
} from "../../contracts/settings-audit";
import {
  MOCK_INITIAL_ADMIN_ACCOUNTS,
  MOCK_INITIAL_AUDIT_LOGS,
  MOCK_INITIAL_SETTINGS,
} from "../fixtures/settings-audit";

let settingsState: PlatformSettings = structuredClone(MOCK_INITIAL_SETTINGS);
let auditLogsState: AuditLogDetail[] = structuredClone([...MOCK_INITIAL_AUDIT_LOGS]);
let adminsState: AdminAccount[] = structuredClone([...MOCK_INITIAL_ADMIN_ACCOUNTS]);
let nextSequence = 100;

export function getMockSettings(): PlatformSettings {
  return structuredClone(settingsState);
}

export function patchMockSettings(
  patch: PlatformSettingsPatch,
  actor: { id: string; name: string },
): PlatformSettings {
  const before: Record<string, unknown> = {};
  const after: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) {
      before[key] = settingsState[key as keyof PlatformSettings];
      after[key] = value;
    }
  }
  const updatedAt = new Date().toISOString();
  settingsState = {
    ...settingsState,
    ...(after as Partial<PlatformSettings>),
    updatedBy: actor,
    updatedAt,
  };
  auditLogsState.unshift({
    id: `audit-${nextSequence++}`,
    actor: { ...actor, role: "super_admin" },
    action: "settings_updated",
    entityType: "platform_settings",
    entityId: "platform",
    details: { before, after },
    createdAt: updatedAt,
  });
  return structuredClone(settingsState);
}

export function getMockAuditLogs(): AuditLogDetail[] {
  return auditLogsState;
}

export function getMockAdminAccounts(): AdminAccount[] {
  return adminsState;
}

export function addMockAdminAccount(input: {
  name: string;
  email: string;
  phone: string;
  actor: { id: string; name: string };
}): AdminAccount {
  const now = new Date().toISOString();
  const created: AdminAccount = {
    id: `admin-${nextSequence++}`,
    name: input.name,
    email: input.email.toLowerCase(),
    phone: input.phone,
    role: "admin",
    status: "active",
    createdAt: now,
  };
  adminsState = [created, ...adminsState];
  auditLogsState.unshift({
    id: `audit-${nextSequence++}`,
    actor: { ...input.actor, role: "super_admin" },
    action: "admin_created",
    entityType: "user",
    entityId: created.id,
    details: { before: null, after: { email: created.email, role: "admin", status: "active" } },
    createdAt: now,
  });
  return structuredClone(created);
}

export function setMockAdminAccountStatus(
  adminId: string,
  status: "active" | "suspended",
  reason: string,
  actor: { id: string; name: string },
): AdminAccount | null {
  const existing = adminsState.find((a) => a.id === adminId);
  if (!existing) return null;
  const previousStatus = existing.status;
  existing.status = status;
  const now = new Date().toISOString();
  auditLogsState.unshift({
    id: `audit-${nextSequence++}`,
    actor: { ...actor, role: "super_admin" },
    action: "user_status_changed",
    entityType: "user",
    entityId: adminId,
    details: { before: { status: previousStatus }, after: { status, reason } },
    createdAt: now,
  });
  return structuredClone(existing);
}

/** Restores F11 mock settings, audit log, and admin account state between tests. */
export function resetSettingsAuditMockState(): void {
  settingsState = structuredClone(MOCK_INITIAL_SETTINGS);
  auditLogsState = structuredClone([...MOCK_INITIAL_AUDIT_LOGS]);
  adminsState = structuredClone([...MOCK_INITIAL_ADMIN_ACCOUNTS]);
  nextSequence = 100;
}
