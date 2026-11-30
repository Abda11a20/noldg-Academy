import { useTranslation } from "react-i18next";
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  Heading,
  Pagination,
  Select,
  Skeleton,
  Stack,
} from "@noldg/ui";
import {
  KNOWN_NOTIFICATION_TYPES,
  type NotificationItem,
} from "@noldg/api/contracts/notifications";
import { AppError } from "@noldg/api/errors";
import type { PortalRole } from "../../../shared/auth/auth-store";
import { NOTIFICATION_LOCALE_KEYS } from "../utils/format-notification";
import { groupNotificationsByCairoDay } from "../utils/group-by-day";
import { NotificationItemRow } from "./NotificationItemRow";

export const NOTIFICATIONS_PAGE_SIZE = 20;

export interface NotificationsFiltersProps {
  unreadOnly: boolean;
  typeParam: string;
  hasFilters: boolean;
  onUpdate: (updates: Record<string, string | null>) => void;
}

/** Renders URL-backed unread and type filters for the notifications center. */
export function NotificationsFiltersCard({
  unreadOnly,
  typeParam,
  hasFilters,
  onUpdate,
}: NotificationsFiltersProps) {
  const { t } = useTranslation("notifications");
  const statusOptions = [
    { value: "all", label: t("filters.all") },
    { value: "unread", label: t("filters.unreadOnly") },
  ];
  const typeOptions = [
    { value: "all", label: t("filters.allTypes") },
    ...KNOWN_NOTIFICATION_TYPES.map((type) => ({
      value: type,
      label: t(`typeLabels.${NOTIFICATION_LOCALE_KEYS[type]}`),
    })),
  ];

  return (
    <Card>
      <CardBody>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Select
            id="notifications-status-filter"
            label={t("filters.statusLabel")}
            onValueChange={(value) =>
              onUpdate({ unread: value === "unread" ? "true" : null, page: null })
            }
            options={statusOptions}
            placeholder={t("filters.all")}
            value={unreadOnly ? "unread" : "all"}
          />
          <Select
            id="notifications-type-filter"
            label={t("filters.typeLabel")}
            onValueChange={(value) =>
              onUpdate({ type: value === "all" ? null : value, page: null })
            }
            options={typeOptions}
            placeholder={t("filters.allTypes")}
            value={typeParam || "all"}
          />
          {hasFilters ? (
            <div className="flex items-end">
              <Button
                onClick={() => onUpdate({ unread: null, type: null, page: null })}
                variant="ghost"
              >
                {t("filters.reset")}
              </Button>
            </div>
          ) : null}
        </div>
      </CardBody>
    </Card>
  );
}

export interface NotificationsBodyProps {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  items: readonly NotificationItem[];
  total: number;
  page: number;
  hasFilters: boolean;
  userRole: PortalRole;
  locale: string;
  marking: boolean;
  onMarkRead: (id: string) => void;
  onRetry: () => void;
  onResetFilters: () => void;
  onPageChange: (nextPage: number) => void;
}

/** Renders loading, 403/error, empty, and Cairo day-grouped notification states. */
export function NotificationsBody({
  isLoading,
  isError,
  error,
  items,
  total,
  page,
  hasFilters,
  userRole,
  locale,
  marking,
  onMarkRead,
  onRetry,
  onResetFilters,
  onPageChange,
}: NotificationsBodyProps) {
  const { t } = useTranslation(["notifications", "common"]);
  if (isLoading) {
    return (
      <Stack spacing="md">
        <Skeleton height="lg" />
        <Skeleton height="lg" />
        <Skeleton height="lg" />
      </Stack>
    );
  }
  if (error instanceof AppError && error.status === 403) {
    return (
      <ErrorState
        description={t("notifications:states.forbiddenBody")}
        title={t("notifications:states.forbiddenTitle")}
      />
    );
  }
  if (isError) {
    return (
      <ErrorState
        description={t("notifications:states.errorBody")}
        onRetry={onRetry}
        retryLabel={t("common:retry")}
        title={t("notifications:states.errorTitle")}
      />
    );
  }
  if (items.length === 0) {
    const emptyTitle = hasFilters
      ? t("notifications:states.emptyFilteredTitle")
      : t("notifications:states.emptyTitle");
    const emptyBody = hasFilters
      ? t("notifications:states.emptyFilteredBody")
      : t("notifications:states.emptyBody");
    return (
      <EmptyState
        action={
          hasFilters ? (
            <Button onClick={onResetFilters} variant="secondary">
              {t("notifications:filters.reset")}
            </Button>
          ) : undefined
        }
        description={emptyBody}
        icon="bell"
        title={emptyTitle}
      />
    );
  }

  const groups = groupNotificationsByCairoDay(items, locale);
  return (
    <Stack spacing="lg">
      {groups.map((group) => (
        <Stack key={group.dayKey} spacing="sm">
          <Heading level={2} size="sm">
            {group.label}
          </Heading>
          <Stack spacing="sm">
            {group.items.map((item) => (
              <NotificationItemRow
                item={item}
                key={item.id}
                marking={marking}
                onMarkRead={onMarkRead}
                userRole={userRole}
              />
            ))}
          </Stack>
        </Stack>
      ))}
      {total > NOTIFICATIONS_PAGE_SIZE ? (
        <Pagination
          nextLabel={t("common:pagination.next")}
          onPageChange={onPageChange}
          onPageSizeChange={() => undefined}
          page={page}
          pageLabel={t("common:pagination.label")}
          pageSize={NOTIFICATIONS_PAGE_SIZE}
          pageSizeLabel={t("common:pagination.pageSize")}
          pageSizeOptions={[NOTIFICATIONS_PAGE_SIZE]}
          pageSizePlaceholder={String(NOTIFICATIONS_PAGE_SIZE)}
          pageStatus={(current, count) =>
            t("common:pagination.status", { page: current, pageCount: count })
          }
          previousLabel={t("common:pagination.previous")}
          total={total}
        />
      ) : null}
    </Stack>
  );
}
