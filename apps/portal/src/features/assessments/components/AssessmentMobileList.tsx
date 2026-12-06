import { useTranslation } from "react-i18next";
import type { Assessment } from "@noldg/api/contracts/assessments";
import { Alert, Badge, Button, EditorialRow, EmptyState, StickyBottomBar } from "@noldg/ui";
import { formatNumber } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";
import { getTeacherAssessmentEditPath, getTeacherAssessmentResultsPath } from "../routes";

function mobileStatusTone(status: Assessment["status"]): "primary" | "warning" | "neutral" {
  if (status === "published") return "primary";
  if (status === "closed") return "warning";
  return "neutral";
}

/** Mobile & APK course assessment list matching `teacher_2.html` (`الاختبارات`) with hairline rows. */
export function AssessmentMobileList({
  courseId,
  type,
  items,
  isError,
  errorMessage,
  canWrite,
  onCreate,
}: {
  courseId: string;
  type: "exam" | "homework";
  items: readonly Assessment[];
  isError: boolean;
  errorMessage: string;
  canWrite: boolean;
  onCreate: () => void;
}) {
  const { t, i18n } = useTranslation("assessments");

  return (
    <div className="space-y-4 pb-24">
      {!canWrite ? <Alert tone="info">{t("liveUnavailable")}</Alert> : null}
      {isError ? (
        <Alert role="alert" tone="danger">
          {errorMessage}
        </Alert>
      ) : null}
      {!isError && items.length === 0 ? (
        <EmptyState description={t("emptyDescription")} icon="file" title={t("emptyTitle")} />
      ) : null}
      {!isError && items.length > 0 ? (
        <div>
          {items.map((row) => {
            const windowLabel =
              row.windowStart && row.windowEnd
                ? formatCairoDateTime(row.windowStart, i18n.language)
                : t("noWindow");
            const target =
              row.status === "draft"
                ? getTeacherAssessmentEditPath(courseId, row.id)
                : getTeacherAssessmentResultsPath(courseId, row.id);
            return (
              <EditorialRow
                key={row.id}
                subtitle={`${formatNumber(row.questionIds.length)} ${t("questionsColumn")} · ${formatNumber(row.attemptCount)} ${t("attemptsColumn")} · ${windowLabel}`}
                title={row.title}
                to={target}
                trailing={
                  <Badge size="sm" tone={mobileStatusTone(row.status)}>
                    {t(`status.${row.status}`)}
                  </Badge>
                }
              />
            );
          })}
        </div>
      ) : null}
      {canWrite ? (
        <StickyBottomBar>
          <Button fullWidth iconStart="plus" onClick={onCreate} size="lg">
            {t("create", { type: t(type) })}
          </Button>
        </StickyBottomBar>
      ) : null}
    </div>
  );
}
