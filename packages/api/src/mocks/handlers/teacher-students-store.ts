import type {
  MyTeacherRating,
  TeacherGrant,
  TeacherStudentDetail,
} from "../../contracts/teacher-students";
import { MOCK_BROWSE_TEACHERS } from "../fixtures/browse";
import {
  MOCK_CAN_RATE_OVERRIDES,
  MOCK_INITIAL_MY_RATINGS,
  MOCK_INITIAL_TEACHER_GRANTS,
  MOCK_TEACHER_STUDENTS,
} from "../fixtures/teacher-students";

interface RatingSummaryState {
  ratingCount: number;
  ratingSum: number;
}

let students: TeacherStudentDetail[] = structuredClone(
  MOCK_TEACHER_STUDENTS,
) as TeacherStudentDetail[];
let grantsByStudent: Record<string, TeacherGrant[]> = structuredClone(
  MOCK_INITIAL_TEACHER_GRANTS,
) as Record<string, TeacherGrant[]>;
let myRatings: Record<string, MyTeacherRating> = structuredClone(MOCK_INITIAL_MY_RATINGS) as Record<
  string,
  MyTeacherRating
>;
let ratingSummaries: Record<string, RatingSummaryState> = {};
let nextGrantId = 100;

function seedRatingSummaries(): Record<string, RatingSummaryState> {
  const result: Record<string, RatingSummaryState> = {};
  for (const teacher of MOCK_BROWSE_TEACHERS) {
    const count = teacher.id === "browse-teacher-2" ? 1 : teacher.ratingCount;
    const avg = teacher.id === "browse-teacher-2" ? 4 : (teacher.ratingAverage ?? 0);
    result[teacher.id] = { ratingCount: count, ratingSum: count * avg };
  }
  return result;
}

ratingSummaries = seedRatingSummaries();

export function getMockTeacherStudents(): TeacherStudentDetail[] {
  return students;
}

export function getMockStudentGrants(studentId: string): TeacherGrant[] {
  return grantsByStudent[studentId] ?? [];
}

export function addMockStudentGrant(
  studentId: string,
  grant: Omit<TeacherGrant, "id">,
): TeacherGrant {
  nextGrantId += 1;
  const created: TeacherGrant = { ...grant, id: `grant-${nextGrantId}` };
  grantsByStudent[studentId] = [created, ...(grantsByStudent[studentId] ?? [])];
  return created;
}

export function canStudentRateMockTeacher(teacherId: string): boolean {
  if (teacherId in MOCK_CAN_RATE_OVERRIDES) return Boolean(MOCK_CAN_RATE_OVERRIDES[teacherId]);
  return true;
}

export function getMockMyTeacherRating(teacherId: string): MyTeacherRating | null {
  return myRatings[teacherId] ?? null;
}

export function getMockTeacherRatingSummary(teacherId: string): {
  ratingAverage: number | null;
  ratingCount: number;
} {
  const state = ratingSummaries[teacherId] ?? { ratingCount: 0, ratingSum: 0 };
  const ratingAverage =
    state.ratingCount >= 3 ? Number((state.ratingSum / state.ratingCount).toFixed(2)) : null;
  return { ratingAverage, ratingCount: state.ratingCount };
}

export function saveMockMyTeacherRating(
  teacherId: string,
  stars: number,
): {
  rating: MyTeacherRating;
  summary: { ratingAverage: number | null; ratingCount: number };
} {
  const previous = myRatings[teacherId];
  const current = ratingSummaries[teacherId] ?? { ratingCount: 0, ratingSum: 0 };
  if (previous) {
    current.ratingSum = current.ratingSum - previous.stars + stars;
  } else {
    current.ratingCount += 1;
    current.ratingSum += stars;
  }
  ratingSummaries[teacherId] = current;
  const rating: MyTeacherRating = { stars, updatedAt: new Date().toISOString() };
  myRatings[teacherId] = rating;
  return { rating, summary: getMockTeacherRatingSummary(teacherId) };
}

/** Resets all mutable teacher students, grants, and ratings mock state. */
export function resetTeacherStudentsMockState(): void {
  students = structuredClone(MOCK_TEACHER_STUDENTS) as TeacherStudentDetail[];
  grantsByStudent = structuredClone(MOCK_INITIAL_TEACHER_GRANTS) as Record<string, TeacherGrant[]>;
  myRatings = structuredClone(MOCK_INITIAL_MY_RATINGS) as Record<string, MyTeacherRating>;
  ratingSummaries = seedRatingSummaries();
  nextGrantId = 100;
}
