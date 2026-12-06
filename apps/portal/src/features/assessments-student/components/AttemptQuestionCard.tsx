import { useTranslation } from "react-i18next";
import { Button, Heading, Image, RadioGroup, StickyBottomBar, SurfacePanel, Text } from "@noldg/ui";
import type { AttemptQuestion } from "@noldg/api/contracts/attempts";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";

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

function AttemptNavControls({
  isFirst,
  isLast,
  disabled,
  mobile,
  onPrevious,
  onNext,
  onOpenSubmit,
}: {
  isFirst: boolean;
  isLast: boolean;
  disabled: boolean;
  mobile: boolean;
  onPrevious: () => void;
  onNext: () => void;
  onOpenSubmit: () => void;
}) {
  const { t } = useTranslation("studentAssessments");
  const buttons = (
    <div
      className={
        mobile
          ? "flex gap-2.5"
          : "flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5"
      }
    >
      <Button
        className={mobile ? "flex-1" : ""}
        disabled={isFirst}
        onClick={onPrevious}
        size="lg"
        variant="secondary"
      >
        {t("attempt.previous")}
      </Button>
      {isLast ? (
        <Button
          className={mobile ? "flex-[2]" : ""}
          disabled={disabled}
          onClick={onOpenSubmit}
          size="lg"
          variant="primary"
        >
          {t("attempt.submit")}
        </Button>
      ) : (
        <Button className={mobile ? "flex-[2]" : ""} onClick={onNext} size="lg" variant="primary">
          {t("attempt.next")}
        </Button>
      )}
    </div>
  );
  return mobile ? <StickyBottomBar>{buttons}</StickyBottomBar> : buttons;
}

/** Renders separated Mobile (editorial + sticky bottom bar) and Desktop (`SurfacePanel`) attempt question cards. */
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
  const isMobile = useLayoutMode() === "mobile";
  const isFirst = questionIndex <= 0;
  const isLast = questionIndex >= totalQuestions - 1;
  const options = question.options.map((option, index) => ({
    value: String(index),
    label: option.text,
  }));
  const optionImages = question.options.flatMap((option, index) =>
    option.imageUrl ? [{ index, imageUrl: option.imageUrl }] : [],
  );

  const inner = (
    <section className={`flex flex-col gap-6 ${isMobile ? "pb-24 pt-1" : ""}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Heading className="text-base font-medium text-foreground-muted" level={2} size="sm">
          {t("attempt.questionProgress", { current: questionIndex + 1, total: totalQuestions })}
        </Heading>
        <Button onClick={onToggleFlag} size="sm" variant={flagged ? "secondary" : "ghost"}>
          {flagged ? t("attempt.unflag") : t("attempt.flag")}
        </Button>
      </div>

      <div
        className="flex flex-col gap-5 select-none"
        data-testid="attempt-question-body"
        onContextMenu={(event) => event.preventDefault()}
        onCopy={(event) => event.preventDefault()}
      >
        <Text className="font-display text-xl font-bold leading-relaxed sm:text-2xl" size="lg">
          {question.text}
        </Text>
        {question.imageUrl ? (
          <Image
            alt={t("attempt.questionImageAlt", { number: questionIndex + 1 })}
            className="max-h-72 rounded-sm border border-border object-contain"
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
                className="max-h-48 rounded-sm border border-border object-contain"
                key={item.index}
                remoteSrc={item.imageUrl}
              />
            ))}
          </div>
        ) : null}
      </div>

      <AttemptNavControls
        disabled={disabled}
        isFirst={isFirst}
        isLast={isLast}
        mobile={isMobile}
        onNext={onNext}
        onOpenSubmit={onOpenSubmit}
        onPrevious={onPrevious}
      />
    </section>
  );

  return isMobile ? inner : <SurfacePanel>{inner}</SurfacePanel>;
}
