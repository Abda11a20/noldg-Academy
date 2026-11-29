import type { MyAttemptListQuery, StudentAssessmentListQuery } from "@noldg/api/contracts/attempts";

/** Stable cache keys for student assessments, attempts, and visible results. */
export const studentAssessmentQueryKeys = {
  root: ["student-assessments"] as const,
  list: (query: StudentAssessmentListQuery) =>
    [...studentAssessmentQueryKeys.root, "list", query] as const,
  detail: (assessmentId: string) =>
    [...studentAssessmentQueryKeys.root, "detail", assessmentId] as const,
  attempt: (attemptId: string) =>
    [...studentAssessmentQueryKeys.root, "attempt", attemptId] as const,
  result: (attemptId: string) => [...studentAssessmentQueryKeys.root, "result", attemptId] as const,
  myAttempts: (query: MyAttemptListQuery) =>
    [...studentAssessmentQueryKeys.root, "my-attempts", query] as const,
};
