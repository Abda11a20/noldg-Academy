import { Badge } from "../feedback/Badge";
import { Icon } from "../icon/Icon";

export type SaveIndicatorStatus = "saved" | "saving" | "retrying" | "offline";

export interface SaveIndicatorProps {
  status: SaveIndicatorStatus;
  label: string;
}

const tones: Record<SaveIndicatorStatus, "success" | "info" | "warning" | "danger"> = {
  saved: "success",
  saving: "info",
  retrying: "warning",
  offline: "danger",
};

const icons: Record<SaveIndicatorStatus, "check" | "loader" | "alert"> = {
  saved: "check",
  saving: "loader",
  retrying: "alert",
  offline: "alert",
};

/** Announces attempt autosave and connectivity status politely to screen readers.
 * @param props Current save state and localized status label.
 */
export function SaveIndicator({ status, label }: SaveIndicatorProps) {
  return (
    <div aria-live="polite" className="inline-flex items-center" role="status">
      <Badge className="gap-1.5" data-save-status={status} size="sm" tone={tones[status]}>
        <Icon color="current" name={icons[status]} size="sm" />
        <span>{label}</span>
      </Badge>
    </div>
  );
}
