import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import {
  Button,
  ButtonGroup,
  Container,
  DateRangeFields,
  EmptyState,
  Heading,
  Select,
  Stack,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { TeacherEarningsQuery } from "@noldg/api/contracts/finance";
import { getTeacherEarnings } from "@noldg/api/endpoints/finance";
import { getFormattingLocale } from "../../../shared/i18n/formatting";
import { getCairoDayKey, shiftCairoDayKey } from "../../../shared/time/time";
import { TeacherEarningsBody } from "../components/TeacherEarningsBody";

type PeriodPreset = "today" | "7d" | "30d" | "custom";
const CAIRO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const PRESETS: readonly Exclude<PeriodPreset, "custom">[] = ["today", "7d", "30d"];

function resolveRange(preset: Exclude<PeriodPreset, "custom">): { from: string; to: string } {
  const today = getCairoDayKey(new Date());
  if (preset === "today") return { from: today, to: today };
  if (preset === "7d") return { from: shiftCairoDayKey(today, -6), to: today };
  return { from: shiftCairoDayKey(today, -29), to: today };
}

function parsePreset(raw: string | null): PeriodPreset {
  return raw === "today" || raw === "7d" || raw === "30d" || raw === "custom" ? raw : "30d";
}

function parseCairoDateOr(raw: string | null, fallback: string): string {
  return raw && CAIRO_DATE_PATTERN.test(raw) ? raw : fallback;
}

function parseEarningsParams(searchParams: URLSearchParams) {
  const preset = parsePreset(searchParams.get("preset"));
  const courseId = searchParams.get("courseId") ?? "";
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  if (preset !== "custom") return { preset, ...resolveRange(preset), courseId, page };
  const fallback = resolveRange("30d");
  return {
    preset,
    from: parseCairoDateOr(searchParams.get("from"), fallback.from),
    to: parseCairoDateOr(searchParams.get("to"), fallback.to),
    courseId,
    page,
  };
}

function patchSearchParams(
  current: URLSearchParams,
  updates: Record<string, string | undefined>,
): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(updates)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return next;
}

function getPresetLabelKey(preset: Exclude<PeriodPreset, "custom">) {
  if (preset === "today") return "teacherEarnings:filters.today" as const;
  if (preset === "7d") return "teacherEarnings:filters.last7Days" as const;
  return "teacherEarnings:filters.last30Days" as const;
}

function buildEarningsQuery(
  from: string,
  to: string,
  courseId: string,
  page: number,
): Partial<TeacherEarningsQuery> {
  return { from, to, ...(courseId ? { courseId } : {}), page, pageSize: 20 };
}

/** Teacher earnings screen: server-computed gross, platform fee, net earnings, and per-sale table (no balances or payouts). */
export function TeacherEarningsPage() {
  const { t, i18n } = useTranslation(["teacherEarnings", "common"]);
  const locale = getFormattingLocale(i18n.language);
  const [searchParams, setSearchParams] = useSearchParams();
  const { preset, from, to, courseId, page } = parseEarningsParams(searchParams);
  const invalidRange = Boolean(from && to && from > to);
  const queryParams = buildEarningsQuery(from, to, courseId, page);

  const query = useQuery({
    queryKey: ["teacher", "earnings", queryParams],
    queryFn: ({ signal }) => getTeacherEarnings(queryParams, signal),
    enabled: capabilities.teacherEarnings && !invalidRange,
  });

  const patch = (updates: Record<string, string | undefined>) =>
    setSearchParams(patchSearchParams(searchParams, updates));

  if (!capabilities.teacherEarnings) {
    return (
      <Container size="lg">
        <Stack spacing="lg">
          <Heading level={1} size="lg">
            {t("teacherEarnings:title")}
          </Heading>
          <EmptyState
            description={t("teacherEarnings:unavailable")}
            icon="wallet"
            title={t("teacherEarnings:unavailable")}
          />
        </Stack>
      </Container>
    );
  }

  const courses = query.data ? query.data.courses : [];

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <Stack spacing="sm">
          <Heading level={1} size="lg">
            {t("teacherEarnings:title")}
          </Heading>
          <Text tone="muted">{t("teacherEarnings:subtitle")}</Text>
        </Stack>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <ButtonGroup>
            {PRESETS.map((item) => (
              <Button
                aria-pressed={preset === item}
                key={item}
                onClick={() => patch({ preset: item, from: undefined, to: undefined, page: "1" })}
                size="sm"
                variant={preset === item ? "primary" : "secondary"}
              >
                {t(getPresetLabelKey(item))}
              </Button>
            ))}
            <Button
              aria-pressed={preset === "custom"}
              onClick={() => patch({ preset: "custom", from, to, page: "1" })}
              size="sm"
              variant={preset === "custom" ? "primary" : "secondary"}
            >
              {t("teacherEarnings:filters.custom")}
            </Button>
          </ButtonGroup>

          <div className="w-full sm:w-64">
            <Select
              id="teacher-earnings-course"
              label={t("teacherEarnings:filters.course")}
              onValueChange={(value) =>
                patch({ courseId: value === "__all__" ? undefined : value, page: "1" })
              }
              options={[
                { value: "__all__", label: t("teacherEarnings:filters.allCourses") },
                ...courses.map((course) => ({ value: course.id, label: course.title })),
              ]}
              placeholder={t("teacherEarnings:filters.allCourses")}
              value={courseId || "__all__"}
            />
          </div>
        </div>

        {preset === "custom" ? (
          <DateRangeFields
            fromLabel={t("teacherEarnings:filters.from")}
            fromValue={from}
            idPrefix="teacher-earnings-period"
            onFromChange={(nextFrom) => patch({ preset: "custom", from: nextFrom, page: "1" })}
            onToChange={(nextTo) => patch({ preset: "custom", to: nextTo, page: "1" })}
            toLabel={t("teacherEarnings:filters.to")}
            toValue={to}
            {...(invalidRange ? { error: t("teacherEarnings:filters.invalidRange") } : {})}
          />
        ) : null}

        <TeacherEarningsBody
          data={query.data}
          isError={query.isError}
          isLoading={query.isLoading}
          locale={locale}
          onPageChange={(nextPage) => patch({ page: String(nextPage) })}
          onRetry={() => void query.refetch()}
          page={page}
        />
      </Stack>
    </Container>
  );
}
