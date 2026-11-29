import { z } from "zod";
import { AppError } from "../../errors/app-error";
import { apiMode } from "../../mocks/mode";
import type { CatalogLesson, LessonInput } from "../../contracts/catalog";
import type { ListUrlState } from "../../contracts/common";

type PossiblyUndefined<T> = { [Key in keyof T]?: T[Key] | undefined };

/** Schema used when the transport validates a response in the endpoint layer. */
export const unknownResponseSchema = z.unknown();

/** Builds request options without passing an undefined signal to fetch. */
export function signalOption(signal?: AbortSignal): { signal?: AbortSignal } {
  return signal ? { signal } : {};
}

/** Throws a normalized error when a current backend capability is unavailable. */
export function requireCapability(available: boolean): void {
  if (apiMode === "mock" || available) return;
  throw new AppError({
    code: "CAPABILITY_UNAVAILABLE",
    status: 501,
    message_key: "errors:capabilityUnavailable",
  });
}

/** Returns array data from the target or legacy list response envelopes. */
export function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === "object" && value !== null && "items" in value && Array.isArray(value.items))
    return value.items;
  if (typeof value === "object" && value !== null && "data" in value && Array.isArray(value.data))
    return value.data;
  return [];
}

/** Builds a client-sliced page when a legacy endpoint returns an unpaginated list. */
export function makePage<T>(items: T[], state: ListUrlState) {
  const offset = (state.page - 1) * state.pageSize;
  return {
    items: items.slice(offset, offset + state.pageSize),
    page: state.page,
    pageSize: state.pageSize,
    total: items.length,
  };
}

/** Uses server pagination metadata when present, falling back to local slicing. */
export function serverCoursePage<T>(payload: unknown, items: T[], state: ListUrlState) {
  if (typeof payload === "object" && payload !== null && "total" in payload) {
    const record = payload as { page?: number; pageSize?: number; total?: number };
    if (typeof record.total === "number") {
      return {
        items,
        page: typeof record.page === "number" ? record.page : state.page,
        pageSize: typeof record.pageSize === "number" ? record.pageSize : state.pageSize,
        total: record.total,
      };
    }
  }
  return makePage(items, state);
}

function matchesAvailability(
  lesson: CatalogLesson,
  availability: string | undefined,
  now: number,
): boolean {
  if (!availability || availability === "all") return true;
  const isAvailable =
    new Date(lesson.availableFrom).getTime() <= now &&
    new Date(lesson.availableUntil).getTime() > now;
  return availability === "available" ? isAvailable : !isAvailable;
}

/** Filters course lessons locally when the live endpoint returns all course lessons. */
export function matchesLesson(lesson: CatalogLesson, state: ListUrlState, now: number): boolean {
  const filters = state.filters;
  return (
    (!filters.status || lesson.status === filters.status) &&
    (!filters.access || lesson.access === filters.access) &&
    matchesAvailability(lesson, filters.availability, now) &&
    (!state.search || lesson.title.toLowerCase().includes(state.search.toLowerCase()))
  );
}

/** Maps target lesson editor fields to the live backend request payload. */
export function liveLessonBody(values: PossiblyUndefined<LessonInput>): Record<string, unknown> {
  return {
    ...(values.title !== undefined ? { title: values.title } : {}),
    ...(values.description !== undefined ? { description: values.description } : {}),
    ...(values.kind !== undefined ? { type: values.kind } : {}),
    ...(values.access !== undefined ? { isFree: values.access === "free" } : {}),
    ...(values.availableFrom ? { availableFrom: values.availableFrom } : {}),
    ...(values.availableUntil ? { availableUntil: values.availableUntil } : {}),
    ...(values.videoUploadToken ? { videoUploadToken: values.videoUploadToken } : {}),
    ...(values.attachmentUploadTokens
      ? { attachmentUploadTokens: values.attachmentUploadTokens }
      : {}),
  };
}

/** Builds a query string for paginated catalog lists. */
export function catalogListPath(path: string, state: ListUrlState): string {
  const params = new URLSearchParams({
    page: String(state.page),
    pageSize: String(state.pageSize),
  });
  if (state.search) params.set("q", state.search);
  for (const [key, value] of Object.entries(state.filters)) params.set(key, value);
  if (state.sort) params.set("sort", state.sort);
  return `${path}?${params.toString()}`;
}
