import { useTranslation } from "react-i18next";
import type { AssessmentAttemptDetail } from "@noldg/api/contracts/assessments";
import { Badge, Heading, SurfacePanel, Text } from "@noldg/ui";

interface AssessmentAttemptQuestionProps {
  question: AssessmentAttemptDetail["questions"][number]["question"];
  selectedIndex: number | null;
  index: number;
}

/** Displays one frozen multiple-choice question with the submitted and correct choices. */
export function AssessmentAttemptQuestion(props: AssessmentAttemptQuestionProps) {
  const { t } = useTranslation("assessments");
  return (
    <li>
      <SurfacePanel className="space-y-3">
        <Heading level={3} size="md">
          {t("attemptQuestion", { number: props.index + 1 })}
        </Heading>
        <Text className="font-medium">{props.question.text}</Text>
        <ul className="space-y-2">
          {props.question.options.map((option, optionIndex) => {
            const isSelected = props.selectedIndex === optionIndex;
            const isCorrect = props.question.correctIndex === optionIndex;
            return (
              <li
                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-surface-muted/60 p-3"
                key={`${props.question.id}-${optionIndex}`}
              >
                <Text>{option.text}</Text>
                <div className="flex flex-wrap items-center gap-1.5">
                  {isSelected ? (
                    <Badge size="sm" tone={isCorrect ? "primary" : "danger"}>
                      {t("studentChoice")}
                    </Badge>
                  ) : null}
                  {isCorrect ? (
                    <Badge size="sm" tone="success">
                      {t("correctChoice")}
                    </Badge>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      </SurfacePanel>
    </li>
  );
}
