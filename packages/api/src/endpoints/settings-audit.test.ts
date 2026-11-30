import { http, HttpResponse } from "msw";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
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
import { tokenStore } from "../auth/token-store";
import { capabilities } from "../config/capabilities";
import { API_BASE_URL } from "../constants/http";
import { PlatformSettingsPatchSchema } from "../contracts/settings-audit";
import { AppError } from "../errors/app-error";
import { login } from "./auth";
import {
  createAdminAccount,
  getAdminSettings,
  getAuditLogDetail,
  listAdminAccounts,
  listAuditLogs,
  updateAdminAccountStatus,
  updateAdminSettings,
} from "./settings-audit";
import { AUTH_SCENARIO_EMAILS, MOCK_ACCESS_TOKEN } from "../mocks/fixtures/auth";
import { resetAuthMockState } from "../mocks/handlers/auth";
import { resetSettingsAuditMockState } from "../mocks/handlers/settings-audit-store";
import { nodeServer } from "../mocks/node";

beforeEach(() => {
  resetAuthMockState();
  resetSettingsAuditMockState();
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
});

afterEach(() => {
  resetAuthMockState();
  resetSettingsAuditMockState();
  tokenStore.clear();
});

describe("settings, audit, and admin accounts contracts and adapters", () => {
  it("validates settings numeric ranges and 2-decimal commission rule", () => {
    expect(
      PlatformSettingsPatchSchema.safeParse({ platformCommissionPercent: 12.75 }).success,
    ).toBe(true);
    expect(
      PlatformSettingsPatchSchema.safeParse({ platformCommissionPercent: 12.755 }).success,
    ).toBe(false);
    expect(PlatformSettingsPatchSchema.safeParse({ maxDevicesPerStudent: 6 }).success).toBe(false);
    expect(PlatformSettingsPatchSchema.safeParse({ orderExpiryHours: 200 }).success).toBe(false);
    expect(PlatformSettingsPatchSchema.safeParse({ videoRetentionDays: 400 }).success).toBe(false);
    expect(PlatformSettingsPatchSchema.safeParse({ quizUnlockPercent: 0 }).success).toBe(false);
    expect(PlatformSettingsPatchSchema.safeParse({ maxOpenOrdersPerStudent: 11 }).success).toBe(
      false,
    );
    expect(PlatformSettingsPatchSchema.safeParse({}).success).toBe(false);
  });

  it("adapts legacy live audit logs, wrapped admin accounts, and domain errors", () => {
    const liveAudit = adaptLiveAuditLogList({
      items: [
        {
          id: "a-1",
          actorId: "super-1",
          action: "settings_updated",
          entityId: "platform",
          createdAt: "2026-11-30T10:00:00.000Z",
        },
      ],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    expect(liveAudit.items[0]?.entityType).toBe("record");

    const wrappedAdmin = adaptAdminAccount({
      data: {
        id: "u-1",
        name: "Admin One",
        email: "one@example.test",
        phone: "+201012345678",
        roles: "ADMIN",
        status: "active",
        createdAt: "2026-11-30T10:00:00.000Z",
      },
    });
    expect(wrappedAdmin.role).toBe("admin");

    const wrappedSuper = adaptAdminAccount({
      data: {
        id: "u-2",
        name: "Super Two",
        email: "super@example.test",
        phone: "+201012345679",
        role: "super_admin",
        status: "active",
        createdAt: "2026-11-30T10:00:00.000Z",
      },
    });
    expect(wrappedSuper.role).toBe("super_admin");

    expect(
      adaptSettingsError(
        new AppError({
          code: "SETTINGS_INVALID",
          status: 400,
          message_key: "errors:requestFailed",
          details: { platformCommissionPercent: "Too high" },
        }),
      ).message_key,
    ).toBe("errors:settingsInvalid");
    expect(
      adaptSettingsError(
        new AppError({ code: "FORBIDDEN", status: 403, message_key: "errors:forbidden" }),
      ).status,
    ).toBe(403);
    expect(adaptSettingsError(new Error("boom")).code).toBe("NETWORK_ERROR");

    expect(
      adaptAdminAccountError(
        new AppError({ code: "PHONE_TAKEN", status: 409, message_key: "errors:requestFailed" }),
      ).message_key,
    ).toBe("errors:phoneTaken");
    expect(
      adaptAdminAccountError(
        new AppError({ code: "SERVER_ERROR", status: 500, message_key: "errors:requestFailed" }),
      ).status,
    ).toBe(500);
    expect(adaptAdminAccountError("offline").code).toBe("NETWORK_ERROR");

    expect(() => adaptPlatformSettings({})).toThrow();
    expect(() => adaptAuditLogList({})).toThrow();
    expect(() => adaptAuditLogDetail({})).toThrow();
    expect(() => adaptAdminAccountList({})).toThrow();
  });
});

describe("settings, audit, and admin accounts endpoints (mock mode)", () => {
  it("reads/updates settings, records audit trail, filters audit logs, and manages admin accounts", async () => {
    const controller = new AbortController();
    const initial = await getAdminSettings(controller.signal);
    expect(initial.platformCommissionPercent).toBe(15);

    const updated = await updateAdminSettings({ platformCommissionPercent: 18.5 });
    expect(updated.platformCommissionPercent).toBe(18.5);
    expect(updated.updatedBy?.id).toBe("super-admin-id");

    const audits = await listAuditLogs(
      {
        actorId: "super-admin-id",
        action: "settings_updated",
        entityType: "platform_settings",
        entityId: "platform",
        from: "2026-11-01",
        to: "2026-12-31",
      },
      controller.signal,
    );
    expect(audits.items.length).toBeGreaterThanOrEqual(2);

    const detail = await getAuditLogDetail(audits.items[0]!.id, controller.signal);
    expect(detail.details.after).toMatchObject({ platformCommissionPercent: 18.5 });
    await expect(getAuditLogDetail("missing-audit")).rejects.toMatchObject({ status: 404 });

    const admins = await listAdminAccounts(1, 20, controller.signal);
    expect(admins.items.length).toBe(4);

    const created = await createAdminAccount({
      name: "New Ops Admin",
      email: "ops.new@example.test",
      phone: "+201098765432",
      password: "StrongPassword!2026",
    });
    expect(created.status).toBe("active");

    await expect(
      createAdminAccount({
        name: "Dup Email",
        email: "ops.new@example.test",
        phone: "+201098765433",
        password: "StrongPassword!2026",
      }),
    ).rejects.toMatchObject({ code: "EMAIL_TAKEN", message_key: "errors:emailTaken" });

    await expect(
      createAdminAccount({
        name: "Dup Phone",
        email: "ops.other@example.test",
        phone: "+201098765432",
        password: "StrongPassword!2026",
      }),
    ).rejects.toMatchObject({ code: "PHONE_TAKEN", message_key: "errors:phoneTaken" });

    await expect(
      createAdminAccount({
        name: "Long Pass",
        email: "ops.long@example.test",
        phone: "+201098765434",
        password: "a".repeat(73),
      }),
    ).rejects.toThrow();

    const suspended = await updateAdminAccountStatus(created.id, {
      status: "suspended",
      reason: "Role rotation",
    });
    expect(suspended.status).toBe("suspended");
    await expect(
      updateAdminAccountStatus("missing-admin", { status: "active", reason: "Check" }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it("returns 403 for plain admin, maps SETTINGS_INVALID, and guards capabilities", async () => {
    await login({ email: AUTH_SCENARIO_EMAILS.admin, password: "Password1!" });
    await expect(getAdminSettings()).rejects.toMatchObject({ status: 403 });
    await expect(updateAdminSettings({ orderExpiryHours: 24 })).rejects.toMatchObject({
      status: 403,
    });
    await expect(listAuditLogs()).rejects.toMatchObject({ status: 403 });
    await expect(getAuditLogDetail("audit-001")).rejects.toMatchObject({ status: 403 });
    await expect(listAdminAccounts()).rejects.toMatchObject({ status: 403 });
    await expect(
      createAdminAccount({
        name: "Blocked",
        email: "blocked@example.test",
        phone: "+201000001111",
        password: "StrongPassword!2026",
      }),
    ).rejects.toMatchObject({ status: 403 });
    await expect(
      updateAdminAccountStatus("admin-2", { status: "suspended", reason: "No access" }),
    ).rejects.toMatchObject({ status: 403 });

    resetAuthMockState();
    nodeServer.use(
      http.patch(`${API_BASE_URL}/admin/settings`, () =>
        HttpResponse.json(
          {
            error: {
              code: "SETTINGS_INVALID",
              message: "Invalid",
              details: { platformCommissionPercent: "Out of range" },
            },
          },
          { status: 400 },
        ),
      ),
    );
    await expect(updateAdminSettings({ platformCommissionPercent: 10 })).rejects.toMatchObject({
      code: "SETTINGS_INVALID",
      message_key: "errors:settingsInvalid",
    });

    const saved = {
      adminSettings: capabilities.adminSettings,
      auditLog: capabilities.auditLog,
      adminAccounts: capabilities.adminAccounts,
    };
    try {
      capabilities.adminSettings = false;
      capabilities.auditLog = false;
      capabilities.adminAccounts = false;
      await expect(getAdminSettings()).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
      await expect(updateAdminSettings({ orderExpiryHours: 24 })).rejects.toMatchObject({
        code: "CAPABILITY_UNAVAILABLE",
      });
      await expect(listAuditLogs()).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
      await expect(getAuditLogDetail("audit-001")).rejects.toMatchObject({
        code: "CAPABILITY_UNAVAILABLE",
      });
      await expect(listAdminAccounts()).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
      await expect(
        createAdminAccount({
          name: "Off",
          email: "off@example.test",
          phone: "+201000002222",
          password: "StrongPassword!2026",
        }),
      ).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
      await expect(
        updateAdminAccountStatus("admin-2", { status: "suspended", reason: "Off" }),
      ).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
    } finally {
      capabilities.adminSettings = saved.adminSettings;
      capabilities.auditLog = saved.auditLog;
      capabilities.adminAccounts = saved.adminAccounts;
    }
  });
});
