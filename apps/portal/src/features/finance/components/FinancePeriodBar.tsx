import { useTranslation } from "react-i18next";
import { Button, ButtonGroup, DateRangeFields, Select, Stack, SurfacePanel } from "@noldg/ui";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import {
  isInvalidDateRange,
  resolvePresetRange,
  type FinanceFilterState,
  type FinancePeriodPreset,
} from "../period-utils";

interface TeacherOption {
  id: string;
  name: string;
}

export interface FinancePeriodBarProps {
  filters: FinanceFilterState;
  teachers: readonly TeacherOption[];
  showTeacherFilter?: boolean;
  onChange: (next: FinanceFilterState) => void;
}

const PRESETS: readonly Exclude<FinancePeriodPreset, "custom">[] = ["today", "7d", "30d"];

/** Renders period preset buttons, custom Cairo DateRangeFields, and an optional teacher filter. */
export function FinancePeriodBar({
  filters,
  teachers,
  showTeacherFilter = true,
  onChange,
}: FinancePeriodBarProps) {
  const { t } = useTranslation("finance");
  const isMobile = useLayoutMode() === "mobile";
  const rangeInvalid = isInvalidDateRange(filters.from, filters.to);

  function selectPreset(preset: Exclude<FinancePeriodPreset, "custom">) {
    const { from, to } = resolvePresetRange(preset);
    onChange({ ...filters, preset, from, to });
  }

  const content = (
    <Stack spacing="md">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <ButtonGroup>
          {PRESETS.map((preset) => (
            <Button
              aria-pressed={filters.preset === preset}
              key={preset}
              onClick={() => selectPreset(preset)}
              size="sm"
              variant={filters.preset === preset ? "primary" : "secondary"}
            >
              {t(
                preset === "today"
                  ? "filters.today"
                  : preset === "7d"
                    ? "filters.last7Days"
                    : "filters.last30Days",
              )}
            </Button>
          ))}
          <Button
            aria-pressed={filters.preset === "custom"}
            onClick={() => onChange({ ...filters, preset: "custom" })}
            size="sm"
            variant={filters.preset === "custom" ? "primary" : "secondary"}
          >
            {t("filters.custom")}
          </Button>
        </ButtonGroup>

        {showTeacherFilter ? (
          <div className="w-full sm:w-64">
            <Select
              id="finance-teacher-filter"
              label={t("filters.teacher")}
              onValueChange={(value) =>
                onChange({ ...filters, teacherId: value === "__all__" ? "" : value })
              }
              options={[
                { value: "__all__", label: t("filters.allTeachers") },
                ...teachers.map((teacher) => ({ value: teacher.id, label: teacher.name })),
              ]}
              placeholder={t("filters.allTeachers")}
              value={filters.teacherId || "__all__"}
            />
          </div>
        ) : null}
      </div>

      {filters.preset === "custom" ? (
        <DateRangeFields
          fromLabel={t("filters.from")}
          fromValue={filters.from}
          idPrefix="finance-period"
          onFromChange={(from) => onChange({ ...filters, preset: "custom", from })}
          onToChange={(to) => onChange({ ...filters, preset: "custom", to })}
          toLabel={t("filters.to")}
          toValue={filters.to}
          {...(rangeInvalid ? { error: t("filters.invalidRange") } : {})}
        />
      ) : null}
    </Stack>
  );

  return isMobile ? content : <SurfacePanel>{content}</SurfacePanel>;
}
