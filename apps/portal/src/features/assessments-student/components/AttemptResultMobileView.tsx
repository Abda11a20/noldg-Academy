import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Button,
  EditorialRow,
  Icon,
  SectionHeader,
  StickyBottomBar,
  Text,
} from "@noldg/ui";
import type { StudentAttemptDetail } from "@noldg/api/contracts/attempts";
import { formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

function MobileReviewList({ detail, locale }: { detail: StudentAttemptDetail; locale: string }) {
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
  if (!detail.review || detail.review.length === 0) return null;
  return (
    <section>
      <SectionHeader level={3} title={t("result.reviewHeading")} />
      {detail.review.map((entry, idx) => {
        const isCorrect = entry.selectedIndex === entry.correctIndex;
        const studentChoice =
          entry.selectedIndex !== null
            ? entry.question.options[entry.selectedIndex]?.text
            : t("result.notAnswered");
        const correctChoice = entry.question.options[entry.correctIndex]?.text ?? "";
        return (
          <EditorialRow
            key={entry.question.id}
            leading={
              <Icon
                color={isCorrect ? "success" : "danger"}
                name={isCorrect ? "check" : "x"}
                size="sm"
              />
            }
            {...(!isCorrect
              ? {
                  subtitle: `${t("result.yourAnswer")}: ${studentChoice ?? ""} · ${t("result.correctAnswer")}: ${correctChoice}`,
                  trailing: (
                    <Badge size="sm" tone="danger">
                      {t("result.incorrectBadge")}
                    </Badge>
                  ),
                }
              : {})}
            title={`${formatNumber(idx + 1)}. ${entry.question.text}`}
          />
        );
      })}
    </section>
  );
}

/** Mobile & APK Attempt Result & Review view matching `student_4.html` (`النتيجة والمراجعة`). */
export function AttemptResultMobileView({
  detail,
  locale,
  finalizeNotice,
}: {
  detail: StudentAttemptDetail;
  locale: string;
  finalizeNotice: string | null;
}) {
  const { t } = useTranslation("studentAssessments");
  const showScore =
    detail.resultsVisible && detail.score !== undefined && detail.total !== undefined;

  return (
    <section className="space-y-4 pb-24">
      <header className="space-y-2 pt-2">
        <Text className="text-xs" size="sm" tone="muted">
          {detail.assessmentTitle}
        </Text>
        {showScore ? (
          <div className="flex items-baseline gap-2">
            <span className="font-display text-7xl font-bold leading-none tabular-nums text-foreground">
              {formatNumber(detail.score!)}
            </span>
            <span className="font-display text-2xl font-bold tabular-nums text-foreground-muted">
              {`/ ${formatNumber(detail.total!)}`}
            </span>
          </div>
        ) : null}
        <div className="flex flex-wrap items-center gap-2">
          {detail.submitReason ? (
            <Badge size="sm" tone="primary">
              {t(`result.reasons.${detail.submitReason}`)}
            </Badge>
          ) : null}
          {detail.submittedAt ? (
            <Text className="text-xs" size="sm" tone="muted">
              {formatCairoDateTime(detail.submittedAt, locale)}
            </Text>
          ) : null}
        </div>
      </header>

      {finalizeNotice ? <Alert tone="info">{finalizeNotice}</Alert> : null}

      <MobileReviewList detail={detail} locale={locale} />

      <StickyBottomBar>
        <div className="flex gap-2.5">
          <Button className="flex-1" size="lg" to={ROUTE_PATHS.studentResults} variant="secondary">
            {t("result.viewAllResults")}
          </Button>
          <Button
            className="flex-1"
            size="lg"
            to={ROUTE_PATHS.studentAssessments}
            variant="primary"
          >
            {t("result.backToAssessments")}
          </Button>
        </div>
      </StickyBottomBar>
    </section>
  );
}
