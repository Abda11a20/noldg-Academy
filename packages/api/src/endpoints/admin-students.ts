import { apiMode } from "../mocks/mode";
import { capabilities } from "../config/capabilities";
import { request } from "../http/client";
import { createCapabilityError } from "../adapters/auth/errors";
import {
  AdminDeviceChangeListQuerySchema,
  AdminDeviceChangeListResponseSchema,
  AdminDeviceChangeRequestSchema,
  AdminStudentDetailSchema,
  AdminStudentListQuerySchema,
  AdminStudentListResponseSchema,
  ApproveDeviceChangeInputSchema,
  RejectDeviceChangeInputSchema,
  RevokeDeviceResponseSchema,
  UpdateStudentStatusInputSchema,
  type AdminDeviceChangeListQuery,
  type AdminDeviceChangeListResponse,
  type AdminDeviceChangeRequest,
  type AdminStudentDetail,
  type AdminStudentListQuery,
  type AdminStudentListResponse,
  type ApproveDeviceChangeInput,
  type RejectDeviceChangeInput,
  type UpdateStudentStatusInput,
} from "../contracts/account";
import {
  adaptAccountError,
  adaptLiveAdminUsersToStudents,
  adaptLiveUserToStudentDetail,
  LegacyAdminUsersWireSchema,
  LegacyProfileUpdateWireSchema,
} from "../adapters/account";
import { z } from "zod";

const UpdateStatusResponseSchema = z
  .object({ status: z.enum(["active", "suspended"]) })
  .passthrough();

function buildStudentQuery(query?: AdminStudentListQuery): string {
  const parsed = AdminStudentListQuerySchema.parse(query ?? {});
  const params = new URLSearchParams();
  if (parsed.q) params.set("q", parsed.q);
  if (parsed.trackId) params.set("trackId", parsed.trackId);
  if (parsed.status) params.set("status", parsed.status);
  if (parsed.page !== undefined) params.set("page", String(parsed.page));
  if (parsed.pageSize !== undefined) params.set("pageSize", String(parsed.pageSize));
  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
}

function buildDeviceRequestQuery(query?: AdminDeviceChangeListQuery): string {
  const parsed = AdminDeviceChangeListQuerySchema.parse(query ?? {});
  const params = new URLSearchParams();
  if (parsed.status) params.set("status", parsed.status);
  if (parsed.q) params.set("q", parsed.q);
  if (parsed.page !== undefined) params.set("page", String(parsed.page));
  if (parsed.pageSize !== undefined) params.set("pageSize", String(parsed.pageSize));
  const encoded = params.toString();
  return encoded ? `?${encoded}` : "";
}

/** Lists students for admin management with search, track, status, and pagination. */
export async function listAdminStudents(
  query?: AdminStudentListQuery,
): Promise<AdminStudentListResponse> {
  if (!capabilities.adminStudents) throw createCapabilityError("adminStudents");
  const qs = buildStudentQuery(query);
  if (apiMode === "mock") {
    return request(`/admin/students${qs}`, AdminStudentListResponseSchema);
  }
  const params = new URLSearchParams(qs.replace(/^\?/, ""));
  params.set("role", "student");
  const raw = await request(`/users?${params.toString()}`, LegacyAdminUsersWireSchema);
  return adaptLiveAdminUsersToStudents(raw);
}

/** Loads a single student's admin detail (profile, track, devices, order counts). */
export async function getAdminStudent(studentId: string): Promise<AdminStudentDetail> {
  if (!capabilities.adminStudents) throw createCapabilityError("adminStudents");
  const id = encodeURIComponent(studentId);
  if (apiMode === "mock") {
    return request(`/admin/students/${id}`, AdminStudentDetailSchema);
  }
  const raw = await request(`/users/${id}`, LegacyProfileUpdateWireSchema);
  return adaptLiveUserToStudentDetail(raw);
}

/** Suspends or reactivates a student account with an audit reason via `PATCH /users/:id/status`. */
export async function updateAdminStudentStatus(
  studentId: string,
  input: UpdateStudentStatusInput,
): Promise<{ status: "active" | "suspended" }> {
  const values = UpdateStudentStatusInputSchema.parse(input);
  try {
    const result = await request(
      `/users/${encodeURIComponent(studentId)}/status`,
      UpdateStatusResponseSchema,
      { method: "PATCH", body: values },
    );
    return { status: result.status };
  } catch (error) {
    throw adaptAccountError(error);
  }
}

/** Revokes a registered student device. */
export async function revokeAdminStudentDevice(studentId: string, deviceId: string): Promise<void> {
  if (!capabilities.deviceRevoke) throw createCapabilityError("deviceRevoke");
  try {
    await request(
      `/admin/students/${encodeURIComponent(studentId)}/devices/${encodeURIComponent(deviceId)}/revoke`,
      RevokeDeviceResponseSchema,
      { method: "POST" },
    );
  } catch (error) {
    throw adaptAccountError(error);
  }
}

/** Lists student device-change requests for admin review. */
export async function listAdminDeviceChangeRequests(
  query?: AdminDeviceChangeListQuery,
): Promise<AdminDeviceChangeListResponse> {
  if (!capabilities.adminDeviceRequests) throw createCapabilityError("adminDeviceRequests");
  return request(
    `/admin/device-change-requests${buildDeviceRequestQuery(query)}`,
    AdminDeviceChangeListResponseSchema,
  );
}

/** Approves a pending device-change request and replaces the selected registered device. */
export async function approveAdminDeviceChangeRequest(
  requestId: string,
  input: ApproveDeviceChangeInput,
): Promise<AdminDeviceChangeRequest> {
  if (!capabilities.adminDeviceRequests) throw createCapabilityError("adminDeviceRequests");
  const values = ApproveDeviceChangeInputSchema.parse(input);
  try {
    return await request(
      `/admin/device-change-requests/${encodeURIComponent(requestId)}/approve`,
      AdminDeviceChangeRequestSchema,
      { method: "POST", body: values },
    );
  } catch (error) {
    throw adaptAccountError(error);
  }
}

/** Rejects a pending device-change request with a required reason. */
export async function rejectAdminDeviceChangeRequest(
  requestId: string,
  input: RejectDeviceChangeInput,
): Promise<AdminDeviceChangeRequest> {
  if (!capabilities.adminDeviceRequests) throw createCapabilityError("adminDeviceRequests");
  const values = RejectDeviceChangeInputSchema.parse(input);
  try {
    return await request(
      `/admin/device-change-requests/${encodeURIComponent(requestId)}/reject`,
      AdminDeviceChangeRequestSchema,
      { method: "POST", body: values },
    );
  } catch (error) {
    throw adaptAccountError(error);
  }
}
