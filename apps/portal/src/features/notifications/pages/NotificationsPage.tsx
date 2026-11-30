import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Alert, Button, Container, Heading, Stack, Text } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import {
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
  useNotificationsListQuery,
} from "../hooks/useNotificationsQuery";
import {
  NOTIFICATIONS_PAGE_SIZE,
  NotificationsBody,
  NotificationsFiltersCard,
} from "../components/NotificationsListView";

function readPositivePage(raw: string | null): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function readNotificationParams(searchParams: URLSearchParams) {
  const unreadOnly = searchParams.get("unread") === "true";
  const typeParam = searchParams.get("type") ?? "";
  const page = readPositivePage(searchParams.get("page"));
  return {
    unreadOnly,
    typeParam,
    page,
    hasFilters: unreadOnly || Boolean(typeParam),
    query: {
      page,
      limit: NOTIFICATIONS_PAGE_SIZE,
      ...(unreadOnly ? { unread: true } : {}),
      ...(typeParam ? { type: typeParam } : {}),
    },
  };
}

function applySearchParamUpdates(
  current: URLSearchParams,
  updates: Record<string, string | null>,
): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(updates)) {
    if (!value) next.delete(key);
    else next.set(key, value);
  }
  return next;
}

/** Shared notifications center page for student, teacher, and admin portals. */
export function NotificationsPage() {
  const { t, i18n } = useTranslation("notifications");
  const { user } = useAuthSnapshot();
  const [searchParams, setSearchParams] = useSearchParams();
  const filters = readNotificationParams(searchParams);
  const query = useNotificationsListQuery(filters.query);
  const markRead = useMarkNotificationReadMutation();
  const markAllRead = useMarkAllNotificationsReadMutation();
  const updateParams = (updates: Record<string, string | null>) =>
    setSearchParams(applySearchParamUpdates(searchParams, updates), { replace: true });
  const data = query.data ?? { items: [], total: 0, unreadCount: 0 };

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <Stack spacing="sm">
            <Heading level={1}>{t("title")}</Heading>
            <Text tone="muted">{t("subtitle")}</Text>
          </Stack>
          {data.unreadCount > 0 ? (
            <Button
              loading={markAllRead.isPending}
              onClick={() => markAllRead.mutate()}
              variant="secondary"
            >
              {t("markAllRead")}
            </Button>
          ) : null}
        </div>
        {!capabilities.notificationsSse ? <Alert tone="info">{t("pollingNotice")}</Alert> : null}
        <NotificationsFiltersCard
          hasFilters={filters.hasFilters}
          onUpdate={updateParams}
          typeParam={filters.typeParam}
          unreadOnly={filters.unreadOnly}
        />
        <NotificationsBody
          error={query.error}
          hasFilters={filters.hasFilters}
          isError={query.isError}
          isLoading={query.isLoading}
          items={data.items}
          locale={i18n.language.startsWith("ar") ? "ar-EG" : "en-EG"}
          marking={markRead.isPending}
          onMarkRead={(id) => markRead.mutate(id)}
          onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
          onResetFilters={() => updateParams({ unread: null, type: null, page: null })}
          onRetry={() => void query.refetch()}
          page={filters.page}
          total={data.total}
          userRole={user?.role ?? "student"}
        />
      </Stack>
    </Container>
  );
}
