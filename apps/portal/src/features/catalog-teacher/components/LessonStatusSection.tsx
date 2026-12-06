import { useTranslation } from "react-i18next";
import { Alert, Button, StickyBottomBar, SurfacePanel } from "@noldg/ui";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";

interface LessonStatusSectionProps {
  isReady: boolean;
  busy: boolean;
  canSaveDraft: boolean;
  onSaveDraft: () => void;
  onPublish: () => void;
}

/** Renders readiness feedback and lesson save or publish actions (sticky bottom bar on mobile). */
export function LessonStatusSection({
  isReady,
  busy,
  canSaveDraft,
  onSaveDraft,
  onPublish,
}: LessonStatusSectionProps) {
  const { t } = useTranslation("catalog");
  const layoutMode = useLayoutMode();

  const actions = (
    <div className="flex flex-wrap gap-3">
      <Button
        className={layoutMode === "mobile" ? "flex-1 shadow-none" : "shadow-none"}
        disabled={busy || !canSaveDraft}
        loading={busy}
        onClick={onSaveDraft}
        size={layoutMode === "mobile" ? "lg" : "md"}
        type="button"
        variant="secondary"
      >
        {t("saveDraft")}
      </Button>
      <Button
        className={layoutMode === "mobile" ? "flex-1 shadow-none" : ""}
        disabled={busy || !isReady}
        loading={busy}
        onClick={onPublish}
        size={layoutMode === "mobile" ? "lg" : "md"}
        type="button"
      >
        {t("publishLesson")}
      </Button>
    </div>
  );

  if (layoutMode === "mobile") {
    return (
      <section className="space-y-3">
        {!isReady ? <Alert tone="info">{t("publishNeedsReadyVideo")}</Alert> : null}
        <StickyBottomBar>{actions}</StickyBottomBar>
      </section>
    );
  }

  return (
    <SurfacePanel className="space-y-3">
      {!isReady ? <Alert tone="info">{t("publishNeedsReadyVideo")}</Alert> : null}
      {actions}
    </SurfacePanel>
  );
}
