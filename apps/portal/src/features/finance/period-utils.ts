import { ROUTE_PATHS } from "../../shared/navigation/routes";
import { getCairoDayKey, shiftCairoDayKey } from "../../shared/time/time";

export type FinancePeriodPreset = "today" | "7d" | "30d" | "custom";

export interface FinanceFilterState {
  preset: FinancePeriodPreset;
  from: string;
  to: string;
  teacherId: string;
}

const CAIRO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Computes the Cairo YYYY-MM-DD bounds for a built-in period preset. */
export function resolvePresetRange(
  preset: Exclude<FinancePeriodPreset, "custom">,
  todayKey = getCairoDayKey(new Date()),
): { from: string; to: string } {
  if (preset === "today") return { from: todayKey, to: todayKey };
  if (preset === "7d") return { from: shiftCairoDayKey(todayKey, -6), to: todayKey };
  return { from: shiftCairoDayKey(todayKey, -29), to: todayKey };
}

function parsePreset(raw: string | null): FinancePeriodPreset {
  if (raw === "today" || raw === "7d" || raw === "30d" || raw === "custom") return raw;
  return "30d";
}

function parseCairoDateOr(raw: string | null, fallback: string): string {
  return raw && CAIRO_DATE_PATTERN.test(raw) ? raw : fallback;
}

/** Parses finance period and teacher filters from URL search params. */
export function parseFinanceFilters(
  searchParams: URLSearchParams,
  todayKey = getCairoDayKey(new Date()),
): FinanceFilterState {
  const preset = parsePreset(searchParams.get("preset"));
  const teacherId = searchParams.get("teacherId") ?? "";

  if (preset !== "custom") {
    const { from, to } = resolvePresetRange(preset, todayKey);
    return { preset, from, to, teacherId };
  }

  const defaults = resolvePresetRange("30d", todayKey);
  return {
    preset,
    from: parseCairoDateOr(searchParams.get("from"), defaults.from),
    to: parseCairoDateOr(searchParams.get("to"), defaults.to),
    teacherId,
  };
}

/** Returns true when a custom range has start after end. */
export function isInvalidDateRange(from: string, to: string): boolean {
  return Boolean(from && to && from > to);
}

/** Builds a `/admin/finance/statement` URL preserving the active finance filters. */
export function buildStatementLink(
  filters: FinanceFilterState,
  extra?: { tab?: "teachers" | "students" | "ledger"; type?: string },
): string {
  const params = new URLSearchParams();
  params.set("preset", filters.preset);
  params.set("from", filters.from);
  params.set("to", filters.to);
  if (filters.teacherId) params.set("teacherId", filters.teacherId);
  if (extra?.tab) params.set("tab", extra.tab);
  if (extra?.type) params.set("type", extra.type);
  return `${ROUTE_PATHS.adminFinanceStatement}?${params.toString()}`;
}
