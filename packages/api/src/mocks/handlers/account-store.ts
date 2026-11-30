import type { AuthUser } from "../../contracts/auth";
import type {
  AdminDeviceChangeRequest,
  AdminStudentDetail,
  MyDeviceChangeRequest,
  RegisteredDevice,
} from "../../contracts/account";
import {
  MOCK_ADMIN_STUDENTS,
  MOCK_DEVICE_CHANGE_REQUESTS,
  MOCK_STUDENT_DEVICES,
} from "../fixtures/account";

export interface MockProfileOverride {
  name?: string;
  phone?: string;
  parentPhone?: string;
  trackId?: string;
  bio?: string;
  avatarUrl?: string;
}

let students: AdminStudentDetail[] = structuredClone(MOCK_ADMIN_STUDENTS) as AdminStudentDetail[];
let deviceRequests: AdminDeviceChangeRequest[] = structuredClone(
  MOCK_DEVICE_CHANGE_REQUESTS,
) as AdminDeviceChangeRequest[];
let studentOwnDevices: RegisteredDevice[] = structuredClone(
  MOCK_STUDENT_DEVICES,
) as RegisteredDevice[];
let latestStudentDeviceRequest: MyDeviceChangeRequest | null = null;
let profileOverrides: Record<string, MockProfileOverride> = {};
let nextDeviceRequestId = 200;

export function getMockStudents(): AdminStudentDetail[] {
  return students;
}

export function getMockDeviceRequests(): AdminDeviceChangeRequest[] {
  return deviceRequests;
}

export function getMockStudentOwnDevices(): RegisteredDevice[] {
  return studentOwnDevices;
}

export function setMockStudentOwnDevices(next: RegisteredDevice[]): void {
  studentOwnDevices = next;
}

export function getMockLatestDeviceRequest(): MyDeviceChangeRequest | null {
  return latestStudentDeviceRequest;
}

export function createMockStudentDeviceRequest(reason?: string): MyDeviceChangeRequest {
  nextDeviceRequestId += 1;
  const id = `dcr-student-${nextDeviceRequestId}`;
  const requestedAt = new Date().toISOString();
  const created: MyDeviceChangeRequest = {
    id,
    status: "pending",
    reason: reason ?? null,
    newDeviceLabel: "Chrome on New Device",
    requestedAt,
    decidedAt: null,
  };
  latestStudentDeviceRequest = created;
  const mona = students[0];
  const adminRecord: AdminDeviceChangeRequest = {
    id,
    status: "pending",
    reason: reason ?? "Device replacement requested",
    rejectionReason: null,
    newDeviceLabel: "Chrome on New Device",
    requestedAt,
    decidedAt: null,
    replacedDeviceId: null,
    student: {
      id: mona ? mona.id : "student-id",
      name: mona ? mona.name : "Mona Ali",
      email: mona ? mona.email : "student@example.test",
      phone: mona?.phone ?? "+201011112222",
    },
    currentDevices: structuredClone(studentOwnDevices),
  };
  deviceRequests = [adminRecord, ...deviceRequests];
  return created;
}

export function syncLatestDeviceRequestDecision(
  requestId: string,
  status: "approved" | "rejected",
  decidedAt: string,
  rejectionReason?: string,
): void {
  if (latestStudentDeviceRequest?.id !== requestId) return;
  latestStudentDeviceRequest = {
    ...latestStudentDeviceRequest,
    status,
    decidedAt,
    ...(rejectionReason ? { rejectionReason } : {}),
  };
}

export function updateMockStudentStatus(
  studentId: string,
  status: "active" | "suspended",
): AdminStudentDetail | null {
  const student = students.find((item) => item.id === studentId);
  if (!student) return null;
  student.status = status;
  return student;
}

export function applyMockProfileOverride(user: AuthUser): AuthUser {
  const override = profileOverrides[user.email];
  if (!override) return user;
  return { ...user, ...override };
}

export function setMockProfileOverride(email: string, patch: MockProfileOverride): void {
  profileOverrides[email] = { ...(profileOverrides[email] ?? {}), ...patch };
}

/** Resets all mutable account, student, device, and request mock state. */
export function resetAccountMockState(): void {
  students = structuredClone(MOCK_ADMIN_STUDENTS) as AdminStudentDetail[];
  deviceRequests = structuredClone(MOCK_DEVICE_CHANGE_REQUESTS) as AdminDeviceChangeRequest[];
  studentOwnDevices = structuredClone(MOCK_STUDENT_DEVICES) as RegisteredDevice[];
  latestStudentDeviceRequest = null;
  profileOverrides = {};
  nextDeviceRequestId = 200;
}
