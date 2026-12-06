import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import {
  Button,
  ButtonGroup,
  Container,
  DateRangeFields,
  EditorialHighlight,
  EmptyState,
  Heading,
  Select,
  Stack,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { TeacherEarningsQuery } from "@noldg/api/contracts/finance";
import { getTeacherEarnings } from "@noldg/api/endpoints/finance";
import { getFormattingLocale } from "../../../shared/i18n/formatting";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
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
  if (preset === "today") return "filters.today" as const;
  if (preset === "7d") return "filters.last7Days" as const;
  return "filters.last30Days" as const;
}

function buildEarningsQuery(
  from: string,
  to: string,
  courseId: string,
  page: number,
): Partial<TeacherEarningsQuery> {
  return { from, to, ...(courseId ? { courseId } : {}), page, pageSize: 20 };
}

function EarningsFiltersBar({
  preset,
  from,
  to,
  courseId,
  courses,
  invalidRange,
  patch,
}: {
  preset: PeriodPreset;
  from: string;
  to: string;
  courseId: string;
  courses: readonly { id: string; title: string }[];
  invalidRange: boolean;
  patch: (updates: Record<string, string | undefined>) => void;
}) {
  const { t } = useTranslation("teacherEarnings");
  return (
    <div className="space-y-4">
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
            {t("filters.custom")}
          </Button>
        </ButtonGroup>

        <div className="w-full sm:w-64">
          <Select
            id="teacher-earnings-course"
            label={t("filters.course")}
            onValueChange={(value) =>
              patch({ courseId: value === "__all__" ? undefined : value, page: "1" })
            }
            options={[
              { value: "__all__", label: t("filters.allCourses") },
              ...courses.map((course) => ({ value: course.id, label: course.title })),
            ]}
            placeholder={t("filters.allCourses")}
            value={courseId || "__all__"}
          />
        </div>
      </div>

      {preset === "custom" ? (
        <DateRangeFields
          fromLabel={t("filters.from")}
          fromValue={from}
          idPrefix="teacher-earnings-period"
          onFromChange={(nextFrom) => patch({ preset: "custom", from: nextFrom, page: "1" })}
          onToChange={(nextTo) => patch({ preset: "custom", to: nextTo, page: "1" })}
          toLabel={t("filters.to")}
          toValue={to}
          {...(invalidRange ? { error: t("filters.invalidRange") } : {})}
        />
      ) : null}
    </div>
  );
}

/** Teacher earnings screen across Mobile and Desktop: server-computed gross, platform fee, net earnings, and sales. */
export function TeacherEarningsPage() {
  const { t, i18n } = useTranslation(["teacherEarnings", "common"]);
  const isMobile = useLayoutMode() === "mobile";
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

  const filtersNode = (
    <EarningsFiltersBar
      courseId={courseId}
      courses={query.data?.courses ?? []}
      from={from}
      invalidRange={invalidRange}
      patch={patch}
      preset={preset}
      to={to}
    />
  );

  const body = (
    <Stack spacing="lg">
      {!isMobile ? (
        <header className="space-y-1">
          <Heading className="text-3xl" level={1} size="xl">
            <EditorialHighlight>{t("teacherEarnings:title")}</EditorialHighlight>
          </Heading>
          <Text tone="muted">{t("teacherEarnings:subtitle")}</Text>
        </header>
      ) : null}
      {isMobile ? filtersNode : <SurfacePanel>{filtersNode}</SurfacePanel>}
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
  );

  return isMobile ? <div className="pb-6">{body}</div> : <Container size="lg">{body}</Container>;
}
