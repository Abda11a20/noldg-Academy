import { useTranslation } from "react-i18next";
import type { AssessmentAttemptList } from "@noldg/api/contracts/assessments";
import {
  Checkbox,
  EditorialNote,
  EditorialRow,
  EmptyState,
  MetricStrip,
  SectionHeader,
  TextField,
} from "@noldg/ui";
import { formatNumber } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";
import { getTeacherAssessmentAttemptPath } from "../routes";

/** Mobile & APK assessment results view matching `teacher_3.html` (`نتائج اختبار`). */
export function AssessmentResultsMobileView({
  courseId,
  assessmentId,
  data,
  language,
  search,
  suspicious,
  onSearchChange,
  onSuspiciousChange,
}: {
  courseId: string;
  assessmentId: string;
  data: AssessmentAttemptList;
  language: string;
  search: string;
  suspicious: boolean;
  onSearchChange: (value: string) => void;
  onSuspiciousChange: (checked: boolean | "indeterminate") => void;
}) {
  const { t } = useTranslation("assessments");
  const hasAverage = Boolean(data.summary && data.summary.averageScore !== null);
  const averageDisplay =
    data.summary && data.summary.averageScore !== null
      ? formatNumber(data.summary.averageScore)
      : t("notAvailable");

  return (
    <div className="space-y-5 pb-6">
      <div className="flex items-baseline gap-2.5 pt-1">
        <span
          className={
            hasAverage
              ? "font-display text-6xl font-bold leading-none tabular-nums text-foreground"
              : "font-display text-3xl font-bold leading-snug text-foreground"
          }
        >
          {averageDisplay}
        </span>
        <span className="text-xs text-foreground-muted">{t("averageScoreMetric")}</span>
      </div>

      <MetricStrip
        items={[
          { id: "total", value: formatNumber(data.total), label: t("attemptsMetric") },
          {
            id: "manual",
            value: data.summary ? formatNumber(data.summary.manualCount) : t("notAvailable"),
            label: t("manualSubmissionsMetric"),
          },
          {
            id: "auto",
            value: data.summary ? formatNumber(data.summary.autoCount) : t("notAvailable"),
            label: t("automaticSubmissionsMetric"),
          },
        ]}
      />

      <div className="space-y-3">
        <TextField
          id="assessment-result-search"
          label={t("studentSearchLabel")}
          onChange={(event) => onSearchChange(event.currentTarget.value)}
          value={search}
        />
        <Checkbox
          checked={suspicious}
          id="assessment-suspicious-filter"
          label={t("suspiciousFilter")}
          onCheckedChange={onSuspiciousChange}
        />
      </div>

      <section>
        <SectionHeader level={3} title={t("resultsListLabel")} />
        {data.items.length === 0 ? (
          <EmptyState
            description={t("noAttemptsDescription")}
            icon="users"
            title={t("noAttemptsTitle")}
          />
        ) : (
          <div>
            {data.items.map((row) => {
              const submittedLabel = row.submittedAt
                ? formatCairoDateTime(row.submittedAt, language)
                : t("notSubmitted");
              const reasonLabel = row.submitReason
                ? t(`submitReason.${row.submitReason}`)
                : t("notSubmitted");
              const scoreText = t("scoreValue", {
                score: row.score === null ? t("notSubmitted") : formatNumber(row.score),
                total: formatNumber(row.total),
              });
              return (
                <EditorialRow
                  key={row.id}
                  subtitle={`${reasonLabel} · ${submittedLabel}`}
                  title={row.student.name}
                  to={getTeacherAssessmentAttemptPath(courseId, assessmentId, row.id)}
                  trailing={
                    <span className="font-display text-lg font-bold tabular-nums text-foreground">
                      {scoreText}
                    </span>
                  }
                />
              );
            })}
          </div>
        )}
      </section>

      <EditorialNote title={t("resultsTitle")}>{t("serverScoresNotice")}</EditorialNote>
    </div>
  );
}
