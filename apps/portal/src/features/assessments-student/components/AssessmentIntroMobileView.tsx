import { useTranslation } from "react-i18next";
import {
  Alert,
  Button,
  EditorialRow,
  Heading,
  Icon,
  SectionHeader,
  StickyBottomBar,
  Text,
} from "@noldg/ui";
import type {
  StudentAssessmentDetail,
  StudentAttemptErrorCode,
} from "@noldg/api/contracts/attempts";
import { formatNumber } from "../../../shared/i18n/formatting";
import { getStudentAttemptPath } from "../routes";
import { PastAttemptsList } from "./PastAttemptsList";

/** Mobile & APK Assessment Intro screen matching `student_3.html` (`تفاصيل اختبار قبل البدء`). */
export function AssessmentIntroMobileView({
  detail,
  rules,
  blockCode,
  genericError,
  starting,
  onStart,
}: {
  detail: StudentAssessmentDetail;
  rules: readonly string[];
  blockCode: StudentAttemptErrorCode | null;
  genericError: boolean;
  starting: boolean;
  onStart: () => void;
}) {
  const { t } = useTranslation("studentAssessments");

  return (
    <section className="space-y-4 pb-32">
      <header className="space-y-1 pt-2">
        <Text className="text-xs" size="sm" tone="muted">
          {`${detail.course.name} · ${detail.teacher.name}`}
        </Text>
        <Heading className="text-3xl leading-snug" level={1} size="xl">
          {detail.title}
        </Heading>
      </header>

      <div className="grid grid-cols-2 border-t border-border-strong">
        <div className="border-b border-e border-border py-3.5 pe-3">
          <span className="block font-display text-3xl font-bold leading-none tabular-nums text-foreground">
            {formatNumber(detail.questionCount)}
          </span>
          <span className="mt-1 block text-xs text-foreground-muted">
            {t("intro.fields.questions")}
          </span>
        </div>
        <div className="border-b border-border py-3.5 ps-3.5">
          <span className="block font-display text-3xl font-bold leading-none tabular-nums text-foreground">
            {detail.durationMinutes ? formatNumber(detail.durationMinutes) : "—"}
          </span>
          <span className="mt-1 block text-xs text-foreground-muted">
            {detail.durationMinutes ? t("intro.fields.duration") : t("intro.noTimer")}
          </span>
        </div>
        <div className="border-b border-e border-border py-3.5 pe-3">
          <span className="block font-display text-3xl font-bold leading-none tabular-nums text-foreground">
            {t("list.attemptsFraction", { used: detail.attemptsUsed, max: detail.maxAttempts })}
          </span>
          <span className="mt-1 block text-xs text-foreground-muted">
            {t("intro.fields.attempts")}
          </span>
        </div>
        <div className="border-b border-border py-3.5 ps-3.5">
          <span className="block font-display text-xl font-bold leading-snug text-foreground">
            {t(`types.${detail.type}`)}
          </span>
          <span className="mt-1 block text-xs text-foreground-muted">{t("intro.fields.type")}</span>
        </div>
      </div>

      {blockCode ? (
        <Alert role="alert" tone="warning">
          {t(`blocks.${blockCode}`)}
        </Alert>
      ) : null}
      {genericError ? (
        <Alert role="alert" tone="danger">
          {t("intro.loadErrorDescription")}
        </Alert>
      ) : null}

      <section>
        <SectionHeader level={3} title={t("intro.rulesHeading")} />
        {rules.map((rule, idx) => (
          <EditorialRow
            key={rule}
            leading={
              <Icon
                color="primary"
                name={idx === 0 ? "check" : idx === 1 ? "alert" : "clock"}
                size="sm"
              />
            }
            title={rule}
          />
        ))}
      </section>

      <PastAttemptsList attempts={detail.pastAttempts} />

      <StickyBottomBar>
        {detail.currentAttemptId ? (
          <Button fullWidth size="lg" to={getStudentAttemptPath(detail.currentAttemptId)}>
            {t("intro.continueAction")}
          </Button>
        ) : (
          <Button
            disabled={!detail.canStart || starting}
            fullWidth
            loading={starting}
            onClick={onStart}
            size="lg"
          >
            {starting ? t("intro.starting") : t("intro.startAction")}
          </Button>
        )}
      </StickyBottomBar>
    </section>
  );
}
