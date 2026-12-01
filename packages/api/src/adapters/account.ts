import { z } from "zod";
import { AppError } from "../errors/app-error";
import { adaptLegacyUser } from "./auth/legacy";
import type { AuthUser } from "../contracts/auth";
import {
  MyDevicesResponseSchema,
  TeacherProfileResponseSchema,
  type MyDevicesResponse,
  type TeacherProfileResponse,
  type UpdateProfileInput,
} from "../contracts/account";

const LegacyDeviceSchema = z
  .object({
    id: z.string().min(1),
    label: z.string().optional(),
    userAgent: z.string().nullable().optional(),
    status: z.string().optional(),
    current: z.boolean().optional(),
    firstSeenAt: z.string().optional(),
    lastSeenAt: z.string().optional(),
    createdAt: z.string().optional(),
  })
  .passthrough();

export const LegacyDevicesWireSchema = z
  .object({
    items: z.array(LegacyDeviceSchema).optional(),
    data: z.array(LegacyDeviceSchema).optional(),
    limit: z.number().int().positive().optional(),
  })
  .passthrough();

export const LegacyProfileUpdateWireSchema = z
  .object({
    data: z.unknown().optional(),
    user: z.unknown().optional(),
  })
  .passthrough();

export const LegacyTeacherProfileWireSchema = z
  .object({
    name: z.string().optional(),
    phone: z.string().optional(),
    bio: z.string().optional(),
    avatarUrl: z.string().optional(),
    imageUrl: z.string().optional(),
    profileImage: z.object({ url: z.string().optional() }).passthrough().nullable().optional(),
    image: z.object({ secure_url: z.string().optional() }).passthrough().nullable().optional(),
    data: z
      .object({
        name: z.string().optional(),
        phone: z.string().optional(),
        bio: z.string().optional(),
        avatarUrl: z.string().optional(),
        imageUrl: z.string().optional(),
        profileImage: z.object({ url: z.string().optional() }).passthrough().nullable().optional(),
        image: z.object({ secure_url: z.string().optional() }).passthrough().nullable().optional(),
        user: z
          .object({ name: z.string().optional(), phone: z.string().optional() })
          .passthrough()
          .optional(),
        profile: z
          .object({
            bio: z.string().optional(),
            image: z
              .object({ secure_url: z.string().optional() })
              .passthrough()
              .nullable()
              .optional(),
          })
          .passthrough()
          .optional(),
      })
      .passthrough()
      .optional(),
  })
  .passthrough();

const BROWSER_HINTS: ReadonlyArray<readonly [string, string]> = [
  ["edg", "Edge"],
  ["chrome", "Chrome"],
  ["firefox", "Firefox"],
  ["safari", "Safari"],
];

const OS_HINTS: ReadonlyArray<readonly [string, string]> = [
  ["windows", "Windows"],
  ["android", "Android"],
  ["iphone", "iPhone"],
  ["ipad", "iPad"],
  ["mac os", "macOS"],
  ["linux", "Linux"],
];

/** Derives a safe human-readable device label from a raw User-Agent string. */
export function deriveDeviceLabel(userAgent?: string | null): string {
  const normalized = userAgent?.trim().toLowerCase() ?? "";
  if (!normalized) return "Registered device";
  const browser = BROWSER_HINTS.find(([needle]) => normalized.includes(needle))?.[1];
  const os = OS_HINTS.find(([needle]) => normalized.includes(needle))?.[1];
  if (browser && os) return `${browser} on ${os}`;
  return browser ?? os ?? "Registered device";
}

/** Builds the live profile update payload (`name`, `phone`, `parentPhone`, `trackId`). */
export function adaptLiveProfilePayload(input: UpdateProfileInput): Record<string, string> {
  return {
    ...(input.name ? { name: input.name } : {}),
    ...(input.phone ? { phone: input.phone } : {}),
    ...(input.parentPhone ? { parentPhone: input.parentPhone } : {}),
    ...(input.trackId ? { trackId: input.trackId } : {}),
  };
}

/** Normalizes a live profile update envelope into the shared AuthUser shape. */
export function adaptLiveProfileResponse(value: unknown): AuthUser {
  const parsed = LegacyProfileUpdateWireSchema.parse(value);
  return adaptLegacyUser(parsed.data ?? parsed.user ?? value);
}

function pickFirstString(...values: Array<string | undefined>): string | undefined {
  return values.find((value) => typeof value === "string" && value.length > 0);
}

function adaptLegacyDeviceRow(row: z.infer<typeof LegacyDeviceSchema>) {
  const firstSeenAt =
    pickFirstString(row.firstSeenAt, row.createdAt, row.lastSeenAt) ?? "2026-01-01T00:00:00.000Z";
  const lastSeenAt = pickFirstString(row.lastSeenAt, row.createdAt, firstSeenAt) ?? firstSeenAt;
  return {
    id: row.id,
    label: row.label?.trim() || deriveDeviceLabel(row.userAgent),
    firstSeenAt,
    lastSeenAt,
    current: row.current ?? row.status === "active",
  };
}

/** Normalizes the legacy `GET /users/devices` response into the target `MyDevicesResponse`. */
export function adaptLiveDevicesResponse(value: unknown): MyDevicesResponse {
  const raw = LegacyDevicesWireSchema.parse(value);
  const rows = raw.items ?? raw.data ?? [];
  return MyDevicesResponseSchema.parse({
    items: rows.map(adaptLegacyDeviceRow),
    ...(raw.limit === undefined ? {} : { limit: raw.limit }),
  });
}

function extractTeacherAvatar(
  raw: z.infer<typeof LegacyTeacherProfileWireSchema>,
): string | undefined {
  const inner = raw.data;
  const profileImage = inner?.profile?.image?.secure_url;
  return pickFirstString(
    profileImage,
    inner?.profileImage?.url,
    inner?.avatarUrl,
    inner?.imageUrl,
    raw.profileImage?.url,
    raw.avatarUrl,
    raw.imageUrl,
  );
}

/** Normalizes a live `PATCH /teachers/me/profile` response into `TeacherProfileResponse`. */
export function adaptLiveTeacherProfileResponse(value: unknown): TeacherProfileResponse {
  const raw = LegacyTeacherProfileWireSchema.parse(value);
  const inner = raw.data ?? {};
  const user = inner.user ?? {};
  const profile = inner.profile ?? {};
  const fields: ReadonlyArray<readonly [keyof TeacherProfileResponse, string | undefined]> = [
    ["name", pickFirstString(user.name, inner.name, raw.name)],
    ["phone", pickFirstString(user.phone, inner.phone, raw.phone)],
    ["bio", pickFirstString(profile.bio, inner.bio, raw.bio)],
    ["avatarUrl", extractTeacherAvatar(raw)],
  ];
  const result: TeacherProfileResponse = {};
  for (const [key, entry] of fields) {
    if (entry) result[key] = entry;
  }
  return TeacherProfileResponseSchema.parse(result);
}

/** Preserves target F9 error codes and maps known legacy status codes cleanly. */
export function adaptAccountError(error: unknown): AppError {
  if (!(error instanceof AppError)) {
    return new AppError({
      code: "HTTP_ERROR",
      status: 500,
      message_key: "errors:requestFailed",
    });
  }
  if (error.code === "INVALID_CREDENTIALS") {
    return new AppError({
      code: "PASSWORD_INCORRECT",
      status: error.status,
      message_key: "errors:passwordIncorrect",
      details: error.details,
    });
  }
  const knownCodes = new Set([
    "REQUEST_ALREADY_DECIDED",
    "DEVICE_NOT_FOUND",
    "PASSWORD_INCORRECT",
    "PASSWORD_TOO_LONG",
    "VALIDATION_ERROR",
    "PHONE_TAKEN",
    "CAPABILITY_UNAVAILABLE",
    "FORBIDDEN",
    "NOT_FOUND",
  ]);
  if (knownCodes.has(error.code)) return error;
  if (error.status === 409) {
    return new AppError({
      code: "REQUEST_ALREADY_DECIDED",
      status: 409,
      message_key: "errors:requestAlreadyDecided",
      details: error.details,
    });
  }
  return error;
}
