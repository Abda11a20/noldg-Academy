import { Suspense, lazy } from "react";
import { useLocation, useParams } from "react-router";
import { Skeleton } from "@noldg/ui";

const StudentAssessmentsPage = lazy(async () => ({
  default: (await import("../features/assessments-student")).StudentAssessmentsPage,
}));
const StudentAssessmentIntroPage = lazy(async () => ({
  default: (await import("../features/assessments-student")).StudentAssessmentIntroPage,
}));
const StudentAttemptPage = lazy(async () => ({
  default: (await import("../features/assessments-student")).StudentAttemptPage,
}));
const StudentAttemptResultPage = lazy(async () => ({
  default: (await import("../features/assessments-student")).StudentAttemptResultPage,
}));
const StudentResultsPage = lazy(async () => ({
  default: (await import("../features/assessments-student")).StudentResultsPage,
}));
const StudentLessonQuizPage = lazy(async () => ({
  default: (await import("../features/assessments-student")).StudentLessonQuizPage,
}));

/** Selects the student assessment, attempt, result, or lesson quiz view from route parameters. */
export function StudentAssessmentRouteDispatcher() {
  const { assessmentId, attemptId, view, lessonId } = useParams();
  const { pathname } = useLocation();
  const Page = lessonId
    ? StudentLessonQuizPage
    : attemptId
      ? view === "result"
        ? StudentAttemptResultPage
        : StudentAttemptPage
      : pathname.endsWith("/results")
        ? StudentResultsPage
        : assessmentId
          ? StudentAssessmentIntroPage
          : StudentAssessmentsPage;

  return (
    <Suspense fallback={<Skeleton height="lg" />}>
      <Page />
    </Suspense>
  );
}
