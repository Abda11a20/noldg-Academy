import { z } from "zod";
import { IdSchema, IsoTimestampSchema } from "./common";
import { CairoDateSchema } from "./finance";

const MAX_BCRYPT_UTF8_BYTES = 72;

function hasAtMostTwoDecimals(value: number): boolean {
  return Math.abs(Math.round(value * 100) - value * 100) < 1e-9;
}

function utf8ByteLength(value: string): number {
  return new TextEncoder().encode(value).length;
}

export const TransferInstructionsSchema = z
  .object({
    ar: z.string().trim().min(1).max(5000),
    en: z.string().trim().min(1).max(5000),
  })
  .strict();

export const PlatformSettingsValuesSchema = z
  .object({
    platformCommissionPercent: z
      .number()
      .min(0)
      .max(100)
      .refine(hasAtMostTwoDecimals, "Up to 2 decimal places allowed"),
    maxDevicesPerStudent: z.number().int().min(1).max(5),
    orderExpiryHours: z.number().int().min(1).max(168),
    videoRetentionDays: z.number().int().min(1).max(365),
    quizUnlockPercent: z.number().int().min(1).max(100),
    maxOpenOrdersPerStudent: z.number().int().min(1).max(10),
    supportWhatsappNumber: z.string().trim().min(4).max(32),
    transferInstructions: TransferInstructionsSchema,
  })
  .strict();

export const PlatformSettingsSchema = PlatformSettingsValuesSchema.extend({
  updatedBy: z
    .object({ id: IdSchema, name: z.string().min(1) })
    .strict()
    .nullable(),
  updatedAt: IsoTimestampSchema,
}).strict();

export const PlatformSettingsPatchSchema = PlatformSettingsValuesSchema.partial()
  .strict()
  .refine((data) => Object.keys(data).length > 0, "At least one setting must be provided");

export const AuditActorSchema = z
  .object({
    id: IdSchema,
    name: z.string().min(1),
    role: z.enum(["student", "teacher", "admin", "super_admin"]),
  })
  .strict();

export const AuditLogItemSchema = z
  .object({
    id: IdSchema,
    actor: AuditActorSchema,
    action: z.string().min(1),
    entityType: z.string().min(1),
    entityId: z.string().min(1),
    createdAt: IsoTimestampSchema,
  })
  .strict();

export const AuditLogDetailSchema = AuditLogItemSchema.extend({
  details: z
    .object({
      before: z.unknown().nullable(),
      after: z.unknown().nullable(),
    })
    .strict(),
}).strict();

export const AuditLogListSchema = z
  .object({
    items: z.array(AuditLogItemSchema),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const AuditLogQuerySchema = z.object({
  actorId: IdSchema.optional(),
  action: z.string().trim().max(64).optional(),
  entityType: z.string().trim().max(64).optional(),
  entityId: z.string().trim().max(128).optional(),
  from: CairoDateSchema.optional(),
  to: CairoDateSchema.optional(),
  page: z.number().int().positive().default(1),
  pageSize: z.number().int().min(1).max(100).default(20),
});

export const AdminAccountStatusSchema = z.enum(["active", "suspended"]);

export const AdminAccountSchema = z
  .object({
    id: IdSchema,
    name: z.string().min(1),
    email: z.string().email(),
    phone: z.string().min(4).max(64),
    role: z.enum(["admin", "super_admin"]),
    status: AdminAccountStatusSchema,
    createdAt: IsoTimestampSchema,
  })
  .strict();

export const AdminAccountListSchema = z
  .object({
    items: z.array(AdminAccountSchema),
    page: z.number().int().positive(),
    pageSize: z.number().int().positive(),
    total: z.number().int().nonnegative(),
  })
  .strict();

export const CreateAdminInputSchema = z
  .object({
    name: z.string().trim().min(2).max(120),
    email: z.string().trim().email().max(320),
    phone: z.string().trim().min(6).max(64),
    password: z
      .string()
      .min(8)
      .refine((value) => utf8ByteLength(value) <= MAX_BCRYPT_UTF8_BYTES, "PASSWORD_TOO_LONG"),
  })
  .strict();

export const UpdateAdminAccountStatusInputSchema = z
  .object({
    status: AdminAccountStatusSchema,
    reason: z.string().trim().min(3).max(500),
  })
  .strict();

export type PlatformSettingsValues = z.infer<typeof PlatformSettingsValuesSchema>;
export type PlatformSettings = z.infer<typeof PlatformSettingsSchema>;
export type PlatformSettingsPatch = z.infer<typeof PlatformSettingsPatchSchema>;
export type AuditLogItem = z.infer<typeof AuditLogItemSchema>;
export type AuditLogDetail = z.infer<typeof AuditLogDetailSchema>;
export type AuditLogList = z.infer<typeof AuditLogListSchema>;
export type AuditLogQuery = z.infer<typeof AuditLogQuerySchema>;
export type AdminAccount = z.infer<typeof AdminAccountSchema>;
export type AdminAccountList = z.infer<typeof AdminAccountListSchema>;
export type CreateAdminInput = z.infer<typeof CreateAdminInputSchema>;
export type UpdateAdminAccountStatusInput = z.infer<typeof UpdateAdminAccountStatusInputSchema>;
