import { z } from "zod";
import { capabilities } from "../config/capabilities";
import { createCapabilityError } from "../adapters/auth/errors";
import {
  adaptAdminDashboard,
  adaptStudentDashboard,
  adaptTeacherDashboard,
} from "../adapters/dashboards";
import {
  TeacherDashboardQuerySchema,
  type AdminDashboard,
  type StudentDashboard,
  type TeacherDashboard,
  type TeacherDashboardQuery,
} from "../contracts/dashboards";
import { request } from "../http/client";

const unknownSchema = z.unknown();

/** Loads the server-assembled student dashboard snapshot. */
export async function getStudentDashboard(signal?: AbortSignal): Promise<StudentDashboard> {
  if (!capabilities.dashboardStudent) throw createCapabilityError("dashboardStudent");
  const raw = await request("/dashboard/student", unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptStudentDashboard(raw);
}

/** Loads the server-assembled teacher dashboard filtered by optional courseId and period. */
export async function getTeacherDashboard(
  query?: Partial<TeacherDashboardQuery>,
  signal?: AbortSignal,
): Promise<TeacherDashboard> {
  if (!capabilities.dashboardTeacher) throw createCapabilityError("dashboardTeacher");
  const parsed = TeacherDashboardQuerySchema.parse(query ?? {});
  const params = new URLSearchParams({ period: parsed.period });
  if (parsed.courseId) params.set("courseId", parsed.courseId);
  const raw = await request(`/dashboard/teacher?${params.toString()}`, unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptTeacherDashboard(raw);
}

/** Loads the server-assembled admin operational dashboard snapshot. */
export async function getAdminDashboard(signal?: AbortSignal): Promise<AdminDashboard> {
  if (!capabilities.dashboardAdmin) throw createCapabilityError("dashboardAdmin");
  const raw = await request("/dashboard/admin", unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptAdminDashboard(raw);
}
