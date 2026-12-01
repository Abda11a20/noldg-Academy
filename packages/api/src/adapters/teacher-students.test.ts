import { describe, expect, it } from "vitest";
import { AppError } from "../errors/app-error";
import {
  adaptLiveRatingSubmitResponse,
  adaptMyTeacherRating,
  adaptRatingError,
  adaptTeacherGrant,
  adaptTeacherGrantError,
  adaptTeacherGrantList,
  adaptTeacherStudentDetail,
  adaptTeacherStudentList,
  buildStarOnlyRatingPayload,
} from "./teacher-students";
import {
  MOCK_INITIAL_TEACHER_GRANTS,
  MOCK_TEACHER_STUDENTS,
} from "../mocks/fixtures/teacher-students";

describe("teacher students, grants, and star-only ratings adapters", () => {
  it("accepts clean teacher student payloads and strictly rejects email, phone, and parentPhone", () => {
    const student = MOCK_TEACHER_STUDENTS[0]!;
    const detail = adaptTeacherStudentDetail(student);
    expect(detail.displayName).toBe(student.displayName);

    const list = adaptTeacherStudentList({
      items: [
        {
          id: student.id,
          displayName: student.displayName,
          track: student.track,
          courses: [{ id: "course-general-secondary-1", title: "Math" }],
          activity: "active",
          lastActivityAt: student.lastActivityAt,
        },
      ],
      page: 1,
      pageSize: 20,
      total: 1,
    });
    expect(list.items).toHaveLength(1);

    expect(() =>
      adaptTeacherStudentDetail({ ...student, email: "student@example.test" }),
    ).toThrow();
    expect(() => adaptTeacherStudentDetail({ ...student, phone: "+201011112222" })).toThrow();
    expect(() =>
      adaptTeacherStudentList({
        items: [
          {
            id: student.id,
            displayName: student.displayName,
            track: student.track,
            courses: [],
            activity: "active",
            lastActivityAt: null,
            parentPhone: "+201099998888",
          },
        ],
        page: 1,
        pageSize: 20,
        total: 1,
      }),
    ).toThrow();
  });

  it("validates grants and maps grant domain error codes", () => {
    const grant = MOCK_INITIAL_TEACHER_GRANTS["student-id"]![0]!;
    expect(adaptTeacherGrant(grant).source).toBe("teacher_grant");
    expect(adaptTeacherGrantList({ items: [grant] }).items).toHaveLength(1);
    expect(() => adaptTeacherGrant({ ...grant, source: "complimentary" })).toThrow();
    expect(() => adaptTeacherGrantList({ items: "bad" })).toThrow();

    const mapped = adaptTeacherGrantError(
      new AppError({
        code: "GRANT_ALREADY_EXISTS",
        status: 409,
        message_key: "errors:generic",
        details: { productId: "p1" },
      }),
    );
    expect(mapped).toMatchObject({
      code: "GRANT_ALREADY_EXISTS",
      message_key: "errors:grantAlreadyExists",
    });

    const other = new Error("non-app");
    expect(adaptTeacherGrantError(other)).toBe(other);
    const unmapped = new AppError({
      code: "SERVER_ERROR",
      status: 500,
      message_key: "errors:server",
    });
    expect(adaptTeacherGrantError(unmapped)).toBe(unmapped);
  });

  it("strips comment on rating input, ignores live comment on response, enforces >=3 threshold, and maps 403", () => {
    const payload = buildStarOnlyRatingPayload({
      stars: 5,
      comment: "Should never be sent",
    } as { stars: number; comment: string });
    expect(payload).toEqual({ stars: 5 });
    expect("comment" in payload).toBe(false);

    const lowCount = adaptLiveRatingSubmitResponse({
      data: {
        stars: 5,
        comment: "Hidden comment",
        updatedAt: "2026-11-30T10:00:00.000Z",
      },
      summary: { averageStars: 5, totalRatings: 2 },
    });
    expect(lowCount.rating).toEqual({ stars: 5, updatedAt: "2026-11-30T10:00:00.000Z" });
    expect("comment" in lowCount.rating).toBe(false);
    expect(lowCount.summary).toEqual({ ratingAverage: null, ratingCount: 2 });

    const highCount = adaptLiveRatingSubmitResponse({
      data: { stars: 4, createdAt: "2026-11-30T10:00:00.000Z" },
      summary: { ratingAverage: 4.5, ratingCount: 4 },
    });
    expect(highCount.summary).toEqual({ ratingAverage: 4.5, ratingCount: 4 });

    const noSummary = adaptLiveRatingSubmitResponse({ data: { stars: 3 } });
    expect(noSummary.summary).toEqual({ ratingAverage: null, ratingCount: 0 });
    expect(noSummary.rating.stars).toBe(3);

    const notAllowed = adaptRatingError(
      new AppError({ code: "FORBIDDEN", status: 403, message_key: "errors:forbidden" }),
    );
    expect(notAllowed).toMatchObject({
      code: "RATING_NOT_ALLOWED",
      status: 403,
      message_key: "errors:ratingNotAllowed",
    });

    const rawError = new Error("network");
    expect(adaptRatingError(rawError)).toBe(rawError);
    const serverErr = new AppError({
      code: "SERVER_ERROR",
      status: 500,
      message_key: "errors:server",
    });
    expect(adaptRatingError(serverErr)).toBe(serverErr);

    expect(adaptMyTeacherRating(null)).toBeNull();
    expect(adaptMyTeacherRating({ data: { canRate: true, myRating: null } })).toBeNull();
    expect(
      adaptMyTeacherRating({
        data: { canRate: true, myRating: { stars: 4, createdAt: "2026-11-30T10:00:00.000Z" } },
      }),
    ).toEqual({ stars: 4, updatedAt: "2026-11-30T10:00:00.000Z" });
    expect(adaptMyTeacherRating({ unexpected: true })).toBeNull();
  });
});
