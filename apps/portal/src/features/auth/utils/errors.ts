import { AppError } from "@noldg/api/errors";
import { AUTH_ERROR_CODES } from "@noldg/api/constants/auth";
import type { FieldPath, UseFormSetError, FieldValues } from "react-hook-form";

const AUTH_ERROR_CODE_SET: ReadonlySet<string> = new Set(AUTH_ERROR_CODES);
const FORM_FIELD_NAMES = [
  "name",
  "phone",
  "parentPhone",
  "password",
  "trackId",
  "bio",
  "offerings",
  "code",
  "acceptTerms",
] as const;

function readFieldEntryPath(entry: unknown): string {
  if (!entry || typeof entry !== "object" || !("path" in entry)) return "";
  return String((entry as { path: unknown }).path).split(".")[0] ?? "";
}

function collectNestedFields(details: object, found: Set<string>): void {
  const fields = (details as { fields?: unknown }).fields;
  if (!Array.isArray(fields)) return;
  for (const entry of fields) {
    const path = readFieldEntryPath(entry);
    if (path) found.add(path);
  }
}

/** Extracts top-level field names from flat validation maps or backend Joi `fields` arrays. */
export function extractServerFieldNames(details: unknown): ReadonlySet<string> {
  const found = new Set<string>();
  if (!details || typeof details !== "object") return found;
  for (const key of Object.keys(details)) {
    if (key !== "fields" && key !== "legacyMessage") found.add(key);
  }
  collectNestedFields(details, found);
  return found;
}

/** Returns a translation key for normalized auth errors without exposing server messages. @param error Error received by the operation. */
export function authErrorKey(error: unknown): string {
  if (!(error instanceof AppError)) return "errors:requestFailed";
  if (AUTH_ERROR_CODE_SET.has(error.code)) return `errors:auth.${error.code}`;
  return error.message_key.startsWith("auth:") ? error.message_key : "errors:requestFailed";
}

/** Applies safe generic field messages for recognized server field names (flat map or Joi `fields` array). */
export function applyValidationFieldErrors<TValues extends FieldValues>(
  error: unknown,
  setError: UseFormSetError<TValues> | undefined,
): void {
  if (!setError || !(error instanceof AppError) || error.code !== "VALIDATION_ERROR") return;
  const reported = extractServerFieldNames(error.details);
  FORM_FIELD_NAMES.forEach((name) => {
    if (reported.has(name)) {
      setError(name as FieldPath<TValues>, { type: "server", message: "errors:fieldInvalid" });
    }
  });
}
