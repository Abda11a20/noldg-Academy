import { useEffect } from "react";
import { useLocation, useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Alert, Button, ErrorState, Heading, Skeleton, StatCard } from "@noldg/ui";
import type { StudentAttemptDetail } from "@noldg/api/contracts/attempts";
import { AppError } from "@noldg/api/errors";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";
import { useStudentAttemptResult } from "../hooks/useStudentAssessmentQueries";
import { getStudentAttemptPath } from "../routes";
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
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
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
    </div>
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
    <AttemptReviewList review={detail.review} />
  ) : null;
}

/** Displays server-released attempt score and review, or a Cairo-time availability message when hidden. */
export function StudentAttemptResultPage() {
  const { attemptId = "" } = useParams();
  const location = useLocation();
  const navigate = useNavigate();
  const { t, i18n } = useTranslation("studentAssessments");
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

  return (
    <section className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading level={1}>{query.data.assessmentTitle}</Heading>
        <div className="flex flex-wrap gap-2">
          <Button to={ROUTE_PATHS.studentAssessments} variant="secondary">
            {t("result.backToAssessments")}
          </Button>
          <Button to={ROUTE_PATHS.studentResults} variant="ghost">
            {t("result.viewAllResults")}
          </Button>
        </div>
      </div>

      {finalizeNotice ? <Alert tone="info">{t(`result.notices.${finalizeNotice}`)}</Alert> : null}

      <ResultSummaryCards detail={query.data} locale={locale} />
      <ResultVisibilityPanel detail={query.data} locale={locale} />
    </section>
  );
}
