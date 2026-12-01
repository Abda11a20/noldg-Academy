import { z } from "zod";
import { AuthPasswordSchema, AuthStatusSchema, LoginPasswordSchema } from "./auth";

export const ACCOUNT_ERROR_CODES = [
  "REQUEST_ALREADY_DECIDED",
  "DEVICE_NOT_FOUND",
  "PASSWORD_INCORRECT",
  "PASSWORD_TOO_LONG",
] as const;

export const AccountErrorCodeSchema = z.enum(ACCOUNT_ERROR_CODES);
export type AccountErrorCode = z.infer<typeof AccountErrorCodeSchema>;

const nameSchema = z.string().trim().min(1, "name").max(255, "name");
const phoneSchema = z.string().trim().min(1, "phone").max(64, "phone");
const trackIdSchema = z.string().trim().min(1, "track").max(64, "track");
const reasonSchema = z.string().trim().min(1, "reason").max(1000, "reason");

export const UpdateProfileInputSchema = z
  .object({
    name: nameSchema.optional(),
    phone: phoneSchema.optional(),
    parentPhone: phoneSchema.optional(),
    trackId: trackIdSchema.optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.phone !== undefined ||
      value.parentPhone !== undefined ||
      value.trackId !== undefined,
    "empty_profile_update",
  );
export type UpdateProfileInput = z.infer<typeof UpdateProfileInputSchema>;

export const ChangePasswordInputSchema = z.object({
  currentPassword: LoginPasswordSchema,
  newPassword: AuthPasswordSchema,
});
export type ChangePasswordInput = z.infer<typeof ChangePasswordInputSchema>;

export const ChangePasswordResponseSchema = z
  .object({
    success: z.boolean().optional(),
    accessToken: z.string().min(1).optional(),
    expiresInSeconds: z.number().int().positive().nullable().optional(),
  })
  .optional();

export const UpdateTeacherProfileInputSchema = z
  .object({
    name: nameSchema.optional(),
    phone: phoneSchema.optional(),
    bio: z.string().trim().min(1, "bio").max(1000, "bio").optional(),
    image: z
      .custom<File>((file) => typeof File !== "undefined" && file instanceof File, "file")
      .optional(),
  })
  .refine(
    (value) =>
      value.name !== undefined ||
      value.phone !== undefined ||
      value.bio !== undefined ||
      value.image !== undefined,
    "empty_teacher_profile_update",
  );
export type UpdateTeacherProfileInput = z.infer<typeof UpdateTeacherProfileInputSchema>;

export const TeacherProfileResponseSchema = z.object({
  name: z.string().optional(),
  phone: z.string().optional(),
  bio: z.string().optional(),
  avatarUrl: z.string().optional(),
});
export type TeacherProfileResponse = z.infer<typeof TeacherProfileResponseSchema>;

export const RegisteredDeviceSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  firstSeenAt: z.string().min(1),
  lastSeenAt: z.string().min(1),
  current: z.boolean(),
});
export type RegisteredDevice = z.infer<typeof RegisteredDeviceSchema>;

export const MyDevicesResponseSchema = z.object({
  items: z.array(RegisteredDeviceSchema),
  limit: z.number().int().positive().optional(),
});
export type MyDevicesResponse = z.infer<typeof MyDevicesResponseSchema>;

export const DeviceChangeStatusSchema = z.enum(["pending", "approved", "rejected"]);
export type DeviceChangeStatus = z.infer<typeof DeviceChangeStatusSchema>;

export const MyDeviceChangeRequestSchema = z.object({
  id: z.string().min(1),
  status: DeviceChangeStatusSchema,
  reason: z.string().nullable().optional(),
  rejectionReason: z.string().nullable().optional(),
  newDeviceLabel: z.string().nullable().optional(),
  requestedAt: z.string().nullable().optional(),
  decidedAt: z.string().nullable().optional(),
});
export type MyDeviceChangeRequest = z.infer<typeof MyDeviceChangeRequestSchema>;

export const AdminDeviceRequestStudentSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(1),
});

export const AdminDeviceChangeRequestSchema = z.object({
  id: z.string().min(1),
  status: DeviceChangeStatusSchema,
  reason: z.string(),
  rejectionReason: z.string().nullable().optional(),
  newDeviceLabel: z.string().min(1),
  requestedAt: z.string().min(1),
  decidedAt: z.string().nullable().optional(),
  replacedDeviceId: z.string().nullable().optional(),
  student: AdminDeviceRequestStudentSchema,
  currentDevices: z.array(RegisteredDeviceSchema),
});
export type AdminDeviceChangeRequest = z.infer<typeof AdminDeviceChangeRequestSchema>;

export const AdminDeviceChangeListQuerySchema = z.object({
  status: DeviceChangeStatusSchema.optional(),
  q: z.string().trim().max(255).optional(),
  page: z.number().int().positive().optional(),
  pageSize: z.number().int().positive().max(100).optional(),
});
export type AdminDeviceChangeListQuery = z.infer<typeof AdminDeviceChangeListQuerySchema>;

export const AdminDeviceChangeListResponseSchema = z.object({
  items: z.array(AdminDeviceChangeRequestSchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});
export type AdminDeviceChangeListResponse = z.infer<typeof AdminDeviceChangeListResponseSchema>;

export const ApproveDeviceChangeInputSchema = z.object({
  replaceDeviceId: z.string().trim().min(1, "replace_device"),
});
export type ApproveDeviceChangeInput = z.infer<typeof ApproveDeviceChangeInputSchema>;

export const RejectDeviceChangeInputSchema = z.object({
  reason: reasonSchema,
});
export type RejectDeviceChangeInput = z.infer<typeof RejectDeviceChangeInputSchema>;

export const AdminStudentTrackSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
});

export const AdminStudentSummarySchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(1),
  parentPhone: z.string().optional(),
  status: AuthStatusSchema,
  track: AdminStudentTrackSchema.nullable().optional(),
  deviceCount: z.number().int().nonnegative(),
  createdAt: z.string().min(1),
});
export type AdminStudentSummary = z.infer<typeof AdminStudentSummarySchema>;

export const AdminStudentOrderCountsSchema = z.object({
  total: z.number().int().nonnegative(),
  completed: z.number().int().nonnegative(),
  pending: z.number().int().nonnegative(),
  rejected: z.number().int().nonnegative(),
});

export const AdminStudentDetailSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  phone: z.string().min(1),
  parentPhone: z.string().optional(),
  status: AuthStatusSchema,
  track: AdminStudentTrackSchema.nullable().optional(),
  createdAt: z.string().min(1),
  devices: z.array(RegisteredDeviceSchema),
  orderCounts: AdminStudentOrderCountsSchema,
});
export type AdminStudentDetail = z.infer<typeof AdminStudentDetailSchema>;

export const AdminStudentListQuerySchema = z.object({
  q: z.string().trim().max(255).optional(),
  trackId: z.string().trim().max(64).optional(),
  status: AuthStatusSchema.optional(),
  page: z.number().int().positive().optional(),
  pageSize: z.number().int().positive().max(100).optional(),
});
export type AdminStudentListQuery = z.infer<typeof AdminStudentListQuerySchema>;

export const AdminStudentListResponseSchema = z.object({
  items: z.array(AdminStudentSummarySchema),
  page: z.number().int().positive(),
  pageSize: z.number().int().positive(),
  total: z.number().int().nonnegative(),
});
export type AdminStudentListResponse = z.infer<typeof AdminStudentListResponseSchema>;

export const UpdateStudentStatusInputSchema = z.object({
  status: AuthStatusSchema,
  reason: reasonSchema,
});
export type UpdateStudentStatusInput = z.infer<typeof UpdateStudentStatusInputSchema>;

export const RevokeDeviceResponseSchema = z
  .object({
    revokedDeviceId: z.string().min(1).optional(),
    success: z.boolean().optional(),
  })
  .optional();
