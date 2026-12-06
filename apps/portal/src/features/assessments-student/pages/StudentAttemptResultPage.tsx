import { useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Button,
  EditorialHighlight,
  ErrorState,
  Heading,
  Skeleton,
  StatCard,
  StatGrid,
  SurfacePanel,
} from "@noldg/ui";
import type { StudentAttemptDetail } from "@noldg/api/contracts/attempts";
import { AppError } from "@noldg/api/errors";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";
import { useStudentAttemptResult } from "../hooks/useStudentAssessmentQueries";
import { getStudentAttemptPath } from "../routes";
import { AttemptResultMobileView } from "../components/AttemptResultMobileView";
import { AttemptReviewList } from "../components/AttemptReviewList";
import { getCairoLocale } from "../components/assessment-display-helpers";

type FinalizeNoticeKey = "deadline_submitted" | "auto_submitted_tab_leaves" | "closed_submitted";

function extractFinalizeNotice(state: unknown): FinalizeNoticeKey | null {
  if (typeof state !== "object" || state === null || !("notice" in state)) return null;
  const value = (state as { notice?: unknown }).notice;
  if (
    value === "deadline_submitted" ||
    value === "auto_submitted_tab_leaves" ||
    value === "closed_submitted"
  ) {
    return value;
  }
  return null;
}

function ResultErrorState({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation("studentAssessments");
  const { t: tCommon } = useTranslation("common");
  if (isForbiddenError(error)) {
    return (
      <ErrorState
        description={t("result.forbiddenDescription")}
        title={t("result.forbiddenTitle")}
      />
    );
  }
  if (error instanceof AppError && error.status === 404) {
    return (
      <ErrorState
        action={
          <Button to={ROUTE_PATHS.studentAssessments} variant="secondary">
            {t("result.backToAssessments")}
          </Button>
        }
        description={t("result.notFoundDescription")}
        title={t("result.notFoundTitle")}
      />
    );
  }
  return (
    <ErrorState
      description={t("result.loadErrorDescription")}
      onRetry={onRetry}
      retryLabel={tCommon("retry")}
      title={t("result.loadErrorTitle")}
    />
  );
}

function ResultSummaryCards({ detail, locale }: { detail: StudentAttemptDetail; locale: string }) {
  const { t } = useTranslation("studentAssessments");
  const showScore =
    detail.resultsVisible && detail.score !== undefined && detail.total !== undefined;
  const submittedAtDisplay = detail.submittedAt
    ? formatCairoDateTime(detail.submittedAt, locale)
    : "-";

  return (
    <StatGrid columns={3}>
      {showScore ? (
        <StatCard
          label={t("result.scoreLabel")}
          value={t("result.scoreValue", { score: detail.score, total: detail.total })}
        />
      ) : null}
      <StatCard label={t("result.submittedAtLabel")} value={submittedAtDisplay} />
      {detail.submitReason ? (
        <StatCard
          label={t("result.submitReasonLabel")}
          value={t(`result.reasons.${detail.submitReason}`)}
        />
      ) : null}
    </StatGrid>
  );
}

function ResultVisibilityPanel({
  detail,
  locale,
}: {
  detail: StudentAttemptDetail;
  locale: string;
}) {
  const { t } = useTranslation("studentAssessments");
  if (!detail.resultsVisible) {
    return (
      <Alert title={t("result.hiddenTitle")} tone="info">
        {detail.resultsAvailableAt
          ? t("result.hiddenWithDate", {
              date: formatCairoDateTime(detail.resultsAvailableAt, locale),
            })
          : t("result.hiddenWithoutDate")}
      </Alert>
    );
  }
  return detail.review && detail.review.length > 0 ? (
    <SurfacePanel>
      <AttemptReviewList review={detail.review} />
    </SurfacePanel>
  ) : null;
}

/** Displays separated Mobile and Desktop attempt score and review pages. */
export function StudentAttemptResultPage() {
  const { attemptId = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("studentAssessments");
  const layoutMode = useLayoutMode();
  const query = useStudentAttemptResult(attemptId);
  const finalizeNotice = extractFinalizeNotice(location.state);
  const locale = getCairoLocale(i18n.language);

  useEffect(() => {
    if (query.data?.status === "in_progress") {
      void navigate(getStudentAttemptPath(attemptId), { replace: true });
    }
  }, [attemptId, navigate, query.data?.status]);

  if (query.isPending || query.data?.status === "in_progress") return <Skeleton height="lg" />;
  if (query.isError) {
    return <ResultErrorState error={query.error} onRetry={() => void query.refetch()} />;
  }

  if (layoutMode === "mobile") {
    return (
      <AttemptResultMobileView
        detail={query.data}
        finalizeNotice={finalizeNotice ? t(`result.notices.${finalizeNotice}`) : null}
        locale={locale}
      />
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-5xl flex-col gap-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <Heading className="text-3xl" level={1} size="xl">
          <EditorialHighlight>{query.data.assessmentTitle}</EditorialHighlight>
        </Heading>
        <div className="flex flex-wrap gap-2">
          <Button size="sm" to={ROUTE_PATHS.studentAssessments} variant="secondary">
            {t("result.backToAssessments")}
          </Button>
          <Button size="sm" to={ROUTE_PATHS.studentResults} variant="ghost">
            {t("result.viewAllResults")}
          </Button>
        </div>
      </header>

      {finalizeNotice ? <Alert tone="info">{t(`result.notices.${finalizeNotice}`)}</Alert> : null}

      <SurfacePanel>
        <ResultSummaryCards detail={query.data} locale={locale} />
      </SurfacePanel>
      <ResultVisibilityPanel detail={query.data} locale={locale} />
    </section>
  );
}
