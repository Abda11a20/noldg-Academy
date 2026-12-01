import { useTranslation } from "react-i18next";
import { ensureDemoTranslations } from "./demo-i18n";
import { DEMO_MARKERS } from "./demo-markers";

ensureDemoTranslations();

/** Persistent top banner displayed on every screen in demo builds only. */
export function DemoBanner() {
  const { t } = useTranslation("demo");
  return (
    <aside
      aria-label={t("banner.regionLabel")}
      className="border-b border-warning bg-warning-soft px-4 py-2 text-center text-sm font-semibold text-warning"
      data-demo-marker={DEMO_MARKERS.banner}
    >
      <p role="status">{t("banner.label")}</p>
    </aside>
  );
}
