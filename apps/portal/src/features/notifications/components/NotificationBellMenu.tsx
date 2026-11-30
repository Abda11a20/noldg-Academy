import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  Divider,
  Heading,
  Link,
  NotificationBell,
  Popover,
  Skeleton,
  Stack,
  Text,
} from "@noldg/ui";
import type { PortalRole } from "../../../shared/auth/auth-store";
import { getNotificationsPathForRole } from "../../../shared/navigation/routes";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationPreviewQuery,
} from "../hooks/useNotificationsQuery";
import { useNotificationsStream } from "../hooks/useNotificationsStream";
import { NotificationItemRow } from "./NotificationItemRow";

export interface NotificationBellMenuProps {
  userRole: PortalRole;
}

/** Renders the topbar notification bell, live SSE/polling subscription, and latest-5 popover. */
export function NotificationBellMenu({ userRole }: NotificationBellMenuProps) {
  const { t } = useTranslation("notifications");
  const [open, setOpen] = useState(false);
  const { announcement } = useNotificationsStream();
  const preview = useNotificationPreviewQuery(true);
  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();

  const unreadCount = preview.data?.unreadCount ?? 0;
  const items = preview.data?.items ?? [];
  const bellLabel = unreadCount > 0 ? t("bellUnreadLabel", { count: unreadCount }) : t("bellLabel");
  const notificationsPath = getNotificationsPathForRole(userRole);

  return (
    <Popover
      contentLabel={t("popoverLabel")}
      onOpenChange={setOpen}
      open={open}
      trigger={
        <NotificationBell announcement={announcement} count={unreadCount} label={bellLabel} />
      }
    >
      <Stack spacing="md">
        <div className="flex items-center justify-between gap-2">
          <Heading level={2} size="sm">
            {t("title")}
          </Heading>
          {unreadCount > 0 ? (
            <Button
              loading={markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
              size="sm"
              variant="ghost"
            >
              {t("markAllRead")}
            </Button>
          ) : null}
        </div>
        <Divider />
        {preview.isLoading ? (
          <Stack spacing="sm">
            <Skeleton height="lg" />
            <Skeleton height="lg" />
          </Stack>
        ) : items.length === 0 ? (
          <Text size="sm" tone="muted">
            {t("states.emptyTitle")}
          </Text>
        ) : (
          <Stack spacing="sm">
            {items.map((item) => (
              <NotificationItemRow
                compact
                item={item}
                key={item.id}
                onMarkRead={(id) => markRead.mutate(id)}
                onNavigate={() => setOpen(false)}
                userRole={userRole}
              />
            ))}
          </Stack>
        )}
        <Divider />
        <Link
          className="text-center text-sm font-medium"
          onClick={() => setOpen(false)}
          to={notificationsPath}
        >
          {t("seeAll")}
        </Link>
      </Stack>
    </Popover>
  );
}
