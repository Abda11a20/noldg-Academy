import type { Breadcrumb, ErrorEvent } from "@sentry/browser";

const REDACTED = "[REDACTED]";
const MAX_SCRUB_DEPTH = 8;

const STATIC_ROUTE_SEGMENTS = new Set([
  "api",
  "v1",
  "login",
  "register",
  "student",
  "teacher",
  "admin",
  "account",
  "verify-email",
  "forgot-password",
  "reset-password",
  "device-blocked",
  "account-suspended",
  "pending",
  "not-found",
  "browse",
  "courses",
  "lessons",
  "products",
  "orders",
  "purchases",
  "questions",
  "assessments",
  "attempts",
  "notifications",
  "students",
  "teachers",
  "applications",
  "devices",
  "device-requests",
  "academic",
  "tracks",
  "subjects",
  "finance",
  "statements",
  "settings",
  "audit-logs",
  "admins",
  "earnings",
  "new",
  "edit",
  "results",
  "review",
  "submit",
  "answers",
  "profile",
  "security",
  "status",
  "my",
  "summary",
  "series",
  "breakdown",
  "ledger",
  "dashboards",
  "auth",
  "users",
]);

const SENSITIVE_KEY_PATTERN =
  /^(?:authorization|cookie|set-cookie|referer|referrer|x-auth.*|x-api-key|x-csrf.*|.*token.*|jwt|secret|.*password.*|passwd|pwd|otp|verification.?code|pin|email|.*phone.*|mobile|whatsapp|.*name.*|username|user.?id|role|ip|ip.?address|order.?number|sender.?ref.*|transfer.?ref.*|bio|body|request.?body|payload|form.?data|query.?string|cookies)$/i;

const URL_KEY_PATTERN = /^(?:url|from|to|href|pathname|location|endpoint|filename)$/i;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const HEX_ID_PATTERN = /^[0-9a-f]{24}$/i;
const ORDER_NUMBER_SEGMENT = /^ORD-\d{4}-\d+$/i;
const NUMERIC_ID_PATTERN = /^\d+$/;
const LONG_OPAQUE_ID_PATTERN = /^(?:[A-Za-z0-9_-]{16,}|[a-z]+-[a-z0-9]+-[a-z0-9-]+)$/i;

const JWT_PATTERN = /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\b/g;
const BEARER_PATTERN = /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/gi;
const EMAIL_PATTERN = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi;
const ORDER_NUMBER_TEXT_PATTERN = /\bORD-\d{4}-\d+\b/gi;
const PHONE_TEXT_PATTERN = /(?:\+?\d[\d\s\-()]{8,16}\d|[٠-٩۰-۹]{10,15})/g;
const INLINE_SECRET_PATTERN =
  /\b(password|passwd|pwd|token|access_?token|refresh_?token|authorization|cookie|secret|api_?key|otp|verification_?code|code)\s*([:=])\s*([^\s,;'"&]+)/gi;
const NAMED_PERSON_PATTERN =
  /\b(student|teacher|user|actor|admin)\s*(?:name)?\s*[:=]\s*([A-Za-z\u0600-\u06FF]+(?:\s+[A-Za-z\u0600-\u06FF]+){0,3})/gi;
const INLINE_URL_PATTERN = /https?:\/\/[^\s"'<>]+/gi;

function normalizePathSegment(segment: string): string {
  if (!segment) return "";
  if (STATIC_ROUTE_SEGMENTS.has(segment.toLowerCase())) return segment;
  if (ORDER_NUMBER_SEGMENT.test(segment)) return ":orderNumber";
  if (segment.includes("@")) return ":redacted";
  if (
    UUID_PATTERN.test(segment) ||
    HEX_ID_PATTERN.test(segment) ||
    NUMERIC_ID_PATTERN.test(segment) ||
    LONG_OPAQUE_ID_PATTERN.test(segment)
  ) {
    return ":id";
  }
  return segment;
}

/** Strips origin, query strings, fragments, and dynamic entity identifiers from a URL. */
function sanitizeUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed, "https://portal.invalid");
    const segments = parsed.pathname.split("/").map(normalizePathSegment);
    return segments.join("/") || "/";
  } catch {
    const withoutQuery = trimmed.split(/[?#]/)[0] ?? "";
    return withoutQuery.split("/").map(normalizePathSegment).join("/") || "/";
  }
}

/** Redacts tokens, emails, phones, order numbers, OTPs, inline secrets, person labels, and query strings. */
function scrubText(value: string): string {
  return value
    .replace(INLINE_URL_PATTERN, (match) => sanitizeUrl(match))
    .replace(BEARER_PATTERN, `Bearer ${REDACTED}`)
    .replace(JWT_PATTERN, REDACTED)
    .replace(EMAIL_PATTERN, REDACTED)
    .replace(ORDER_NUMBER_TEXT_PATTERN, REDACTED)
    .replace(INLINE_SECRET_PATTERN, `$1$2${REDACTED}`)
    .replace(NAMED_PERSON_PATTERN, `$1: ${REDACTED}`)
    .replace(PHONE_TEXT_PATTERN, REDACTED);
}

function isSensitiveKey(key: string): boolean {
  return SENSITIVE_KEY_PATTERN.test(key.trim());
}

function scrubRecord(
  source: Record<string, unknown>,
  depth: number,
  seen: WeakSet<object>,
): Record<string, unknown> {
  const clean: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(source)) {
    if (isSensitiveKey(key)) continue;
    if (typeof val === "string" && URL_KEY_PATTERN.test(key)) {
      clean[key] = sanitizeUrl(val);
      continue;
    }
    clean[key] = scrubValue(val, depth + 1, seen);
  }
  return clean;
}

function scrubValue(value: unknown, depth = 0, seen = new WeakSet<object>()): unknown {
  if (typeof value === "string") return scrubText(value);
  if (value === null || typeof value !== "object") return value;
  if (depth >= MAX_SCRUB_DEPTH || seen.has(value)) return REDACTED;
  seen.add(value);
  if (Array.isArray(value)) {
    return value.map((item) => scrubValue(item, depth + 1, seen));
  }
  return scrubRecord(value as Record<string, unknown>, depth, seen);
}

function scrubHeaders(headers: Record<string, string> | undefined): Record<string, string> {
  if (!headers) return {};
  const clean: Record<string, string> = {};
  for (const [key, val] of Object.entries(headers)) {
    if (isSensitiveKey(key)) continue;
    clean[key] = scrubText(val);
  }
  return clean;
}

function scrubRequest(
  request: NonNullable<ErrorEvent["request"]>,
): NonNullable<ErrorEvent["request"]> {
  const clean: NonNullable<ErrorEvent["request"]> = {};
  if (typeof request.method === "string") clean.method = request.method;
  if (typeof request.url === "string") clean.url = sanitizeUrl(request.url);
  const headers = scrubHeaders(request.headers);
  if (Object.keys(headers).length > 0) clean.headers = headers;
  return clean;
}

function scrubExceptions(
  exception: NonNullable<ErrorEvent["exception"]>,
): NonNullable<ErrorEvent["exception"]> {
  if (!exception.values) return exception;
  return {
    ...exception,
    values: exception.values.map((item) => ({
      ...item,
      ...(typeof item.value === "string" ? { value: scrubText(item.value) } : {}),
      ...(item.stacktrace?.frames
        ? {
            stacktrace: {
              ...item.stacktrace,
              frames: item.stacktrace.frames.map((frame) => {
                const { vars: _omitted, ...rest } = frame;
                void _omitted;
                return {
                  ...rest,
                  ...(typeof rest.filename === "string"
                    ? { filename: sanitizeUrl(rest.filename) }
                    : {}),
                };
              }),
            },
          }
        : {}),
    })),
  };
}

/** Strips request bodies, cookies, auth headers, PII, and query strings from Sentry breadcrumbs. */
export function scrubBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb | null {
  if (breadcrumb.category === "ui.input") return null;
  const clean: Breadcrumb = { ...breadcrumb };
  if (typeof clean.message === "string") clean.message = scrubText(clean.message);
  if (clean.data && typeof clean.data === "object") {
    const scrubbedData = scrubRecord(clean.data, 0, new WeakSet<object>());
    if (Object.keys(scrubbedData).length > 0) {
      clean.data = scrubbedData;
    } else {
      delete clean.data;
    }
  }
  return clean;
}

function scrubTags(tags: NonNullable<ErrorEvent["tags"]>): NonNullable<ErrorEvent["tags"]> {
  const clean: NonNullable<ErrorEvent["tags"]> = {};
  for (const [key, val] of Object.entries(tags)) {
    if (isSensitiveKey(key)) continue;
    clean[key] = typeof val === "string" ? scrubText(val) : val;
  }
  return clean;
}

/** Strict Sentry beforeSend scrubber that strips user identity, request bodies, auth secrets, PII, and query strings. */
export function scrubEvent(event: ErrorEvent): ErrorEvent {
  const clean: ErrorEvent = { ...event };
  delete clean.user;

  if (typeof clean.message === "string") clean.message = scrubText(clean.message);
  if (typeof clean.transaction === "string") clean.transaction = sanitizeUrl(clean.transaction);
  if (clean.request) clean.request = scrubRequest(clean.request);
  if (clean.exception) clean.exception = scrubExceptions(clean.exception);
  if (clean.tags) clean.tags = scrubTags(clean.tags);
  if (clean.extra) {
    clean.extra = scrubRecord(clean.extra, 0, new WeakSet<object>());
  }
  if (clean.contexts) {
    clean.contexts = scrubRecord(clean.contexts, 0, new WeakSet<object>()) as NonNullable<
      ErrorEvent["contexts"]
    >;
  }
  if (clean.breadcrumbs) {
    clean.breadcrumbs = clean.breadcrumbs
      .map((item) => scrubBreadcrumb(item))
      .filter((item): item is Breadcrumb => item !== null);
  }
  return clean;
}
