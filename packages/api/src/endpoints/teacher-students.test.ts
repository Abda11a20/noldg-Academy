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

  it("adapts live PUT /ratings/teachers/:id without comment and guards disabled live capabilities", async () => {
    vi.stubEnv("VITE_API_MODE", "live");
    vi.resetModules();
    let capturedBody: unknown;
    nodeServer.use(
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
    );

    const live = await import("./teacher-students");
    expect(await live.getMyTeacherRating("teacher-live-1")).toBeNull();

    const response = await live.submitTeacherRating("teacher-live-1", { stars: 5 });
    expect(capturedBody).toEqual({ stars: 5 });
    expect(response.rating).toEqual({ stars: 5, updatedAt: "2026-11-30T11:00:00.000Z" });
    expect(response.summary).toEqual({ ratingAverage: 4.9, ratingCount: 5 });

    vi.stubEnv("VITE_RATING_CAP_SUBMIT", "false");
    vi.resetModules();
    const disabledRating = await import("./teacher-students");
    expect(await disabledRating.getMyTeacherRating("teacher-live-1")).toBeNull();
    await expect(
      disabledRating.submitTeacherRating("teacher-live-1", { stars: 5 }),
    ).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });

    await expect(live.listTeacherStudents()).rejects.toMatchObject({
      code: "CAPABILITY_UNAVAILABLE",
    });
    await expect(live.getTeacherStudent("student-id")).rejects.toMatchObject({
      code: "CAPABILITY_UNAVAILABLE",
    });
    await expect(live.listTeacherStudentGrants("student-id")).rejects.toMatchObject({
      code: "CAPABILITY_UNAVAILABLE",
    });
    await expect(
      live.createTeacherStudentGrant("student-id", { productId: "p1", reason: "Test reason" }),
    ).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
  });
});
