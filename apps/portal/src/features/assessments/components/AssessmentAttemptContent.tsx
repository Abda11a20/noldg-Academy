import { useTranslation } from "react-i18next";
import type { AssessmentAttemptDetail } from "@noldg/api/contracts/assessments";
import { Breadcrumbs, Container, EditorialHighlight, Heading, SurfacePanel, Text } from "@noldg/ui";
import { getTeacherCoursePath } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { getTeacherAssessmentResultsPath } from "../routes";
import { formatNumber } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";
import { AssessmentAttemptQuestion } from "./AssessmentAttemptQuestion";

interface AssessmentAttemptContentProps {
  courseId: string;
  assessmentId: string;
  attempt: AssessmentAttemptDetail;
  language: string;
}

/** Renders frozen attempt answers and server-provided grading information across Mobile and Desktop. */
export function AssessmentAttemptContent(props: AssessmentAttemptContentProps) {
  const { t } = useTranslation("assessments");
  const isMobile = useLayoutMode() === "mobile";

  const scoreLabel = t("scoreValue", {
    score: props.attempt.score === null ? t("notSubmitted") : formatNumber(props.attempt.score),
    total: formatNumber(props.attempt.total),
  });
  const startedLabel = t("startedAt", {
    value: formatCairoDateTime(props.attempt.startedAt, props.language),
  });
  const submittedLabel = t("submittedAt", {
    value: props.attempt.submittedAt
      ? formatCairoDateTime(props.attempt.submittedAt, props.language)
      : t("notSubmitted"),
  });

  const summary = (
    <div className="space-y-2">
      <Heading
        className={isMobile ? "text-2xl" : "text-3xl"}
        level={1}
        size={isMobile ? "lg" : "xl"}
      >
        {isMobile ? (
          t("attemptDetailTitle", { name: props.attempt.student.name })
        ) : (
          <EditorialHighlight>
            {t("attemptDetailTitle", { name: props.attempt.student.name })}
          </EditorialHighlight>
        )}
      </Heading>
      <div className="flex flex-wrap items-center gap-4 text-sm text-foreground-muted">
        <Text className="font-display text-lg font-bold text-foreground">{scoreLabel}</Text>
        <Text size="sm" tone="muted">
          {startedLabel}
        </Text>
        <Text size="sm" tone="muted">
          {submittedLabel}
        </Text>
      </div>
    </div>
  );

  const body = (
    <section className={isMobile ? "space-y-5 pb-6" : "space-y-6"}>
      {!isMobile ? (
        <Breadcrumbs
          items={[
            { label: t("course"), to: getTeacherCoursePath(props.courseId) },
            {
              label: t("resultsTitle"),
              to: getTeacherAssessmentResultsPath(props.courseId, props.assessmentId),
            },
            { label: props.attempt.student.name },
          ]}
          label={t("breadcrumbs")}
        />
      ) : null}
      {isMobile ? summary : <SurfacePanel>{summary}</SurfacePanel>}
      <ol className="space-y-4">
        {props.attempt.questions.map((question, index) => (
          <AssessmentAttemptQuestion {...question} index={index} key={question.question.id} />
        ))}
      </ol>
    </section>
  );

  return isMobile ? body : <Container size="md">{body}</Container>;
}
