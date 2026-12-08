import { z } from "zod";
import { apiMode } from "../mocks/mode";
import { capabilities } from "../config/capabilities";
import { request } from "../http/client";
import { clearNativeAuthTokens } from "../auth/native-session";
import { tokenStore } from "../auth/token-store";
import { AppError } from "../errors/app-error";
import { createCapabilityError } from "../adapters/auth/errors";
import { AuthUserSchema, DeviceChangeRequestSchema, type AuthUser } from "../contracts/auth";
import {
  ChangePasswordInputSchema,
  ChangePasswordResponseSchema,
  MyDeviceChangeRequestSchema,
  MyDevicesResponseSchema,
  TeacherProfileResponseSchema,
  UpdateProfileInputSchema,
  UpdateTeacherProfileInputSchema,
  type ChangePasswordInput,
  type MyDeviceChangeRequest,
  type MyDevicesResponse,
  type TeacherProfileResponse,
  type UpdateProfileInput,
  type UpdateTeacherProfileInput,
} from "../contracts/account";
import {
  adaptAccountError,
  adaptLiveDevicesResponse,
  adaptLiveProfilePayload,
  adaptLiveProfileResponse,
  adaptLiveTeacherProfileResponse,
  LegacyDevicesWireSchema,
  LegacyProfileUpdateWireSchema,
  LegacyTeacherProfileWireSchema,
} from "../adapters/account";

/** Updates the authenticated user's profile fields (`name`, `phone`, and student-only `parentPhone`/`trackId`). */
export async function updateMyProfile(input: UpdateProfileInput): Promise<AuthUser> {
  if (!capabilities.profileUpdate) throw createCapabilityError("profileUpdate");
  const values = UpdateProfileInputSchema.parse(input);
  try {
    if (apiMode === "mock") {
      return await request("/auth/me", AuthUserSchema, { method: "PATCH", body: values });
    }
    const payload = adaptLiveProfilePayload(values);
    const raw = await request("/auth/me", LegacyProfileUpdateWireSchema, {
      method: "PATCH",
      body: payload,
    });
    return adaptLiveProfileResponse(raw);
  } catch (error) {
    throw adaptAccountError(error);
  }
}

/** Changes the authenticated user's password and stores any rotated access token cleanly. */
export async function changePassword(input: ChangePasswordInput): Promise<void> {
  if (!capabilities.changePassword) throw createCapabilityError("changePassword");
  const values = ChangePasswordInputSchema.parse(input);
  try {
    const result = await request("/auth/change-password", ChangePasswordResponseSchema, {
      method: "POST",
      body: values,
      preserveSessionOnUnauthorized: true,
    });
    if (result?.accessToken) {
      tokenStore.setSession({ accessToken: result.accessToken });
    }
  } catch (error) {
    throw adaptAccountError(error);
  }
}

function buildTeacherProfileForm(input: UpdateTeacherProfileInput): FormData {
  const form = new FormData();
  if (input.name !== undefined) form.set("name", input.name);
  if (input.phone !== undefined) form.set("phone", input.phone);
  if (input.bio !== undefined) form.set("bio", input.bio);
  if (input.image !== undefined) form.set("image", input.image);
  return form;
}

/** Updates a teacher's profile details and optional profile image via multipart upload. */
export async function updateMyTeacherProfile(
  input: UpdateTeacherProfileInput,
): Promise<TeacherProfileResponse> {
  if (!capabilities.teacherProfileUpdate) throw createCapabilityError("teacherProfileUpdate");
  const values = UpdateTeacherProfileInputSchema.parse(input);
  const body = buildTeacherProfileForm(values);
  try {
    if (apiMode === "mock") {
      return await request("/teachers/me/profile", TeacherProfileResponseSchema, {
        method: "PATCH",
        body,
      });
    }
    const raw = await request("/teachers/me/profile", LegacyTeacherProfileWireSchema, {
      method: "PATCH",
      body,
    });
    return adaptLiveTeacherProfileResponse(raw);
  } catch (error) {
    throw adaptAccountError(error);
  }
}

/** Returns the authenticated student's registered devices. */
export async function getMyDevices(): Promise<MyDevicesResponse> {
  if (!capabilities.devicesMe) throw createCapabilityError("devicesMe");
  if (apiMode === "mock") {
    return request("/devices/me", MyDevicesResponseSchema);
  }
  const raw = await request("/devices/me", LegacyDevicesWireSchema);
  return adaptLiveDevicesResponse(raw);
}

/** Fetches the authenticated student's latest device-change request, or null when none exists. */
export async function getMyDeviceChangeStatus(): Promise<MyDeviceChangeRequest | null> {
  if (!capabilities.deviceChangeRequest) throw createCapabilityError("deviceChangeRequest");
  try {
    return await request("/devices/change-requests/me", MyDeviceChangeRequestSchema);
  } catch (error) {
    if (error instanceof AppError && error.status === 404) return null;
    throw adaptAccountError(error);
  }
}

/** Submits a new device-change request from the student account devices section. */
export async function submitDeviceChangeRequest(reason?: string): Promise<MyDeviceChangeRequest> {
  if (!capabilities.deviceChangeRequest) throw createCapabilityError("deviceChangeRequest");
  const values = DeviceChangeRequestSchema.parse(reason ? { reason } : {});
  try {
    return await request("/devices/change-requests", MyDeviceChangeRequestSchema, {
      method: "POST",
      body: values,
    });
  } catch (error) {
    throw adaptAccountError(error);
  }
}

const DeleteAccountResponseSchema = z.object({
  success: z.boolean().optional(),
  deleted: z.boolean().optional(),
  message: z.string().optional(),
});

/** Permanently deletes and anonymizes the signed-in account after confirming the current password. */
export async function deleteMyAccount(password: string): Promise<void> {
  try {
    await request("/auth/me", DeleteAccountResponseSchema, {
      method: "DELETE",
      body: { password },
      preserveSessionOnUnauthorized: true,
    });
    tokenStore.clear();
    clearNativeAuthTokens();
  } catch (error) {
    throw adaptAccountError(error);
  }
}
