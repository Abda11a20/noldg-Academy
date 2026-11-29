import type { TeacherApplication } from "../contracts/admin";

export const mockPendingTeacherState: {
  status: TeacherApplication["status"];
  rejectionReason?: string | undefined;
} = {
  status: "pending",
};

export interface MockActiveStudentSession {
  email?: string | undefined;
  name?: string | undefined;
  phone?: string | undefined;
  trackId?: string | undefined;
  isNewlyRegistered: boolean;
}

export const mockActiveStudentSession: MockActiveStudentSession = {
  isNewlyRegistered: false,
};

/** Restores the shared teacher application state between isolated mock tests.
 */
export function resetMockPendingTeacherState(): void {
  mockPendingTeacherState.status = "pending";
  delete mockPendingTeacherState.rejectionReason;
}

/** Resets active mock student metadata used to isolate newly registered accounts. */
export function resetMockActiveStudentSession(): void {
  mockActiveStudentSession.email = undefined;
  mockActiveStudentSession.name = undefined;
  mockActiveStudentSession.phone = undefined;
  mockActiveStudentSession.trackId = undefined;
  mockActiveStudentSession.isNewlyRegistered = false;
}
