import { afterEach, describe, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../constants/http";
import { nodeServer } from "../mocks/node";
import { getBrowseTeacher } from "./catalog/browse";
import {
  createTeacherStudentGrant,
  getMyTeacherRating,
  getTeacherStudent,
  listTeacherStudentGrants,
  listTeacherStudents,
  submitTeacherRating,
} from "./teacher-students";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("teacher students, grants, and ratings endpoints (mock mode)", () => {
  it("lists and filters teacher students, loads detail, and creates/validates grants", async () => {
    const all = await listTeacherStudents();
    expect(all.total).toBe(3);

    const controller = new AbortController();
    const filtered = await listTeacherStudents(
      {
        courseId: "course-physics-sec1",
        activity: "inactive",
        q: "Tarek",
      },
      controller.signal,
    );
    expect(filtered.items).toHaveLength(1);
    expect(filtered.items[0]?.id).toBe("student-tarek");

    const detail = await getTeacherStudent("student-id", controller.signal);
    expect(detail.courses).toHaveLength(1);
    expect("email" in detail).toBe(false);
    expect("phone" in detail).toBe(false);

    await expect(getTeacherStudent("missing-student")).rejects.toMatchObject({
      code: "STUDENT_NOT_FOUND",
      status: 404,
    });

    const grantsBefore = await listTeacherStudentGrants("student-id", controller.signal);
    expect(grantsBefore.items).toHaveLength(1);

    await expect(
      createTeacherStudentGrant("student-id", {
        productId: "product-introduction",
        reason: "Duplicate grant attempt",
      }),
    ).rejects.toMatchObject({ code: "GRANT_ALREADY_EXISTS", status: 409 });

    await expect(
      createTeacherStudentGrant("student-id", {
        productId: "product-not-owned",
        reason: "Other teacher product",
      }),
    ).rejects.toMatchObject({ code: "PRODUCT_NOT_OWNED_BY_TEACHER", status: 403 });

    const created = await createTeacherStudentGrant("student-id", {
      productId: "package-foundations",
      reason: "Scholarship grant",
    });
    expect(created.source).toBe("teacher_grant");
    expect((await listTeacherStudentGrants("student-id")).items).toHaveLength(2);
  });

  it("reads and submits star-only ratings and updates browse detail summary", async () => {
    const detailEligible = await getBrowseTeacher("browse-teacher-1");
    expect(detailEligible.canRate).toBe(true);
    expect((await getMyTeacherRating("browse-teacher-1"))?.stars).toBe(4);

    const updated = await submitTeacherRating("browse-teacher-1", { stars: 5 });
    expect(updated.rating.stars).toBe(5);
    expect(updated.summary.ratingCount).toBe(3);

    expect(await getMyTeacherRating("browse-teacher-2")).toBeNull();
    const firstVote = await submitTeacherRating("browse-teacher-2", { stars: 5 });
    expect(firstVote.summary.ratingCount).toBe(2);
    expect(firstVote.summary.ratingAverage).toBeNull();

    await expect(submitTeacherRating("browse-teacher-3", { stars: 4 })).rejects.toMatchObject({
      code: "RATING_NOT_ALLOWED",
      status: 403,
    });
    expect(await getMyTeacherRating("missing-teacher")).toBeNull();
    await expect(listTeacherStudentGrants("missing-student")).rejects.toMatchObject({
      code: "STUDENT_NOT_FOUND",
      status: 404,
    });
    await expect(
      createTeacherStudentGrant("missing-student", {
        productId: "package-foundations",
        reason: "Missing student test",
      }),
    ).rejects.toMatchObject({ code: "STUDENT_NOT_FOUND", status: 404 });
  });
});

describe("teacher students, grants, and ratings endpoints (live mode)", () => {
  it("adapts live ratings, teacher students, and grants, and guards explicitly disabled capabilities", async () => {
    vi.stubEnv("VITE_API_MODE", "live");
    vi.resetModules();
    let capturedBody: unknown;
    nodeServer.use(
      http.get(`${API_BASE_URL}/teachers/teacher-live-1/rating/me`, () =>
        HttpResponse.json({
          success: true,
          data: {
            canRate: true,
            myRating: { stars: 4, updatedAt: "2026-11-30T10:00:00.000Z" },
          },
        }),
      ),
      http.put(`${API_BASE_URL}/ratings/teachers/teacher-live-1`, async ({ request }) => {
        capturedBody = await request.json();
        return HttpResponse.json({
          success: true,
          data: {
            stars: 5,
            comment: "Server legacy comment should be ignored",
            updatedAt: "2026-11-30T11:00:00.000Z",
          },
          summary: { averageStars: 4.9, totalRatings: 5 },
        });
      }),
      http.get(`${API_BASE_URL}/teacher/students`, () =>
        HttpResponse.json({
          items: [
            {
              id: "stu-live-1",
              displayName: "Mona",
              track: { id: "trk-1", name: "Sec 1" },
              courses: [{ id: "crs-1", title: "Math" }],
              activity: "active",
              lastActivityAt: "2026-11-30T11:00:00.000Z",
            },
          ],
          page: 1,
          pageSize: 20,
          total: 1,
        }),
      ),
      http.get(`${API_BASE_URL}/teacher/students/stu-live-1`, () =>
        HttpResponse.json({
          id: "stu-live-1",
          displayName: "Mona",
          track: { id: "trk-1", name: "Sec 1" },
          activity: "active",
          lastActivityAt: "2026-11-30T11:00:00.000Z",
          courses: [],
          purchases: [],
        }),
      ),
      http.get(`${API_BASE_URL}/teacher/students/stu-live-1/grants`, () =>
        HttpResponse.json({ items: [] }),
      ),
      http.post(`${API_BASE_URL}/teacher/students/stu-live-1/grants`, () =>
        HttpResponse.json(
          {
            id: "grant-live-1",
            productId: "p1",
            productName: "Unit 1",
            courseTitle: "Math",
            source: "teacher_grant",
            reason: "Scholarship",
            grantedAt: "2026-11-30T11:00:00.000Z",
          },
          { status: 201 },
        ),
      ),
    );

    const live = await import("./teacher-students");
    expect(await live.getMyTeacherRating("teacher-live-1")).toEqual({
      stars: 4,
      updatedAt: "2026-11-30T10:00:00.000Z",
    });

    const response = await live.submitTeacherRating("teacher-live-1", { stars: 5 });
    expect(capturedBody).toEqual({ stars: 5 });
    expect(response.rating).toEqual({ stars: 5, updatedAt: "2026-11-30T11:00:00.000Z" });
    expect(response.summary).toEqual({ ratingAverage: 4.9, ratingCount: 5 });

    expect((await live.listTeacherStudents()).items[0]?.id).toBe("stu-live-1");
    expect((await live.getTeacherStudent("stu-live-1")).displayName).toBe("Mona");
    expect((await live.listTeacherStudentGrants("stu-live-1")).items).toEqual([]);
    expect(
      (
        await live.createTeacherStudentGrant("stu-live-1", {
          productId: "p1",
          reason: "Scholarship",
        })
      ).source,
    ).toBe("teacher_grant");

    vi.stubEnv("VITE_RATING_CAP_SUBMIT", "false");
    vi.stubEnv("VITE_TEACHER_CAP_STUDENTS", "false");
    vi.stubEnv("VITE_TEACHER_CAP_GRANTS", "false");
    vi.resetModules();
    const disabled = await import("./teacher-students");
    expect(await disabled.getMyTeacherRating("teacher-live-1")).toBeNull();
    await expect(
      disabled.submitTeacherRating("teacher-live-1", { stars: 5 }),
    ).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });

    await expect(disabled.listTeacherStudents()).rejects.toMatchObject({
      code: "CAPABILITY_UNAVAILABLE",
    });
    await expect(disabled.getTeacherStudent("student-id")).rejects.toMatchObject({
      code: "CAPABILITY_UNAVAILABLE",
    });
    await expect(disabled.listTeacherStudentGrants("student-id")).rejects.toMatchObject({
      code: "CAPABILITY_UNAVAILABLE",
    });
    await expect(
      disabled.createTeacherStudentGrant("student-id", { productId: "p1", reason: "Test reason" }),
    ).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
  });
});
