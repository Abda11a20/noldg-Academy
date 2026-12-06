import { useTranslation } from "react-i18next";
import { Button } from "@noldg/ui";
import type { LessonAvailability } from "@noldg/api/contracts/learning";

const availabilityLabelKeys: Record<
  LessonAvailability,
  "availability.available" | "availability.upcoming" | "availability.ended"
> = {
  available: "availability.available",
  upcoming: "availability.upcoming",
  ended: "availability.ended",
};

export interface MyLessonsFilterBarProps {
  availability?: LessonAvailability;
  values: readonly LessonAvailability[];
  onChange: (availability?: LessonAvailability) => void;
}

/** Renders compact pill availability filters for Desktop My Lessons. */
export function MyLessonsFilterBar({ availability, values, onChange }: MyLessonsFilterBarProps) {
  const { t } = useTranslation("learning");
  return (
    <div aria-label={t("myLessons.filters")} className="flex flex-wrap gap-2" role="group">
      <Button
        className="rounded-full shadow-none"
        onClick={() => onChange(undefined)}
        size="sm"
        variant={!availability ? "primary" : "secondary"}
      >
        {t("myLessons.all")}
      </Button>
      {values.map((value) => (
        <Button
          className="rounded-full shadow-none"
          key={value}
          onClick={() => onChange(value)}
          size="sm"
          variant={availability === value ? "primary" : "secondary"}
        >
          {t(availabilityLabelKeys[value])}
        </Button>
      ))}
    </div>
  );
}
