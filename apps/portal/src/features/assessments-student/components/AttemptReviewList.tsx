import { useTranslation } from "react-i18next";
import { Badge, Heading, Icon, Image, SectionHeader, Text } from "@noldg/ui";
import type { AttemptReviewQuestion } from "@noldg/api/contracts/attempts";

export interface AttemptReviewListProps {
  review: readonly AttemptReviewQuestion[];
}

function AttemptReviewComparison({ entry }: { entry: AttemptReviewQuestion }) {
  const { t } = useTranslation("studentAssessments");
  const studentChoice =
    entry.selectedIndex !== null ? entry.question.options[entry.selectedIndex]?.text : null;
  const correctChoice = entry.question.options[entry.correctIndex]?.text ?? "";
  return (
    <>
      <div className="grid grid-cols-1 gap-px border-y border-border bg-border sm:grid-cols-2">
        <div className="bg-surface-muted px-4 py-3">
          <Text size="sm" tone="muted">
            {t("result.yourAnswer")}
          </Text>
          <Text className="mt-0.5 font-medium">{studentChoice ?? t("result.notAnswered")}</Text>
        </div>
        <div className="bg-surface-muted px-4 py-3">
          <Text size="sm" tone="muted">
            {t("result.correctAnswer")}
          </Text>
          <Text className="mt-0.5 font-medium">{correctChoice}</Text>
        </div>
      </div>
      {entry.explanation ? (
        <aside className="border-s-[3px] border-accent ps-4 py-1">
          <Text size="sm" tone="muted">
            {t("result.explanationLabel")}
          </Text>
          <Text className="mt-0.5" size="sm">
            {entry.explanation}
          </Text>
        </aside>
      ) : null}
    </>
  );
}

function AttemptReviewItem({ entry, index }: { entry: AttemptReviewQuestion; index: number }) {
  const { t } = useTranslation("studentAssessments");
  const isCorrect = entry.selectedIndex === entry.correctIndex;

  return (
    <article className="space-y-3 py-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Icon
            color={isCorrect ? "success" : "danger"}
            name={isCorrect ? "check" : "x"}
            size="sm"
          />
          <Heading level={3} size="sm">
            {t("result.questionNumber", { number: index + 1 })}
          </Heading>
        </div>
        <Badge size="sm" tone={isCorrect ? "success" : "danger"}>
          {isCorrect ? t("result.correctBadge") : t("result.incorrectBadge")}
        </Badge>
      </div>
      <Text className="font-display text-lg font-bold leading-relaxed">{entry.question.text}</Text>
      {entry.question.imageUrl ? (
        <Image
          alt={t("attempt.questionImageAlt", { number: index + 1 })}
          className="max-h-64 rounded-sm border border-border object-contain"
          remoteSrc={entry.question.imageUrl}
        />
      ) : null}
      <AttemptReviewComparison entry={entry} />
    </article>
  );
}

/** Renders editorial hairline question review rows when server sets resultsVisible to true. */
export function AttemptReviewList({ review }: AttemptReviewListProps) {
  const { t } = useTranslation("studentAssessments");

  return (
    <section className="space-y-2">
      <SectionHeader title={t("result.reviewHeading")} />
      <div className="divide-y divide-border">
        {review.map((entry, index) => (
          <AttemptReviewItem entry={entry} index={index} key={entry.question.id} />
        ))}
      </div>
    </section>
  );
}
