function isPlainObject(value: unknown): value is Record<string, unknown> {
  if (typeof value !== "object" || value === null) return false;
  const proto = Object.getPrototypeOf(value) as unknown;
  return proto === Object.prototype || proto === null;
}

/** Recursively mirrors legacy `_id` strings onto `id` without mutating or dropping `_id`.
 * @param value Parsed JSON payload or nested record returned by the current backend serializer.
 */
export function normalizeLegacyIds<T>(value: T): T {
  if (Array.isArray(value)) return value.map((item) => normalizeLegacyIds(item)) as T;
  if (!isPlainObject(value)) return value;
  const normalized: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value)) {
    normalized[key] = normalizeLegacyIds(entry);
  }
  if (typeof normalized._id === "string" && normalized._id.length > 0 && !("id" in normalized)) {
    normalized.id = normalized._id;
  }
  return normalized as T;
}
