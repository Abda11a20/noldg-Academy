import { AppError } from "../errors/app-error";
import {
  AdminDashboardSchema,
  StudentDashboardSchema,
  TeacherDashboardSchema,
  type AdminDashboard,
  type StudentDashboard,
  type TeacherDashboard,
} from "../contracts/dashboards";

function throwInvalidResponse(details?: unknown): never {
  throw new AppError({
    code: "RESPONSE_VALIDATION_FAILED",
    status: 502,
    message_key: "errors:invalidResponse",
    ...(details === undefined ? {} : { details }),
  });
}

function unwrapData(payload: unknown): unknown {
  if (typeof payload === "object" && payload !== null && "data" in payload) {
    const wrapped = (payload as { data?: unknown }).data;
    if (typeof wrapped === "object" && wrapped !== null && !Array.isArray(wrapped)) {
      return wrapped;
    }
  }
  return payload;
}

/** Validates and normalizes the student dashboard response without computing any metrics. */
export function adaptStudentDashboard(payload: unknown): StudentDashboard {
  const parsed = StudentDashboardSchema.safeParse(unwrapData(payload));
  if (!parsed.success) throwInvalidResponse(parsed.error.issues);
  return parsed.data;
}

/** Validates and normalizes the teacher dashboard response without computing any metrics. */
export function adaptTeacherDashboard(payload: unknown): TeacherDashboard {
  const parsed = TeacherDashboardSchema.safeParse(unwrapData(payload));
  if (!parsed.success) throwInvalidResponse(parsed.error.issues);
  return parsed.data;
}

/** Validates and normalizes the admin dashboard response without exposing money or study fields. */
export function adaptAdminDashboard(payload: unknown): AdminDashboard {
  const parsed = AdminDashboardSchema.safeParse(unwrapData(payload));
  if (!parsed.success) throwInvalidResponse(parsed.error.issues);
  return parsed.data;
}
