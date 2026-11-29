import { useTranslation } from "react-i18next";
import { Badge, Button, Card, CardBody, Heading, Text } from "@noldg/ui";
import type { StudentPastAttempt } from "@noldg/api/contracts/attempts";
import { formatCairoDateTime } from "../../../shared/time/time";
import { getStudentAttemptPath, getStudentAttemptResultPath } from "../routes";
import { getCairoLocale } from "./assessment-display-helpers";

export interface PastAttemptsListProps {
  attempts: readonly StudentPastAttempt[];
}

function attemptStatusLabel(
  status: StudentPastAttempt["status"],
  t: (
    key:
      "intro.pastAttempt.inProgress" | "intro.pastAttempt.submitted" | "intro.pastAttempt.graded",
  ) => string,
): string {
  if (status === "in_progress") return t("intro.pastAttempt.inProgress");
  if (status === "graded") return t("intro.pastAttempt.graded");
  return t("intro.pastAttempt.submitted");
}

function attemptStatusTone(status: StudentPastAttempt["status"]): "info" | "warning" | "success" {
  if (status === "in_progress") return "info";
  if (status === "graded") return "success";
  return "warning";
}

/** Lists a student's prior attempts on the assessment overview page with resume or result links.
 * @param props Server-supplied past attempt entries.
 */
export function PastAttemptsList({ attempts }: PastAttemptsListProps) {
  const { t, i18n } = useTranslation("studentAssessments");
  const locale = getCairoLocale(i18n.language);

  return (
    <Card>
      <CardBody className="flex flex-col gap-4">
        <Heading level={2}>{t("intro.pastAttemptsHeading")}</Heading>
        {attempts.length === 0 ? (
          <Text tone="muted">{t("intro.noPastAttempts")}</Text>
        ) : (
          <ul className="flex flex-col gap-3">
            {attempts.map((attempt) => (
              <li
                className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3"
                key={attempt.id}
              >
                <div className="flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge size="sm" tone={attemptStatusTone(attempt.status)}>
                      {attemptStatusLabel(attempt.status, t)}
                    </Badge>
                    {attempt.resultsVisible &&
                    attempt.score !== undefined &&
                    attempt.total !== undefined ? (
                      <Badge size="sm" tone="success">
                        {t("result.scoreValue", { score: attempt.score, total: attempt.total })}
                      </Badge>
                    ) : attempt.status !== "in_progress" ? (
                      <Text size="sm" tone="muted">
                        {t("intro.pastAttempt.scoreHidden")}
                      </Text>
                    ) : null}
                  </div>
                  <Text size="sm" tone="muted">
                    {`${t("intro.pastAttempt.startedAt")}: ${formatCairoDateTime(attempt.startedAt, locale)}`}
                    {attempt.submittedAt
                      ? ` · ${t("intro.pastAttempt.submittedAt")}: ${formatCairoDateTime(attempt.submittedAt, locale)}`
                      : ""}
                  </Text>
                </div>
                {attempt.status === "in_progress" ? (
                  <Button size="sm" to={getStudentAttemptPath(attempt.id)} variant="primary">
                    {t("intro.pastAttempt.continue")}
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    to={getStudentAttemptResultPath(attempt.id)}
                    variant="secondary"
                  >
                    {t("intro.pastAttempt.viewResult")}
                  </Button>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardBody>
    </Card>
  );
}
