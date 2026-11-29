/** Stable cache keys for student assessments, attempts, and visible results. */
export const studentAssessmentQueryKeys = {
  root: ["student-assessments"] as const,
  attempt: (attemptId: string) =>
    [...studentAssessmentQueryKeys.root, "attempt", attemptId] as const,
};
