import { z } from "zod";
import { apiMode } from "../mocks/mode";
import { capabilities } from "../config/capabilities";
import { AppError } from "../errors/app-error";
import { request } from "../http/client";
import { createCapabilityError } from "../adapters/auth/errors";
import {
  adaptLiveRatingSubmitResponse,
  adaptRatingError,
  adaptTeacherGrant,
  adaptTeacherGrantError,
  adaptTeacherGrantList,
  adaptTeacherStudentDetail,
  adaptTeacherStudentList,
  buildStarOnlyRatingPayload,
  LegacyRatingSubmitWireSchema,
} from "../adapters/teacher-students";
import {
  CreateTeacherGrantInputSchema,
  MyTeacherRatingSchema,
  SubmitTeacherRatingResponseSchema,
  TeacherStudentListQuerySchema,
  type CreateTeacherGrantInput,
  type MyTeacherRating,
  type SubmitTeacherRatingInput,
  type SubmitTeacherRatingResponse,
  type TeacherGrant,
  type TeacherGrantList,
  type TeacherStudentDetail,
  type TeacherStudentList,
  type TeacherStudentListQuery,
} from "../contracts/teacher-students";

const unknownSchema = z.unknown();

/** Lists students enrolled with the authenticated teacher (strictly without email or phone). */
export async function listTeacherStudents(
  query?: Partial<TeacherStudentListQuery>,
  signal?: AbortSignal,
): Promise<TeacherStudentList> {
  if (!capabilities.teacherStudents) throw createCapabilityError("teacherStudents");
  const parsed = TeacherStudentListQuerySchema.parse(query ?? {});
  const params = new URLSearchParams({
    page: String(parsed.page),
    pageSize: String(parsed.pageSize),
  });
  if (parsed.courseId) params.set("courseId", parsed.courseId);
  if (parsed.q) params.set("q", parsed.q);
  if (parsed.activity) params.set("activity", parsed.activity);
  const raw = await request(`/teacher/students?${params.toString()}`, unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptTeacherStudentList(raw);
}

/** Fetches one student's progress, results, and purchases with this teacher only. */
export async function getTeacherStudent(
  studentId: string,
  signal?: AbortSignal,
): Promise<TeacherStudentDetail> {
  if (!capabilities.teacherStudents) throw createCapabilityError("teacherStudents");
  const raw = await request(`/teacher/students/${encodeURIComponent(studentId)}`, unknownSchema, {
    ...(signal ? { signal } : {}),
  });
  return adaptTeacherStudentDetail(raw);
}

/** Lists complimentary access grants issued to one student for this teacher's products. */
export async function listTeacherStudentGrants(
  studentId: string,
  signal?: AbortSignal,
): Promise<TeacherGrantList> {
  if (!capabilities.teacherGrants) throw createCapabilityError("teacherGrants");
  const raw = await request(
    `/teacher/students/${encodeURIComponent(studentId)}/grants`,
    unknownSchema,
    { ...(signal ? { signal } : {}) },
  );
  return adaptTeacherGrantList(raw);
}

/** Grants complimentary access to one of the teacher's own products with a required reason. */
export async function createTeacherStudentGrant(
  studentId: string,
  input: CreateTeacherGrantInput,
): Promise<TeacherGrant> {
  if (!capabilities.teacherGrants) throw createCapabilityError("teacherGrants");
  const payload = CreateTeacherGrantInputSchema.parse(input);
  try {
    const raw = await request(
      `/teacher/students/${encodeURIComponent(studentId)}/grants`,
      unknownSchema,
      { method: "POST", body: payload },
    );
    return adaptTeacherGrant(raw);
  } catch (error) {
    throw adaptTeacherGrantError(error);
  }
}

/** Fetches the authenticated student's own star rating for a teacher, or null when unrated/unavailable. */
export async function getMyTeacherRating(
  teacherId: string,
  signal?: AbortSignal,
): Promise<MyTeacherRating | null> {
  if (!capabilities.ratingSubmit || apiMode === "live") return null;
  try {
    const raw = await request(
      `/teachers/${encodeURIComponent(teacherId)}/rating/me`,
      MyTeacherRatingSchema.nullable(),
      { ...(signal ? { signal } : {}) },
    );
    return raw;
  } catch (error) {
    if (error instanceof AppError && error.status === 404) return null;
    throw adaptRatingError(error);
  }
}

/** Submits or updates a star-only rating (1..5); never sends or returns any comment field. */
export async function submitTeacherRating(
  teacherId: string,
  input: SubmitTeacherRatingInput,
): Promise<SubmitTeacherRatingResponse> {
  if (!capabilities.ratingSubmit) throw createCapabilityError("ratingSubmit");
  const body = buildStarOnlyRatingPayload(input);
  try {
    if (apiMode === "mock") {
      return await request(
        `/teachers/${encodeURIComponent(teacherId)}/rating`,
        SubmitTeacherRatingResponseSchema,
        { method: "PUT", body },
      );
    }
    const raw = await request(
      `/ratings/teachers/${encodeURIComponent(teacherId)}`,
      LegacyRatingSubmitWireSchema,
      { method: "PUT", body },
    );
    return adaptLiveRatingSubmitResponse(raw);
  } catch (error) {
    throw adaptRatingError(error);
  }
}
