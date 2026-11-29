import { afterEach, expect, it } from "vitest";
import { normalizeLegacyIds } from "./normalize-legacy-ids";
import {
  adaptAcademicSubject,
  adaptAcademicTrack,
  adaptTeacherApplication,
} from "../adapters/admin";
import { adaptBrowseTeacherList } from "../adapters/browse";
import { adaptCourse, adaptLesson, adaptProduct } from "../adapters/catalog";
import { adaptOrder } from "../adapters/orders";
import { adaptAssessment, adaptLegacyQuestion } from "../adapters/assessments";
import { login, logout, registerStudent } from "../endpoints/auth";
import { createOrder, getStudentOrders } from "../endpoints/orders";
import { getMyLessons, startPlayback } from "../endpoints/learning";
import { listMyAttempts, listStudentAssessments } from "../endpoints/attempts";
import { resetAuthMockState } from "../mocks/handlers/auth";
import { resetOrderMockState } from "../mocks/handlers/orders";

afterEach(() => {
  resetAuthMockState();
  resetOrderMockState();
});

it("recursively mirrors _id onto id while preserving existing id fields and primitives", () => {
  const input = {
    _id: "root-1",
    nested: [{ _id: "child-1", name: "Alpha" }, { id: "keep-me", _id: "ignored-id" }, null, 42],
    emptyId: { _id: "" },
  };
  const result = normalizeLegacyIds(input) as Record<string, unknown>;
  expect(result.id).toBe("root-1");
  expect(result._id).toBe("root-1");
  expect(result.nested).toEqual([
    { _id: "child-1", id: "child-1", name: "Alpha" },
    { id: "keep-me", _id: "ignored-id" },
    null,
    42,
  ]);
  expect(result.emptyId).toEqual({ _id: "" });
});

it("adapts live _id payloads for admin and catalog adapters", () => {
  const rawTrack = {
    _id: "tr-1",
    system: "al_azhar",
    stage: "preparatory",
    grade: 1,
    name: "G1",
    isActive: true,
  };
  const rawSubject = { _id: "sub-1", name: "Math", isActive: true };
  const track = adaptAcademicTrack(rawTrack, "live");
  const subject = adaptAcademicSubject(rawSubject, "live");
  const course = adaptCourse({ _id: "crs-1", trackId: rawTrack, subjectId: rawSubject }, "live");
  const lesson = adaptLesson(
    {
      _id: "les-1",
      courseId: "crs-1",
      title: "Intro",
      description: "Lesson description",
      type: "recorded",
      isFree: true,
      status: "published",
      availableFrom: "2026-11-01T00:00:00.000Z",
      availableUntil: "2026-12-01T00:00:00.000Z",
    },
    "live",
  );
  const product = adaptProduct(
    {
      _id: "prd-1",
      courseId: { _id: "crs-1" },
      type: "package",
      name: "Month 1",
      price: 300,
      announcedLessonCount: 4,
      isActive: true,
    },
    "live",
  );
  const application = adaptTeacherApplication(
    {
      _id: "app-1",
      userId: { _id: "usr-1", name: "Teacher", email: "t@example.com", phone: "0100" },
      bio: "Bio",
      approvalStatus: "pending",
      createdAt: "2026-11-20T00:00:00.000Z",
      offerings: [{ trackId: rawTrack, subjectId: rawSubject }],
    },
    "live",
  );
  expect([track.id, subject.id, course.id, lesson.id, product.id, application.id]).toEqual([
    "tr-1",
    "sub-1",
    "crs-1",
    "les-1",
    "prd-1",
    "app-1",
  ]);
});

it("adapts live _id payloads for browse, orders, and assessments", () => {
  const browse = adaptBrowseTeacherList(
    {
      data: [
        {
          _id: "prof-1",
          userId: { _id: "usr-1", name: "Teacher" },
          bio: "Bio",
          createdAt: "2026-11-20T00:00:00.000Z",
          offerings: [{ subjectId: { _id: "sub-1", name: "Math" } }],
        },
      ],
      pagination: { page: 1, limit: 12, total: 1 },
    },
    "live",
  );
  const order = adaptOrder(
    {
      _id: "ord-1",
      referenceNumber: "ORD-1",
      status: "pending_review",
      fullPrice: 400,
      salePrice: 300,
      productId: "prd-1",
      productName: "Month 1",
      productType: "package",
      teacherId: "usr-1",
      createdAt: "2026-11-20T00:00:00.000Z",
      student: { _id: "stu-1", name: "Student", phone: "0100" },
    },
    "live",
  );
  const question = adaptLegacyQuestion({
    _id: "q-1",
    text: "2+2?",
    type: "single_choice",
    options: ["3", "4"],
    correctAnswer: 1,
  });
  const assessment = adaptAssessment({
    _id: "as-1",
    type: "exam",
    courseId: "crs-1",
    title: "Midterm",
    status: "published",
    opensAt: "2026-11-28T10:00:00.000Z",
    closesAt: "2026-12-05T10:00:00.000Z",
    durationMinutes: 45,
    questions: [{ _id: "q-1" }],
    maxAttempts: 1,
  });
  expect([browse.items[0]?.id, order.id, question.id, assessment.id]).toEqual([
    "usr-1",
    "ord-1",
    "q-1",
    "as-1",
  ]);
});

it("isolates newly registered mock students with their own profile, orders, and empty history", async () => {
  await registerStudent({
    name: "Fresh Student",
    email: "fresh-student@example.test",
    phone: "+201099999999",
    parentPhone: "+201088888888",
    password: "Password1!",
    trackId: "track-secondary-1",
    acceptTerms: true,
  });
  const session = await login({ email: "fresh-student@example.test", password: "Password1!" });
  expect(session.user.name).toBe("Fresh Student");
  expect(session.user.trackId).toBe("track-secondary-1");

  expect((await getStudentOrders({ page: 1, pageSize: 10, search: "" })).items).toEqual([]);
  expect((await getMyLessons({ page: 1, pageSize: 10, sort: "availableUntil" })).items).toEqual([]);
  expect((await listStudentAssessments({ page: 1, pageSize: 10 })).items).toEqual([]);
  expect((await listMyAttempts({ page: 1, pageSize: 10 })).items).toEqual([]);

  const created = await createOrder(
    { productId: "browse-bundle-1", paymentMethod: "instapay", senderRef: "01099999999" },
    "fresh-order-key",
  );
  expect(created.student?.name).toBe("Fresh Student");
  expect(Date.parse(created.expiresAt ?? "")).toBeGreaterThan(Date.now());
  expect((await getStudentOrders({ page: 1, pageSize: 10, search: "" })).items).toHaveLength(1);

  const playback = await startPlayback("lesson-introduction");
  expect(playback.watermark.text).toContain("Fresh Student");
  await logout();
});
