import { z } from "zod";
import { AUTH_DEFAULT_ACCESS_TOKEN_SECONDS } from "../../constants/auth";
import {
  AuthUserSchema,
  StudentRegistrationResponseSchema,
  type AuthUser,
} from "../../contracts/auth";

const LegacyUserSchema = z
  .object({
    id: z.string().optional(),
    _id: z.string().optional(),
    name: z.string(),
    email: z.string().email(),
    phone: z.string().nullable().optional(),
    parentPhone: z.string().nullable().optional(),
    bio: z.string().nullable().optional(),
    avatarUrl: z.string().nullable().optional(),
    roles: z.string().optional(),
    role: z.string().optional(),
    status: z.enum(["active", "suspended"]).optional(),
    isVerified: z.boolean().optional(),
    emailVerified: z.boolean().optional(),
    trackId: z.string().nullable().optional(),
    applicationStatus: z.enum(["pending", "approved", "rejected"]).optional(),
    rejectionReason: z.string().nullable().optional(),
  })
  .passthrough();

export const LegacyLoginResponseSchema = z
  .object({
    success: z.literal(true),
    token: z.string().min(1).optional(),
    accessToken: z.string().min(1).optional(),
    expiresInSeconds: z.number().int().positive().nullable().optional(),
  })
  .passthrough()
  .refine((value) => Boolean(value.accessToken || value.token), "access_token_required");
export const LegacyProfileResponseSchema = z.object({
  success: z.literal(true),
  data: LegacyUserSchema,
});
export const LegacyActionResponseSchema = z.object({
  success: z.literal(true),
  message: z.string().optional(),
});
export const LegacyRegistrationWireSchema = z
  .object({
    emailVerificationRequired: z.boolean().optional(),
    userId: z.string().optional(),
    success: z.literal(true).optional(),
    data: z
      .object({
        id: z.string().optional(),
        _id: z.string().optional(),
        isVerified: z.boolean().optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();
export const LegacyTeacherSignupResponseSchema = z.object({
  success: z.literal(true),
  emailVerificationRequired: z.boolean().optional(),
  data: z.object({
    emailVerificationRequired: z.boolean().optional(),
    user: z
      .object({
        id: z.string().optional(),
        _id: z.string().optional(),
        isVerified: z.boolean().optional(),
      })
      .passthrough(),
    application: z
      .object({ approvalStatus: z.enum(["pending", "approved", "rejected"]) })
      .passthrough(),
  }),
});
export const LegacyTeacherApplicationResponseSchema = z.object({
  success: z.literal(true),
  data: z
    .object({
      approvalStatus: z.enum(["pending", "approved", "rejected"]),
      rejectionReason: z.string().nullable().optional(),
    })
    .passthrough(),
});

function optionalUserFields(user: z.infer<typeof LegacyUserSchema>) {
  return {
    ...(user.phone ? { phone: user.phone } : {}),
    ...(user.parentPhone ? { parentPhone: user.parentPhone } : {}),
    ...(user.bio ? { bio: user.bio } : {}),
    ...(user.avatarUrl ? { avatarUrl: user.avatarUrl } : {}),
    ...(user.trackId ? { trackId: user.trackId } : {}),
    ...(user.applicationStatus ? { applicationStatus: user.applicationStatus } : {}),
    ...(user.rejectionReason ? { rejectionReason: user.rejectionReason } : {}),
  };
}

function createLegacyUserResult(user: z.infer<typeof LegacyUserSchema>) {
  return {
    id: user.id ?? user._id ?? "",
    name: user.name,
    email: user.email,
    role: user.role ?? user.roles ?? "student",
    status: user.status ?? "active",
    emailVerified: user.emailVerified ?? user.isVerified ?? true,
    ...optionalUserFields(user),
  };
}

function addTeacherApplication(
  result: ReturnType<typeof createLegacyUserResult>,
  application: unknown,
) {
  const parsed = LegacyTeacherApplicationResponseSchema.safeParse(application);
  if (!parsed.success) return result;
  const applicationData = parsed.data.data;
  return {
    ...result,
    applicationStatus: applicationData.approvalStatus,
    ...(applicationData.rejectionReason
      ? { rejectionReason: applicationData.rejectionReason }
      : {}),
  };
}

/** Maps the legacy profile fields and teacher review status into the target user contract. */
export function adaptLegacyUser(value: unknown, application?: unknown): AuthUser {
  const user = LegacyUserSchema.parse(value);
  const result =
    application === undefined
      ? createLegacyUserResult(user)
      : addTeacherApplication(createLegacyUserResult(user), application);
  return AuthUserSchema.parse(result);
}

/** Normalizes both legacy `{ success, data }` and target student registration payloads. */
export function adaptStudentRegistrationResponse(
  result: z.infer<typeof LegacyRegistrationWireSchema>,
) {
  const userId = result.userId ?? result.data?.id ?? result.data?._id;
  const emailVerificationRequired =
    result.emailVerificationRequired ??
    (result.data?.isVerified === undefined ? false : !result.data.isVerified);
  return StudentRegistrationResponseSchema.parse({
    emailVerificationRequired,
    ...(userId ? { userId } : {}),
  });
}

/** Reads the teacher signup email-verification state the backend reports; defaults to not required. */
export function adaptTeacherEmailVerificationRequired(
  result: z.infer<typeof LegacyTeacherSignupResponseSchema>,
): boolean {
  return (
    result.data.emailVerificationRequired ??
    result.emailVerificationRequired ??
    (result.data.user.isVerified === undefined ? false : !result.data.user.isVerified)
  );
}

/** Supplies the current backend's configured default lifetime when the response omits it. */
export function legacyLoginExpirySeconds(): number {
  return AUTH_DEFAULT_ACCESS_TOKEN_SECONDS;
}
