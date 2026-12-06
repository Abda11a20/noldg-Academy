import { useTranslation } from "react-i18next";
import {
  EditorialRow,
  EmptyState,
  ErrorState,
  Heading,
  MetricStrip,
  SectionHeader,
  Skeleton,
  Text,
} from "@noldg/ui";
import type { MyAttemptList, MyAttemptSummary } from "@noldg/api/contracts/attempts";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { formatNumber } from "../../../shared/i18n/formatting";
import { getStudentAttemptResultPath } from "../routes";

function formatShortCairoDate(iso: string, language: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(language.startsWith("ar") ? "ar-EG" : "en-EG", {
    day: "numeric",
    month: "long",
    timeZone: "Africa/Cairo",
  }).format(date);
}

function summarizeResults(items: readonly MyAttemptSummary[]) {
  const graded = items.filter(
    (item): item is MyAttemptSummary & { score: number; total: number } =>
      item.resultsVisible &&
      typeof item.score === "number" &&
      typeof item.total === "number" &&
      item.total > 0,
  );
  if (graded.length === 0) return { avgPct: null, bestPct: null };
  const percents = graded.map((item) => Math.round((item.score / item.total) * 100));
  const avgPct = Math.round(percents.reduce((sum, p) => sum + p, 0) / percents.length);
  const bestPct = Math.max(...percents);
  return { avgPct, bestPct };
}

function MobileResultsListBody({
  items,
  isPending,
  isError,
  error,
  onRetry,
}: {
  items: readonly MyAttemptSummary[];
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const { t, i18n } = useTranslation("studentAssessments");
  const { t: tCommon } = useTranslation("common");
  if (isPending) {
    return (
      <div className="space-y-3 pt-3">
        <Skeleton className="h-16 rounded-xl" />
        <Skeleton className="h-16 rounded-xl" />
      </div>
    );
  }
  if (isError) {
    return isForbiddenError(error) ? (
      <ErrorState
        description={t("resultsList.forbiddenDescription")}
        title={t("resultsList.forbiddenTitle")}
      />
    ) : (
      <ErrorState
        description={t("resultsList.loadErrorDescription")}
        onRetry={onRetry}
        retryLabel={tCommon("retry")}
        title={t("resultsList.loadErrorTitle")}
      />
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        description={t("resultsList.emptyDescription")}
        icon="graduationCap"
        title={t("resultsList.emptyTitle")}
      />
    );
  }
  return (
    <>
      {items.map((row) => {
        const hasScore = row.resultsVisible && row.score !== undefined && row.total !== undefined;
        return (
          <EditorialRow
            key={row.id}
            subtitle={`${row.course.name} · ${formatShortCairoDate(row.submittedAt, i18n.language)}`}
            title={row.assessmentTitle}
            to={getStudentAttemptResultPath(row.id)}
            trailing={
              hasScore ? (
                <span className="font-display text-xl font-bold tabular-nums text-foreground">
                  {t("result.scoreValue", { score: row.score, total: row.total })}
                </span>
              ) : (
                <Text className="text-xs" size="sm" tone="muted">
                  {t("resultsList.scoreHidden")}
                </Text>
              )
            }
          />
        );
      })}
    </>
  );
}

/** Mobile & APK My Results view matching `student_4.html` (`نتائجي` + 3-col `MetricStrip` + hairline rows). */
export function StudentResultsMobileView({
  data,
  isPending,
  isError,
  error,
  onRetry,
}: {
  data: MyAttemptList | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const { t } = useTranslation("studentAssessments");
  const items = data?.items ?? [];
  const { avgPct, bestPct } = summarizeResults(items);

  return (
    <section className="space-y-5 pb-6">
      <Heading className="text-3xl" level={1} size="xl">
        {t("resultsList.title")}
      </Heading>

      <MetricStrip
        items={[
          {
            id: "count",
            value: formatNumber(data?.total ?? items.length),
            label: t("resultsList.summaryExams"),
          },
          {
            id: "avg",
            value:
              avgPct !== null ? `${formatNumber(avgPct)}%` : t("resultsList.notAvailableShort"),
            label: t("resultsList.summaryAverage"),
          },
          {
            id: "best",
            value:
              bestPct !== null ? `${formatNumber(bestPct)}%` : t("resultsList.notAvailableShort"),
            label: t("resultsList.summaryBest"),
          },
        ]}
      />

      <section>
        <SectionHeader level={3} title={t("resultsList.recentHeading")} />
        <MobileResultsListBody
          error={error}
          isError={isError}
          isPending={isPending}
          items={items}
          onRetry={onRetry}
        />
      </section>
    </section>
  );
}
