import { useTranslation } from "react-i18next";
import { Alert, Button } from "@noldg/ui";
import type { AttemptSessionNotice, AttemptSessionPhase } from "../hooks/attempt-session-helpers";

export interface AttemptNoticesProps {
  phase: AttemptSessionPhase;
  notice: AttemptSessionNotice;
  tabLeaves: number;
  maxTabLeaves?: number;
  onRetrySave: () => void;
}

/** Renders calm, non-intrusive student banners for offline queueing, conflict sync, and tab leaves.
 * @param props Current attempt phase, latest notice, tab-leave counters, and retry handler.
 */
export function AttemptNotices({
  phase,
  notice,
  tabLeaves,
  maxTabLeaves,
  onRetrySave,
}: AttemptNoticesProps) {
  const { t } = useTranslation("studentAssessments");

  return (
    <div className="flex flex-col gap-3">
      {phase === "offline" ? (
        <Alert
          action={
            <Button onClick={onRetrySave} size="sm" variant="secondary">
              {t("attempt.notices.retrySave")}
            </Button>
          }
          title={t("attempt.notices.offlineTitle")}
          tone="warning"
        >
          {t("attempt.notices.offlineBody")}
        </Alert>
      ) : null}
      {notice === "conflict_reconciled" ? (
        <Alert title={t("attempt.notices.conflictTitle")} tone="info">
          {t("attempt.notices.conflictBody")}
        </Alert>
      ) : null}
      {notice === "tab_leave_recorded" ? (
        <Alert title={t("attempt.notices.tabLeaveTitle")} tone="warning">
          {maxTabLeaves !== undefined
            ? t("attempt.notices.tabLeaveBodyWithLimit", { count: tabLeaves, max: maxTabLeaves })
            : t("attempt.notices.tabLeaveBody", { count: tabLeaves })}
        </Alert>
      ) : null}
    </div>
  );
}
