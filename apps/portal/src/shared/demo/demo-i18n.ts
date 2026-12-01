import i18n from "../i18n";
import arDemo from "../i18n/locales/ar/demo.json";
import enDemo from "../i18n/locales/en/demo.json";

let registered = false;

/** Registers demo-only i18n bundles lazily so demo copy never ships in production builds. */
export function ensureDemoTranslations(): void {
  if (registered) return;
  i18n.addResourceBundle("ar", "demo", arDemo, true, true);
  i18n.addResourceBundle("en", "demo", enDemo, true, true);
  registered = true;
}
