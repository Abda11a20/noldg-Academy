import type { i18n as I18nInstance } from "i18next";

type FallbackTranslator = (key: string, options: { defaultValue: string }) => string;

/** Translates a technical audit action code (dot or underscore) into a clear user-facing label. */
export function formatAuditAction(i18n: I18nInstance, action: string): string {
  const translate = i18n.getFixedT(i18n.language, "auditLog") as unknown as FallbackTranslator;
  const normalized = action.replaceAll(".", "_");
  return translate(`actions.${normalized}`, { defaultValue: action });
}

/** Translates an audit entity type into a clear user-facing label. */
export function formatAuditEntityType(i18n: I18nInstance, entityType: string): string {
  const translate = i18n.getFixedT(i18n.language, "auditLog") as unknown as FallbackTranslator;
  return translate(`entities.${entityType}`, { defaultValue: entityType });
}
