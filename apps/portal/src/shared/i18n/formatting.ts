import i18next from "i18next";

const ARABIC_LOCALE = "ar-EG-u-nu-arab";
const ENGLISH_LOCALE = "en-EG-u-nu-latn";
const EGP_CURRENCY = "EGP";
const BYTES_PER_KILOBYTE = 1024;

/** Resolves the digit-consistent Intl locale: Arabic-Indic digits in Arabic, Latin digits in English. */
export function resolveDigitLocale(language?: string): string {
  const active = language ?? i18next.language;
  return active?.startsWith("ar") ? ARABIC_LOCALE : ENGLISH_LOCALE;
}

/** Formats a number in the active language's numeral style (Arabic-Indic for Arabic, Latin for English). */
export function formatNumber(value: number): string {
  return new Intl.NumberFormat(resolveDigitLocale(), { maximumFractionDigits: 2 }).format(value);
}

/** Selects a formatting locale from the active translation language. */
export function getFormattingLocale(language: string | undefined): string {
  return language?.startsWith("ar") ? ARABIC_LOCALE : ENGLISH_LOCALE;
}

/** Formats a server-supplied integer or decimal amount as Egyptian pounds in the active numeral style. */
export function formatMoney(value: number | string): string {
  return new Intl.NumberFormat(resolveDigitLocale(), {
    style: "currency",
    currency: EGP_CURRENCY,
    maximumFractionDigits: 2,
  }).format(Number(value));
}

/** Formats a file size with localized grouping and a binary megabyte unit. */
export function formatFileSize(bytes: number): string {
  const megabytes = bytes / (BYTES_PER_KILOBYTE * BYTES_PER_KILOBYTE);
  return `${formatNumber(megabytes)} MB`;
}
