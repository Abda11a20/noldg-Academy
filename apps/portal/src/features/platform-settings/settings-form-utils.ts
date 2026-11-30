import type { PlatformSettings, PlatformSettingsPatch } from "@noldg/api/contracts/settings-audit";

export interface SettingsDraft {
  platformCommissionPercent: string;
  maxDevicesPerStudent: string;
  orderExpiryHours: string;
  videoRetentionDays: string;
  quizUnlockPercent: string;
  maxOpenOrdersPerStudent: string;
  supportWhatsappNumber: string;
  transferInstructionsAr: string;
  transferInstructionsEn: string;
}

export type SettingsFieldKey = keyof SettingsDraft;
export type SettingsFieldErrors = Partial<Record<SettingsFieldKey, string>>;

/** Converts a server PlatformSettings record into editable string form state. */
export function toSettingsDraft(settings: PlatformSettings): SettingsDraft {
  return {
    platformCommissionPercent: String(settings.platformCommissionPercent),
    maxDevicesPerStudent: String(settings.maxDevicesPerStudent),
    orderExpiryHours: String(settings.orderExpiryHours),
    videoRetentionDays: String(settings.videoRetentionDays),
    quizUnlockPercent: String(settings.quizUnlockPercent),
    maxOpenOrdersPerStudent: String(settings.maxOpenOrdersPerStudent),
    supportWhatsappNumber: settings.supportWhatsappNumber,
    transferInstructionsAr: settings.transferInstructions.ar,
    transferInstructionsEn: settings.transferInstructions.en,
  };
}

/** Returns whether any field in the draft differs from the server baseline. */
export function isSettingsDraftDirty(baseline: SettingsDraft, draft: SettingsDraft): boolean {
  return (Object.keys(baseline) as SettingsFieldKey[]).some((key) => baseline[key] !== draft[key]);
}

function isIntInRange(raw: string, min: number, max: number): boolean {
  if (!/^\d+$/.test(raw.trim())) return false;
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed >= min && parsed <= max;
}

function isCommissionValid(raw: string): boolean {
  if (!/^\d+(\.\d{1,2})?$/.test(raw.trim())) return false;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed >= 0 && parsed <= 100;
}

const INT_RULES: ReadonlyArray<{
  key: SettingsFieldKey;
  min: number;
  max: number;
  messageKey: string;
}> = [
  { key: "maxDevicesPerStudent", min: 1, max: 5, messageKey: "maxDevicesRange" },
  { key: "orderExpiryHours", min: 1, max: 168, messageKey: "orderExpiryRange" },
  { key: "maxOpenOrdersPerStudent", min: 1, max: 10, messageKey: "maxOpenOrdersRange" },
  { key: "videoRetentionDays", min: 1, max: 365, messageKey: "videoRetentionRange" },
  { key: "quizUnlockPercent", min: 1, max: 100, messageKey: "quizUnlockRange" },
];

/** Validates all platform settings fields against product range constraints. */
export function validateSettingsDraft(
  draft: SettingsDraft,
  messages: Record<string, string>,
): SettingsFieldErrors {
  const errors: SettingsFieldErrors = {};
  if (!isCommissionValid(draft.platformCommissionPercent)) {
    errors.platformCommissionPercent = messages.commissionRange ?? "Invalid";
  }
  for (const rule of INT_RULES) {
    if (!isIntInRange(draft[rule.key], rule.min, rule.max)) {
      errors[rule.key] = messages[rule.messageKey] ?? "Invalid";
    }
  }
  const requiredMessage = messages.required ?? "Required";
  if (draft.supportWhatsappNumber.trim().length < 4) errors.supportWhatsappNumber = requiredMessage;
  if (!draft.transferInstructionsAr.trim()) errors.transferInstructionsAr = requiredMessage;
  if (!draft.transferInstructionsEn.trim()) errors.transferInstructionsEn = requiredMessage;
  return errors;
}

/** Builds a minimal typed PATCH payload containing only changed fields. */
export function buildSettingsPatch(
  baseline: SettingsDraft,
  draft: SettingsDraft,
): PlatformSettingsPatch {
  const patch: PlatformSettingsPatch = {};
  if (draft.platformCommissionPercent !== baseline.platformCommissionPercent) {
    patch.platformCommissionPercent = Number(draft.platformCommissionPercent);
  }
  if (draft.maxDevicesPerStudent !== baseline.maxDevicesPerStudent) {
    patch.maxDevicesPerStudent = Number(draft.maxDevicesPerStudent);
  }
  if (draft.orderExpiryHours !== baseline.orderExpiryHours) {
    patch.orderExpiryHours = Number(draft.orderExpiryHours);
  }
  if (draft.videoRetentionDays !== baseline.videoRetentionDays) {
    patch.videoRetentionDays = Number(draft.videoRetentionDays);
  }
  if (draft.quizUnlockPercent !== baseline.quizUnlockPercent) {
    patch.quizUnlockPercent = Number(draft.quizUnlockPercent);
  }
  if (draft.maxOpenOrdersPerStudent !== baseline.maxOpenOrdersPerStudent) {
    patch.maxOpenOrdersPerStudent = Number(draft.maxOpenOrdersPerStudent);
  }
  if (draft.supportWhatsappNumber.trim() !== baseline.supportWhatsappNumber.trim()) {
    patch.supportWhatsappNumber = draft.supportWhatsappNumber.trim();
  }
  if (
    draft.transferInstructionsAr.trim() !== baseline.transferInstructionsAr.trim() ||
    draft.transferInstructionsEn.trim() !== baseline.transferInstructionsEn.trim()
  ) {
    patch.transferInstructions = {
      ar: draft.transferInstructionsAr.trim(),
      en: draft.transferInstructionsEn.trim(),
    };
  }
  return patch;
}

/** Extracts field-level error messages from a server SETTINGS_INVALID error details object. */
export function mapServerSettingsErrors(details: unknown): SettingsFieldErrors {
  if (!details || typeof details !== "object") return {};
  const record = details as Record<string, unknown>;
  const fieldsSource =
    record.fields && typeof record.fields === "object"
      ? (record.fields as Record<string, unknown>)
      : record;
  const result: SettingsFieldErrors = {};
  const mapKey: Record<string, SettingsFieldKey> = {
    platformCommissionPercent: "platformCommissionPercent",
    maxDevicesPerStudent: "maxDevicesPerStudent",
    orderExpiryHours: "orderExpiryHours",
    videoRetentionDays: "videoRetentionDays",
    quizUnlockPercent: "quizUnlockPercent",
    maxOpenOrdersPerStudent: "maxOpenOrdersPerStudent",
    supportWhatsappNumber: "supportWhatsappNumber",
    "transferInstructions.ar": "transferInstructionsAr",
    "transferInstructions.en": "transferInstructionsEn",
  };
  for (const [key, value] of Object.entries(fieldsSource)) {
    const mapped = mapKey[key];
    if (mapped && typeof value === "string" && value.length > 0) {
      result[mapped] = value;
    }
  }
  return result;
}
