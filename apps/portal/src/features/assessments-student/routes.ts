/** Builds the student assessment overview path for an opaque assessment identifier. */
export function getStudentAssessmentIntroPath(assessmentId: string): string {
  return `/student/assessments/${encodeURIComponent(assessmentId)}`;
}

/** Builds the active attempt taking path for an opaque attempt identifier. */
export function getStudentAttemptPath(attemptId: string): string {
  return `/student/attempts/${encodeURIComponent(attemptId)}`;
}

/** Builds the attempt result and review path for an opaque attempt identifier. */
export function getStudentAttemptResultPath(attemptId: string): string {
  return `/student/attempts/${encodeURIComponent(attemptId)}/result`;
}
