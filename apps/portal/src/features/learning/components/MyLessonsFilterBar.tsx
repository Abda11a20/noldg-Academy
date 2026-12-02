import { useTranslation } from "react-i18next";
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

/** Renders the accessible availability filter controls for the lesson list.
 * @param props Selected server availability and the URL-state change callback.
 */
export function MyLessonsFilterBar({ availability, values, onChange }: MyLessonsFilterBarProps) {
  const { t } = useTranslation("learning");
  return (
    <div
      aria-label={t("myLessons.filters")}
      className="flex gap-5 overflow-x-auto border-b border-border"
      role="group"
    >
      {[undefined, ...values].map((value) => {
        const selected = value === availability;
        return (
          <button
            aria-pressed={selected}
            className={`whitespace-nowrap border-b-[3px] px-1 py-2.5 text-sm transition-colors ${
              selected
                ? "border-accent font-bold text-foreground"
                : "border-transparent font-medium text-foreground-muted hover:text-foreground"
            }`}
            key={value ?? "all"}
            onClick={() => onChange(value)}
            type="button"
          >
            {value ? t(availabilityLabelKeys[value]) : t("myLessons.all")}
          </button>
        );
      })}
    </div>
  );
}
