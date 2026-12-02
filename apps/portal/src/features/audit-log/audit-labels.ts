import type { i18n as I18nInstance } from "i18next";

type FallbackTranslator = (key: string, options: { defaultValue: string }) => string;

export interface AuditChangeRow {
  key: string;
  label: string;
  beforeText: string | null;
  afterText: string | null;
}

function getAuditTranslator(i18n: I18nInstance): FallbackTranslator {
  return i18n.getFixedT(i18n.language, "auditLog") as unknown as FallbackTranslator;
}

/** Translates a technical audit action code (dot or underscore) into a clear user-facing label. */
export function formatAuditAction(i18n: I18nInstance, action: string): string {
  const normalized = action.replaceAll(".", "_");
  return getAuditTranslator(i18n)(`actions.${normalized}`, { defaultValue: action });
}

/** Translates an audit entity type into a clear user-facing label. */
export function formatAuditEntityType(i18n: I18nInstance, entityType: string): string {
  return getAuditTranslator(i18n)(`entities.${entityType}`, { defaultValue: entityType });
}

function asRecord(value: unknown): Record<string, unknown> {
  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    return value as Record<string, unknown>;
  }
  return {};
}

function formatScalarValue(translate: FallbackTranslator, value: unknown): string | null {
  if (value === null || value === undefined || value === "") return null;
  if (typeof value === "boolean") {
    return translate(`values.${String(value)}`, { defaultValue: String(value) });
  }
  if (typeof value === "number") return String(value);
  if (typeof value === "string") {
    return translate(`values.${value}`, { defaultValue: value });
  }
  return JSON.stringify(value);
}

/** Builds clear human-readable rows summarizing every changed field in an audit detail snapshot. */
export function buildAuditChangeRows(
  i18n: I18nInstance,
  before: unknown,
  after: unknown,
): AuditChangeRow[] {
  const translate = getAuditTranslator(i18n);
  const beforeObj = asRecord(before);
  const afterObj = asRecord(after);
  const keys = [...new Set([...Object.keys(beforeObj), ...Object.keys(afterObj)])];
  return keys.flatMap((key) => {
    const beforeText = formatScalarValue(translate, beforeObj[key]);
    const afterText = formatScalarValue(translate, afterObj[key]);
    if (beforeText === null && afterText === null) return [];
    return [
      {
        key,
        label: translate(`fields.${key}`, { defaultValue: key }),
        beforeText,
        afterText,
      },
    ];
  });
}
