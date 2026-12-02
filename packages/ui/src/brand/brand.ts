/** Brand identity configuration shared by the portal and UI package. */
export const brand = {
  name: { ar: "نولدج", en: "Noldg Academy" },
  ownerConfirmation: "Provisional brand name: نولدج / Noldg Academy",
  logoAsset: "wordmark",
  supportedLanguages: ["ar", "en"] as const,
  defaultLanguage: "ar" as const,
} as const;

export type SupportedLanguage = (typeof brand.supportedLanguages)[number];
