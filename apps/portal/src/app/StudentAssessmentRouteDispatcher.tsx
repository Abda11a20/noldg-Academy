import { Suspense, lazy } from "react";
import { useLocation, useParams } from "react-router";
import { Skeleton } from "@noldg/ui";

const StudentAssessmentsPage = lazy(async () => ({
  default: (await import("../features/assessments-student")).StudentAssessmentsPage,
}));
const StudentAssessmentIntroPage = lazy(async () => ({
  default: (await import("../features/assessments-student")).StudentAssessmentIntroPage,
}));
const StudentResultsPage = lazy(async () => ({
  default: (await import("../features/assessments-student")).StudentResultsPage,
}));

/** Selects the student assessment or results view from lightweight route parameters. */
export function StudentAssessmentRouteDispatcher() {
  const { assessmentId } = useParams();
  const { pathname } = useLocation();
  const Page = pathname.endsWith("/results")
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
