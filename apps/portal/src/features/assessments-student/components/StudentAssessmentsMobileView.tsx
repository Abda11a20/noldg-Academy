import { useTranslation } from "react-i18next";
import {
  Badge,
  EditorialNote,
  EditorialRow,
  EmptyState,
  ErrorState,
  Heading,
  SegmentTabs,
  Skeleton,
} from "@noldg/ui";
import type {
  StudentAssessmentAvailability,
  StudentAssessmentList,
  StudentAssessmentSummary,
} from "@noldg/api/contracts/attempts";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { STUDENT_ASSESSMENT_TABS } from "../constants";
import { getStudentAssessmentIntroPath, getStudentAttemptPath } from "../routes";

function formatCairoDay(iso: string | undefined, language: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(language.startsWith("ar") ? "ar-EG" : "en-EG", {
    day: "numeric",
    timeZone: "Africa/Cairo",
  }).format(date);
}

type MobileAssessmentBadgeKey =
  | "list.actions.continue"
  | "availability.open"
  | "list.actions.opensSoon"
  | "list.actions.viewResult"
  | "list.actions.closed";

function getMobileBadge(row: StudentAssessmentSummary): {
  labelKey: MobileAssessmentBadgeKey;
  tone: "primary" | "warning" | "info" | "neutral";
} {
  if (row.currentAttemptId) return { labelKey: "list.actions.continue", tone: "warning" };
  if (row.availability === "open") return { labelKey: "availability.open", tone: "primary" };
  if (row.availability === "upcoming") return { labelKey: "list.actions.opensSoon", tone: "info" };
  if (row.availability === "submitted")
    return { labelKey: "list.actions.viewResult", tone: "neutral" };
  return { labelKey: "list.actions.closed", tone: "neutral" };
}

/** Mobile & APK Assessments list matching `student_3.html` (`الاختبارات` + `SegmentTabs` + day numeral rows). */
export function StudentAssessmentsMobileView({
  status,
  data,
  isPending,
  isError,
  error,
  onStatusChange,
  onRetry,
}: {
  status: StudentAssessmentAvailability;
  data: StudentAssessmentList | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  onStatusChange: (next: string) => void;
  onRetry: () => void;
}) {
  const { t, i18n } = useTranslation("studentAssessments");
  const { t: tCommon } = useTranslation("common");

  return (
    <section className="space-y-4 pb-6">
      <Heading className="text-3xl" level={1} size="xl">
        {t("list.mobileTitle")}
      </Heading>

      <SegmentTabs
        className="-mx-5 px-5"
        items={STUDENT_ASSESSMENT_TABS.map((tab) => ({
          value: tab,
          label: t(`availability.${tab}`),
        }))}
        label={t("list.tabsLabel")}
        onValueChange={onStatusChange}
        value={status}
      />

      {isPending ? (
        <div className="space-y-3">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
      ) : isError ? (
        isForbiddenError(error) ? (
          <ErrorState
            description={t("list.forbiddenDescription")}
            title={t("list.forbiddenTitle")}
          />
        ) : (
          <ErrorState
            description={t("list.loadErrorDescription")}
            onRetry={onRetry}
            retryLabel={tCommon("retry")}
            title={t("list.loadErrorTitle")}
          />
        )
      ) : !data?.items.length ? (
        <EmptyState
          description={t("list.emptyDescription")}
          icon="file"
          title={t("list.emptyTitle")}
        />
      ) : (
        <div>
          {data.items.map((row) => {
            const badge = getMobileBadge(row);
            const target = row.currentAttemptId
              ? getStudentAttemptPath(row.currentAttemptId)
              : getStudentAssessmentIntroPath(row.id);
            return (
              <EditorialRow
                key={row.id}
                leading={
                  <span className="inline-block w-8 text-center font-display text-2xl font-bold leading-none tabular-nums text-foreground">
                    {formatCairoDay(row.windowEnd ?? row.windowStart, i18n.language)}
                  </span>
                }
                subtitle={`${row.course.name} · ${t(`types.${row.type}`)} · ${t("list.attemptsFraction", { used: row.attemptsUsed, max: row.maxAttempts })}`}
                title={row.title}
                to={target}
                trailing={
                  <Badge size="sm" tone={badge.tone}>
                    {t(badge.labelKey)}
                  </Badge>
                }
              />
            );
          })}
        </div>
      )}

      <EditorialNote title={t("list.cairoNoteTitle")}>
        <p>{t("list.cairoNoteBody")}</p>
      </EditorialNote>
    </section>
  );
}
