import type {
  StudentAssessmentAvailability,
  StudentAssessmentType,
} from "@noldg/api/contracts/attempts";
import type { SelectOption } from "@noldg/ui";
import { formatCairoDateTime } from "../../../shared/time/time";

export interface NamedCourse {
  id: string;
  name: string;
}

/** Resolves Intl locale for Cairo date-time formatting from the active i18n language. */
export function getCairoLocale(language: string): string {
  return language.startsWith("ar") ? "ar-EG" : "en-EG";
}

/** Maps a student assessment availability status to its semantic badge tone. */
export function availabilityTone(
  availability: StudentAssessmentAvailability,
): "success" | "info" | "neutral" | "warning" {
  if (availability === "open") return "success";
  if (availability === "upcoming") return "info";
  if (availability === "submitted") return "warning";
  return "neutral";
}

/** Maps an assessment type to its semantic badge tone. */
export function assessmentTypeTone(type: StudentAssessmentType): "info" | "neutral" | "success" {
  if (type === "exam") return "info";
  if (type === "homework") return "neutral";
  return "success";
}

/** Formats an optional assessment window in Cairo time without inventing client-side availability. */
export function formatAssessmentWindow(
  windowStart: string | undefined,
  windowEnd: string | undefined,
  language: string,
  labels: {
    range: (start: string, end: string) => string;
    startsAt: (start: string) => string;
    endsAt: (end: string) => string;
    openEnded: string;
  },
): string {
  const locale = getCairoLocale(language);
  if (windowStart && windowEnd) {
    return labels.range(
      formatCairoDateTime(windowStart, locale),
      formatCairoDateTime(windowEnd, locale),
    );
  }
  if (windowStart) return labels.startsAt(formatCairoDateTime(windowStart, locale));
  if (windowEnd) return labels.endsAt(formatCairoDateTime(windowEnd, locale));
  return labels.openEnded;
}

export const FILTER_ALL_VALUE = "all";

/** Builds deduplicated course select options while keeping an active URL-selected course value visible. */
export function buildCourseFilterOptions(
  courses: readonly NamedCourse[],
  allLabel: string,
  activeCourseId?: string,
): SelectOption[] {
  const byId = new Map<string, string>();
  for (const course of courses) byId.set(course.id, course.name);
  if (activeCourseId && !byId.has(activeCourseId)) byId.set(activeCourseId, activeCourseId);
  return [
    { value: FILTER_ALL_VALUE, label: allLabel },
    ...[...byId.entries()].map(([value, label]) => ({ value, label })),
  ];
}
