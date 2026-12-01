import { expect, it } from "vitest";
import { AppError } from "../errors/app-error";
import { MOCK_BROWSE_TEACHERS } from "../mocks/fixtures/browse";
import { adaptBrowseTeacher, adaptBrowseTeacherDetail, adaptBrowseTeacherList } from "./browse";

it("preserves target mock fields and normalizes mock list envelopes", () => {
  const fixture = MOCK_BROWSE_TEACHERS[0]!;
  expect(adaptBrowseTeacher(fixture, "mock").nameAr).toBe(fixture.nameAr);
  const list = adaptBrowseTeacherList(
    {
      items: [fixture],
      page: 2,
      pageSize: 12,
      total: 13,
      serverNow: "2026-11-26T05:00:00.000Z",
    },
    "mock",
  );
  expect(list).toMatchObject({ page: 2, total: 13 });
});

it("normalizes legacy teacher list and profile fields without unsupported summaries", () => {
  const legacy = {
    userId: { id: "teacher-legacy", name: "Teacher Legacy" },
    profileImage: { url: "https://cdn.example.invalid/photo.png" },
    bio: "A teacher bio",
    createdAt: "2025-01-01T00:00:00.000Z",
    offerings: [{ subjectId: { id: "subject-math", name: "Math" } }],
  };
  const list = adaptBrowseTeacherList(
    { data: [legacy], pagination: { page: 2, limit: 5, total: 6 } },
    "live",
    1,
    12,
  );
  expect(list).toMatchObject({
    page: 2,
    pageSize: 5,
    total: 6,
    items: [{ ratingAverage: null, startingPrice: null }],
  });
  const detail = adaptBrowseTeacherDetail({ data: legacy }, "live");
  expect(detail.courses).toEqual([]);
  expect(detail.subjects).toEqual([{ id: "subject-math", name: "Math" }]);
});

it("normalizes malformed mock and live payloads into AppError", () => {
  expect(() => adaptBrowseTeacher({}, "mock")).toThrow(AppError);
  expect(() => adaptBrowseTeacherList({ data: "bad" }, "live")).toThrow(AppError);
  expect(() => adaptBrowseTeacherList(null, "live")).toThrow(AppError);
  expect(() => adaptBrowseTeacherList({ data: [null] }, "live")).toThrow(AppError);
  expect(() => adaptBrowseTeacherDetail(null, "live")).toThrow(AppError);
});

it("normalizes legacy profiles without optional photo, bio, offerings, or pagination", () => {
  const teacher = {
    userId: { id: "teacher-minimal", name: "Minimal teacher" },
    createdAt: "2025-01-01T00:00:00.000Z",
  };
  expect(adaptBrowseTeacher(teacher, "live")).toMatchObject({
    id: "teacher-minimal",
    photoUrl: null,
    bioExcerpt: "",
    subjects: [],
    ratingAverage: null,
  });
  expect(adaptBrowseTeacherList({ data: [teacher] }, "live")).toMatchObject({
    page: 1,
    pageSize: 12,
    total: 1,
    items: [{ id: "teacher-minimal" }],
  });
  expect(adaptBrowseTeacherDetail(teacher, "live").courses).toEqual([]);
  expect(() => adaptBrowseTeacher({ userId: teacher.userId }, "live")).toThrow(AppError);
});

it("merges live teacher rating summaries from list items and detail responses", () => {
  const teacher = {
    userId: { id: "teacher-rated", name: "Rated Teacher" },
    bio: "Physics teacher",
    createdAt: "2025-01-01T00:00:00.000Z",
    offerings: [],
  };
  const list = adaptBrowseTeacherList(
    {
      data: [teacher],
      items: [{ id: "teacher-rated", ratingAverage: 4.75, ratingCount: 12 }],
      pagination: { page: 1, limit: 12, total: 1 },
    },
    "live",
  );
  expect(list.items[0]).toMatchObject({ ratingAverage: 4.75, ratingCount: 12 });
  const detail = adaptBrowseTeacherDetail(
    { data: { ...teacher, ratingAverage: 4.75, ratingCount: 12 } },
    "live",
  );
  expect(detail).toMatchObject({ ratingAverage: 4.75, ratingCount: 12 });
});

it("accepts full target live teacher list and detail payloads with courses, pricing, and canRate", () => {
  const targetTeacher = {
    id: "teacher-live-1",
    name: "Mr. Khaled",
    photoUrl: "https://res.cloudinary.com/demo/image/upload/t1.jpg",
    bioExcerpt: "Math specialist",
    subjects: [{ id: "sub-1", name: "Mathematics" }],
    ratingAverage: 4.9,
    ratingCount: 10,
    startingPrice: 120,
    hasFreeLessons: true,
    createdAt: "2026-10-01T10:00:00.000Z",
  };
  const list = adaptBrowseTeacherList(
    {
      items: [targetTeacher],
      page: 1,
      pageSize: 12,
      total: 1,
      serverNow: "2026-11-30T10:00:00.000Z",
    },
    "live",
  );
  expect(list.items[0]).toMatchObject({ startingPrice: 120, hasFreeLessons: true });

  const detail = adaptBrowseTeacherDetail(
    {
      ...targetTeacher,
      bio: "Full biography",
      canRate: true,
      serverNow: "2026-11-30T10:00:00.000Z",
      courses: [
        {
          id: "course-1",
          subject: { id: "sub-1", name: "Mathematics" },
          track: { id: "tr-1", name: "1st Sec", system: "general", stage: "secondary", grade: 1 },
          lessons: [
            {
              id: "l-1",
              title: "Intro",
              availableFrom: "2026-11-01T00:00:00.000Z",
              availableUntil: "2026-12-31T00:00:00.000Z",
              availability: "available",
              access: "free",
            },
          ],
          products: [
            {
              id: "p-1",
              name: "Lesson 2",
              kind: "lesson",
              lessonId: "l-2",
              pricing: { priceNow: 120, announcedCount: 1, purchasable: true },
            },
          ],
        },
      ],
    },
    "live",
  );
  expect(detail.canRate).toBe(true);
  expect(detail.courses).toHaveLength(1);
  expect(detail.courses[0]?.products[0]?.pricing.priceNow).toBe(120);
});
