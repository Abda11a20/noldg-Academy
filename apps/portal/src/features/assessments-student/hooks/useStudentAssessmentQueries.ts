import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { MyAttemptListQuery, StudentAssessmentListQuery } from "@noldg/api/contracts/attempts";
import {
  getStudentAssessment,
  getStudentAttempt,
  listMyAttempts,
  listStudentAssessments,
  startStudentAttempt,
} from "@noldg/api/endpoints/attempts";
import { studentAssessmentQueryKeys } from "../query-keys";

/** Fetches the student's paged, URL-filtered assessments list.
 * @param query Server list filters and pagination parameters.
 * @param enabled Disables fetching when the live backend lacks this capability.
 */
export function useStudentAssessments(query: StudentAssessmentListQuery, enabled = true) {
  return useQuery({
    queryKey: studentAssessmentQueryKeys.list(query),
    queryFn: ({ signal }) => listStudentAssessments(query, signal),
    enabled,
  });
}

/** Fetches one student assessment overview, rules, eligibility, and past attempts.
 * @param assessmentId Assessment identifier from route parameters.
 * @param enabled Disables fetching when the live backend lacks this capability.
 */
export function useStudentAssessmentDetail(assessmentId: string, enabled = true) {
  return useQuery({
    queryKey: studentAssessmentQueryKeys.detail(assessmentId),
    queryFn: ({ signal }) => getStudentAssessment(assessmentId, signal),
    enabled: enabled && Boolean(assessmentId),
  });
}

/** Starts a new attempt or resumes an existing open attempt on the server. */
export function useStartAttempt() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (assessmentId: string) => startStudentAttempt(assessmentId),
    onSuccess: (_attempt, assessmentId) => {
      void queryClient.invalidateQueries({
        queryKey: studentAssessmentQueryKeys.detail(assessmentId),
        refetchType: "none",
      });
    },
  });
}

/** Loads a finalized attempt result and purges any open attempt cache immediately.
 * Review payloads use zero garbage-collection time so correct answers are not kept in cache.
 * @param attemptId Finalized attempt identifier.
 */
export function useStudentAttemptResult(attemptId: string) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: studentAssessmentQueryKeys.result(attemptId),
    queryFn: async ({ signal }) => {
      const detail = await getStudentAttempt(attemptId, signal);
      if (detail.status !== "in_progress") {
        queryClient.removeQueries({ queryKey: studentAssessmentQueryKeys.attempt(attemptId) });
      }
      return detail;
    },
    enabled: Boolean(attemptId),
    staleTime: 0,
    gcTime: 0,
  });
}

/** Fetches the student's finalized attempt history with visible server scores.
 * @param query Filter and pagination parameters.
 * @param enabled Disables fetching when the live backend lacks this capability.
 */
export function useMyAttempts(query: MyAttemptListQuery, enabled = true) {
  return useQuery({
    queryKey: studentAssessmentQueryKeys.myAttempts(query),
    queryFn: ({ signal }) => listMyAttempts(query, signal),
    enabled,
  });
}
