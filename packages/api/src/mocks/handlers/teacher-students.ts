import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import {
  CreateTeacherGrantInputSchema,
  SubmitTeacherRatingInputSchema,
} from "../../contracts/teacher-students";
import { MOCK_BROWSE_TEACHERS } from "../fixtures/browse";
import { MOCK_TEACHER_OWNED_PRODUCTS } from "../fixtures/teacher-students";
import {
  addMockStudentGrant,
  canStudentRateMockTeacher,
  getMockMyTeacherRating,
  getMockStudentGrants,
  getMockTeacherStudents,
  saveMockMyTeacherRating,
} from "./teacher-students-store";

function apiError(code: string, status: number) {
  return HttpResponse.json({ error: { code, message: code } }, { status });
}

export const teacherStudentHandlers = [
  http.get(`${API_BASE_URL}/teacher/students`, ({ request }) => {
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = Math.max(1, Number(url.searchParams.get("pageSize") ?? 20));
    const courseId = url.searchParams.get("courseId");
    const q = (url.searchParams.get("q") ?? "").trim().toLowerCase();
    const activity = url.searchParams.get("activity");

    const filtered = getMockTeacherStudents().filter((student) => {
      if (courseId && !student.courses.some((course) => course.courseId === courseId)) return false;
      if (activity && student.activity !== activity) return false;
      if (q && !student.displayName.toLowerCase().includes(q)) return false;
      return true;
    });

    const summaries = filtered.map((student) => ({
      id: student.id,
      displayName: student.displayName,
      track: student.track,
      courses: student.courses.map((course) => ({
        id: course.courseId,
        title: course.courseTitle,
      })),
      activity: student.activity,
      lastActivityAt: student.lastActivityAt,
    }));

    return HttpResponse.json({
      items: summaries.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total: summaries.length,
    });
  }),
  http.get(`${API_BASE_URL}/teacher/students/:studentId`, ({ params }) => {
    const student = getMockTeacherStudents().find((item) => item.id === params.studentId);
    return student ? HttpResponse.json(student) : apiError("STUDENT_NOT_FOUND", 404);
  }),
  http.get(`${API_BASE_URL}/teacher/students/:studentId/grants`, ({ params }) => {
    const studentId = String(params.studentId);
    const student = getMockTeacherStudents().find((item) => item.id === studentId);
    if (!student) return apiError("STUDENT_NOT_FOUND", 404);
    return HttpResponse.json({ items: getMockStudentGrants(studentId) });
  }),
  http.post(`${API_BASE_URL}/teacher/students/:studentId/grants`, async ({ params, request }) => {
    const studentId = String(params.studentId);
    const student = getMockTeacherStudents().find((item) => item.id === studentId);
    if (!student) return apiError("STUDENT_NOT_FOUND", 404);

    const parsed = CreateTeacherGrantInputSchema.safeParse(await request.json());
    if (!parsed.success) return apiError("VALIDATION_ERROR", 400);

    const { productId, reason } = parsed.data;
    const ownedProduct = MOCK_TEACHER_OWNED_PRODUCTS[productId];
    if (!ownedProduct) return apiError("PRODUCT_NOT_OWNED_BY_TEACHER", 403);

    const existing = getMockStudentGrants(studentId).some((grant) => grant.productId === productId);
    if (existing) return apiError("GRANT_ALREADY_EXISTS", 409);

    const created = addMockStudentGrant(studentId, {
      productId,
      productName: ownedProduct.name,
      courseTitle: ownedProduct.courseTitle,
      source: "teacher_grant",
      reason,
      grantedAt: new Date().toISOString(),
    });
    return HttpResponse.json(created, { status: 201 });
  }),
  http.get(`${API_BASE_URL}/teachers/:teacherId/rating/me`, ({ params }) => {
    const teacherId = String(params.teacherId);
    const teacher = MOCK_BROWSE_TEACHERS.find((item) => item.id === teacherId);
    if (!teacher) return apiError("NOT_FOUND", 404);
    return HttpResponse.json(getMockMyTeacherRating(teacherId));
  }),
  http.put(`${API_BASE_URL}/teachers/:teacherId/rating`, async ({ params, request }) => {
    const teacherId = String(params.teacherId);
    const teacher = MOCK_BROWSE_TEACHERS.find((item) => item.id === teacherId);
    if (!teacher) return apiError("NOT_FOUND", 404);
    if (!canStudentRateMockTeacher(teacherId)) return apiError("RATING_NOT_ALLOWED", 403);

    const parsed = SubmitTeacherRatingInputSchema.safeParse(await request.json());
    if (!parsed.success) return apiError("VALIDATION_ERROR", 400);
    return HttpResponse.json(saveMockMyTeacherRating(teacherId, parsed.data.stars));
  }),
];
