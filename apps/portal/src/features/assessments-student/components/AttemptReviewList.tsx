import { useTranslation } from "react-i18next";
import { Badge, Card, CardBody, Heading, Image, Text } from "@noldg/ui";
import type { AttemptReviewQuestion } from "@noldg/api/contracts/attempts";

export interface AttemptReviewListProps {
  review: readonly AttemptReviewQuestion[];
}

/** Renders server-released question reviews (student answer, correct answer, explanation) as plain text.
 * @param props Review entries provided only when the server sets resultsVisible to true.
 */
export function AttemptReviewList({ review }: AttemptReviewListProps) {
  const { t } = useTranslation("studentAssessments");

  return (
    <div className="flex flex-col gap-4">
      <Heading level={2}>{t("result.reviewHeading")}</Heading>
      {review.map((entry, index) => {
        const studentChoice =
          entry.selectedIndex !== null ? entry.question.options[entry.selectedIndex]?.text : null;
        const correctChoice = entry.question.options[entry.correctIndex]?.text ?? "";
        const isCorrect = entry.selectedIndex === entry.correctIndex;

        return (
          <Card key={entry.question.id}>
            <CardBody className="flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Heading level={3}>{t("result.questionNumber", { number: index + 1 })}</Heading>
                <Badge size="sm" tone={isCorrect ? "success" : "danger"}>
                  {isCorrect ? t("result.correctBadge") : t("result.incorrectBadge")}
                </Badge>
              </div>
              <Text>{entry.question.text}</Text>
              {entry.question.imageUrl ? (
                <Image
                  alt={t("attempt.questionImageAlt", { number: index + 1 })}
                  className="max-h-64 rounded-md border border-border object-contain"
                  remoteSrc={entry.question.imageUrl}
                />
              ) : null}
              <div className="grid grid-cols-1 gap-2 rounded-md border border-border bg-surface-muted p-3 sm:grid-cols-2">
                <div>
                  <Text size="sm" tone="muted">
                    {t("result.yourAnswer")}
                  </Text>
                  <Text>{studentChoice ?? t("result.notAnswered")}</Text>
                </div>
                <div>
                  <Text size="sm" tone="muted">
                    {t("result.correctAnswer")}
                  </Text>
                  <Text>{correctChoice}</Text>
                </div>
              </div>
              {entry.explanation ? (
                <div className="rounded-md border border-border p-3">
                  <Text size="sm" tone="muted">
                    {t("result.explanationLabel")}
                  </Text>
                  <Text>{entry.explanation}</Text>
                </div>
              ) : null}
            </CardBody>
          </Card>
        );
      })}
    </div>
  );
}
