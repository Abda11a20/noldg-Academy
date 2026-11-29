import { useTranslation } from "react-i18next";
import { Button, Card, CardBody, Heading, Image, RadioGroup, Text } from "@noldg/ui";
import type { AttemptQuestion } from "@noldg/api/contracts/attempts";

export interface AttemptQuestionCardProps {
  question: AttemptQuestion;
  questionIndex: number;
  totalQuestions: number;
  selectedIndex: number | null;
  flagged: boolean;
  disabled: boolean;
  onSelect: (selectedIndex: number) => void;
  onToggleFlag: () => void;
  onPrevious: () => void;
  onNext: () => void;
  onOpenSubmit: () => void;
}

/** Renders one frozen attempt question in exact server order with plain-text stems and convenience deterrents.
 * @param props Current question snapshot, selection state, flag state, and navigation callbacks.
 */
export function AttemptQuestionCard({
  question,
  questionIndex,
  totalQuestions,
  selectedIndex,
  flagged,
  disabled,
  onSelect,
  onToggleFlag,
  onPrevious,
  onNext,
  onOpenSubmit,
}: AttemptQuestionCardProps) {
  const { t } = useTranslation("studentAssessments");
  const isFirst = questionIndex <= 0;
  const isLast = questionIndex >= totalQuestions - 1;
  const options = question.options.map((option, index) => ({
    value: String(index),
    label: option.text,
  }));
  const optionImages = question.options.flatMap((option, index) =>
    option.imageUrl ? [{ index, imageUrl: option.imageUrl }] : [],
  );

  return (
    <Card>
      <CardBody className="flex flex-col gap-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Heading level={2}>
            {t("attempt.questionProgress", { current: questionIndex + 1, total: totalQuestions })}
          </Heading>
          <Button onClick={onToggleFlag} size="sm" variant={flagged ? "secondary" : "ghost"}>
            {flagged ? t("attempt.unflag") : t("attempt.flag")}
          </Button>
        </div>

        <div
          className="flex flex-col gap-4 select-none"
          data-testid="attempt-question-body"
          onContextMenu={(event) => event.preventDefault()}
          onCopy={(event) => event.preventDefault()}
        >
          <Text size="lg">{question.text}</Text>
          {question.imageUrl ? (
            <Image
              alt={t("attempt.questionImageAlt", { number: questionIndex + 1 })}
              className="max-h-72 rounded-md border border-border object-contain"
              remoteSrc={question.imageUrl}
            />
          ) : null}
          <RadioGroup
            disabled={disabled}
            id={`attempt-question-${question.id}`}
            label={t("attempt.optionsLabel")}
            onValueChange={(value) => onSelect(Number(value))}
            options={options}
            value={selectedIndex === null ? "" : String(selectedIndex)}
          />
          {optionImages.length > 0 ? (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {optionImages.map((item) => (
                <Image
                  alt={t("attempt.optionImageAlt", { number: item.index + 1 })}
                  className="max-h-48 rounded-md border border-border object-contain"
                  key={item.index}
                  remoteSrc={item.imageUrl}
                />
              ))}
            </div>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-4">
          <Button disabled={isFirst} onClick={onPrevious} variant="secondary">
            {t("attempt.previous")}
          </Button>
          {isLast ? (
            <Button disabled={disabled} onClick={onOpenSubmit} variant="primary">
              {t("attempt.submit")}
            </Button>
          ) : (
            <Button onClick={onNext} variant="primary">
              {t("attempt.next")}
            </Button>
          )}
        </div>
      </CardBody>
    </Card>
  );
}
