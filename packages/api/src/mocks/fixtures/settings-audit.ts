import type {
  AdminAccount,
  AuditLogDetail,
  PlatformSettings,
} from "../../contracts/settings-audit";

export const MOCK_INITIAL_SETTINGS: PlatformSettings = {
  platformCommissionPercent: 15,
  maxDevicesPerStudent: 2,
  orderExpiryHours: 48,
  videoRetentionDays: 30,
  quizUnlockPercent: 75,
  maxOpenOrdersPerStudent: 3,
  supportWhatsappNumber: "+201001234567",
  transferInstructions: {
    ar: "حوّل المبلغ عبر إنستا باي أو فودافون كاش إلى الرقم المعلن ثم أرسل رقم الطلب.",
    en: "Transfer via InstaPay or Vodafone Cash to the published number and include your order number.",
  },
  updatedBy: { id: "super-admin-id", name: "Super Admin" },
  updatedAt: "2026-11-29T18:00:00.000Z",
};

export const MOCK_INITIAL_AUDIT_LOGS: readonly AuditLogDetail[] = [
  {
    id: "audit-001",
    actor: { id: "super-admin-id", name: "Super Admin", role: "super_admin" },
    action: "settings_updated",
    entityType: "platform_settings",
    entityId: "platform",
    details: {
      before: { platformCommissionPercent: 12, maxDevicesPerStudent: 1 },
      after: { platformCommissionPercent: 15, maxDevicesPerStudent: 2 },
    },
    createdAt: "2026-11-29T18:00:00.000Z",
  },
  {
    id: "audit-002",
    actor: { id: "admin-id", name: "Admin User", role: "admin" },
    action: "order_approved",
    entityType: "order",
    entityId: "order-completed-1",
    details: {
      before: { status: "awaiting_payment" },
      after: { status: "completed", approvedBy: "admin-id" },
    },
    createdAt: "2026-11-29T14:20:00.000Z",
  },
  {
    id: "audit-003",
    actor: { id: "admin-id", name: "Admin User", role: "admin" },
    action: "order_rejected",
    entityType: "order",
    entityId: "order-rejected-1",
    details: {
      before: { status: "awaiting_payment" },
      after: { status: "rejected", reason: "Unclear transfer receipt" },
    },
    createdAt: "2026-11-28T11:10:00.000Z",
  },
  {
    id: "audit-004",
    actor: { id: "admin-id", name: "Admin User", role: "admin" },
    action: "teacher_approved",
    entityType: "teacher_application",
    entityId: "approved-teacher-id",
    details: {
      before: { applicationStatus: "pending" },
      after: { applicationStatus: "approved" },
    },
    createdAt: "2026-11-27T09:45:00.000Z",
  },
  {
    id: "audit-005",
    actor: { id: "admin-id", name: "Admin User", role: "admin" },
    action: "device_change_approved",
    entityType: "device_change_request",
    entityId: "dcr-101",
    details: {
      before: { status: "pending", replacedDeviceId: null },
      after: { status: "approved", replacedDeviceId: "device-old-1" },
    },
    createdAt: "2026-11-26T16:30:00.000Z",
  },
  {
    id: "audit-006",
    actor: { id: "super-admin-id", name: "Super Admin", role: "super_admin" },
    action: "admin_created",
    entityType: "user",
    entityId: "admin-2",
    details: {
      before: null,
      after: { email: "sara.admin@example.test", role: "admin", status: "active" },
    },
    createdAt: "2026-11-25T10:00:00.000Z",
  },
  {
    id: "audit-007",
    actor: { id: "super-admin-id", name: "Super Admin", role: "super_admin" },
    action: "user_status_changed",
    entityType: "user",
    entityId: "admin-3",
    details: {
      before: { status: "active" },
      after: { status: "suspended", reason: "Temporary leave" },
    },
    createdAt: "2026-11-24T13:15:00.000Z",
  },
  {
    id: "audit-008",
    actor: { id: "approved-teacher-id", name: "Ahmed Teacher", role: "teacher" },
    action: "teacher_grant_created",
    entityType: "entitlement",
    entityId: "grant-initial-1",
    details: {
      before: null,
      after: { productId: "product-introduction", source: "teacher_grant" },
    },
    createdAt: "2026-11-22T10:00:00.000Z",
  },
];

export const MOCK_INITIAL_ADMIN_ACCOUNTS: readonly AdminAccount[] = [
  {
    id: "super-admin-id",
    name: "Super Admin",
    email: "super-admin@example.test",
    phone: "+201099990000",
    role: "super_admin",
    status: "active",
    createdAt: "2026-09-01T08:00:00.000Z",
  },
  {
    id: "admin-id",
    name: "Admin User",
    email: "admin@example.test",
    phone: "+201055556666",
    role: "admin",
    status: "active",
    createdAt: "2026-09-15T10:00:00.000Z",
  },
  {
    id: "admin-2",
    name: "سارة خالد — Sara Khaled",
    email: "sara.admin@example.test",
    phone: "+201002223344",
    role: "admin",
    status: "active",
    createdAt: "2026-10-10T10:00:00.000Z",
  },
  {
    id: "admin-3",
    name: "محمود عادل — Mahmoud Adel",
    email: "mahmoud.admin@example.test",
    phone: "+201003334455",
    role: "admin",
    status: "suspended",
    createdAt: "2026-10-20T12:00:00.000Z",
  },
];
