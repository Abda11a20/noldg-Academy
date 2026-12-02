import { useTranslation } from "react-i18next";
import { Badge, Button, Link, Text } from "@noldg/ui";
import type { NotificationItem } from "@noldg/api/contracts/notifications";
import type { PortalRole } from "../../../shared/auth/auth-store";
import { formatCairoTime } from "../../../shared/time/time";
import { resolveNotificationDeepLink } from "../utils/deep-link";
import { formatNotificationText } from "../utils/format-notification";

export interface NotificationItemRowProps {
  item: NotificationItem;
  userRole: PortalRole;
  compact?: boolean;
  marking?: boolean;
  onMarkRead?: (notificationId: string) => void;
  onNavigate?: () => void;
}

function NotificationRowTitle({
  title,
  targetRoute,
  compact,
  onOpen,
}: {
  title: string;
  targetRoute: string | null;
  compact: boolean;
  onOpen: () => void;
}) {
  if (targetRoute) {
    return (
      <Link
        className="font-display text-base font-bold no-underline hover:text-link"
        onClick={onOpen}
        to={targetRoute}
        tone="inherit"
      >
        {title}
      </Link>
    );
  }
  return (
    <Text className="font-display font-bold text-foreground" size={compact ? "sm" : "md"}>
      {title}
    </Text>
  );
}

/** Renders a single editorial hairline notification row with accent unread rule. */
export function NotificationItemRow({
  item,
  userRole,
  compact = false,
  marking = false,
  onMarkRead,
  onNavigate,
}: NotificationItemRowProps) {
  const { t, i18n } = useTranslation("notifications");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const { title, body } = formatNotificationText(item, t);
  const targetRoute = resolveNotificationDeepLink(userRole, item);
  const isUnread = item.readAt === null;
  const showMarkButton = !compact && isUnread && Boolean(onMarkRead);

  const handleOpen = () => {
    if (isUnread) onMarkRead?.(item.id);
    onNavigate?.();
  };

  return (
    <div
      className={`border-b border-border py-4 transition-colors ${isUnread ? "border-s-[3px] border-s-accent bg-surface-muted/45 ps-4" : ""}`.trim()}
    >
      <div className="space-y-1.5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <NotificationRowTitle
              compact={compact}
              onOpen={handleOpen}
              targetRoute={targetRoute}
              title={title}
            />
          </div>
          {isUnread ? (
            <Badge size="sm" tone="warning">
              {t("unreadBadge")}
            </Badge>
          ) : null}
        </div>
        <Text size="sm" tone="muted">
          {body}
        </Text>
        <div className="flex items-center justify-between gap-2 pt-1">
          <Text size="sm" tone="muted">
            {formatCairoTime(item.createdAt, locale)}
          </Text>
          {showMarkButton ? (
            <Button
              disabled={marking}
              onClick={() => onMarkRead?.(item.id)}
              size="sm"
              variant="ghost"
            >
              {t("markRead")}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
