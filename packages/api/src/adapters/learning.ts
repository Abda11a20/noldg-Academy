import {
  LegacyHeartbeatResponseSchema,
  LegacyLessonProgressSchema,
  LegacyPlaybackAccessSchema,
  LegacyPlaybackStartedSchema,
  PlaybackHeartbeatSchema,
  PlaybackSessionSchema,
  StudentLessonListSchema,
  StudentLessonSchema,
  type StudentLesson,
  type StudentLessonList,
} from "../contracts/learning";
import { AppError } from "../errors/app-error";
import { LEGACY_HEARTBEAT_INTERVAL_SECONDS } from "../constants/learning";
import { normalizeLegacyIds } from "../http/normalize-legacy-ids";

function invalidLegacyResponse(): AppError {
  return new AppError({
    code: "RESPONSE_VALIDATION_FAILED",
    status: 502,
    message_key: "errors:invalidResponse",
  });
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value !== "object" || value === null) throw invalidLegacyResponse();
  return value as Record<string, unknown>;
}

function adaptStudentAttachments(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((entry, index) => {
    if (typeof entry !== "object" || entry === null) return [];
    const item = entry as Record<string, unknown>;
    if (typeof item.name !== "string") return [];
    const size =
      typeof item.size === "number"
        ? item.size
        : typeof item.sizeBytes === "number"
          ? item.sizeBytes
          : 0;
    return [
      {
        id: typeof item.id === "string" && item.id ? item.id : `${index + 1}-${item.name}`,
        name: item.name,
        size,
        type: typeof item.type === "string" ? item.type : "application/pdf",
      },
    ];
  });
}

function resolveLessonTeacher(source: Record<string, unknown>) {
  if (typeof source.teacher === "object" && source.teacher !== null) return source.teacher;
  return { id: source.teacherId, name: "" };
}

function resolveLessonCourse(source: Record<string, unknown>) {
  if (typeof source.course === "object" && source.course !== null) return source.course;
  const subject =
    typeof source.subject === "object" && source.subject !== null
      ? (source.subject as Record<string, unknown>)
      : undefined;
  return { id: source.courseId, name: typeof subject?.name === "string" ? subject.name : "" };
}

/** Normalizes both mock target and live backend `GET /me/lessons` item payloads. */
export function adaptStudentLesson(value: unknown, fallbackServerNow?: string): StudentLesson {
  const direct = StudentLessonSchema.safeParse(value);
  if (direct.success) return direct.data;
  const source = asRecord(normalizeLegacyIds(value));
  const parsed = StudentLessonSchema.safeParse({
    ...source,
    teacher: resolveLessonTeacher(source),
    course: resolveLessonCourse(source),
    serverNow: typeof source.serverNow === "string" ? source.serverNow : fallbackServerNow,
    attachments: adaptStudentAttachments(source.attachments),
    prerequisiteLessonId:
      typeof source.prerequisiteLessonId === "string" ? source.prerequisiteLessonId : null,
  });
  if (!parsed.success) throw invalidLegacyResponse();
  return parsed.data;
}

/** Normalizes a paginated `GET /me/lessons` list response into the target contract. */
export function adaptStudentLessonList(value: unknown): StudentLessonList {
  const direct = StudentLessonListSchema.safeParse(value);
  if (direct.success) return direct.data;
  const source = asRecord(normalizeLegacyIds(value));
  const serverNow = typeof source.serverNow === "string" ? source.serverNow : undefined;
  if (!Array.isArray(source.items)) throw invalidLegacyResponse();
  const parsed = StudentLessonListSchema.safeParse({
    ...source,
    items: source.items.map((item) => adaptStudentLesson(item, serverNow)),
  });
  if (!parsed.success) throw invalidLegacyResponse();
  return parsed.data;
}

/** Adapts the current direct-file playback response into the target source union.
 * @param started Current playback-session creation response data.
 * @param access Current lesson access response data.
 */
export function adaptLegacyPlaybackSession(started: unknown, access: unknown) {
  const startedResult = LegacyPlaybackStartedSchema.safeParse(normalizeLegacyIds(started));
  const accessResult = LegacyPlaybackAccessSchema.safeParse(normalizeLegacyIds(access));
  if (!startedResult.success || !accessResult.success) throw invalidLegacyResponse();
  const serverNow =
    startedResult.data.session.lastHeartbeatAt ?? startedResult.data.session.createdAt;
  if (!serverNow) throw invalidLegacyResponse();
  return PlaybackSessionSchema.parse({
    sessionId: startedResult.data.session.id,
    source: {
      method: "file",
      url: accessResult.data.video.url,
      expiresAt: accessResult.data.mediaExpiresAt,
    },
    startPositionSeconds: startedResult.data.session.lastPosition ?? 0,
    heartbeatIntervalSeconds:
      startedResult.data.heartbeatIntervalSeconds ?? LEGACY_HEARTBEAT_INTERVAL_SECONDS,
    watermark: { text: "" },
    serverNow,
  });
}

/** Adapts server-calculated legacy progress fields; never calculates watched time client-side.
 * @param response Current heartbeat response data.
 * @param previousServerNow Most recent server timestamp from the active session, when omitted by the response.
 */
export function adaptLegacyHeartbeat(response: unknown, previousServerNow: string) {
  const parsed = LegacyHeartbeatResponseSchema.safeParse(response);
  if (!parsed.success) throw invalidLegacyResponse();
  return PlaybackHeartbeatSchema.parse({
    watchedSeconds: parsed.data.progress.watchedSeconds,
    watchedPercent: parsed.data.progress.watchedPercentage,
    thresholdReached: parsed.data.progress.completed,
    nextHeartbeatInSeconds: LEGACY_HEARTBEAT_INTERVAL_SECONDS,
    serverNow: parsed.data.serverNow ?? previousServerNow,
  });
}

/** Adapts the backend's lesson progress summary without calculating its completion state.
 * @param response Current GET lesson progress response data.
 */
export function adaptLegacyLessonProgress(response: unknown) {
  const parsed = LegacyLessonProgressSchema.safeParse(response);
  if (!parsed.success) throw invalidLegacyResponse();
  return {
    watchedPercent: parsed.data.watchedPercentage,
    thresholdReached: parsed.data.completed,
    lastPositionSeconds: parsed.data.lastPosition,
  };
}
