import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  EditorialRow,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
  Stack,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import type { AdminDeviceChangeRequest, DeviceChangeStatus } from "@noldg/api/contracts/account";
import { AppError } from "@noldg/api/errors";
import { formatCairoDateTime } from "../../../shared/time/time";

const PAGE_SIZE = 20;

function badgeTone(status: DeviceChangeStatus): "warning" | "success" | "danger" {
  if (status === "approved") return "success";
  if (status === "rejected") return "danger";
  return "warning";
}

function DeviceRequestsRows({
  isMobile,
  items,
  locale,
  onReview,
}: {
  isMobile: boolean;
  items: readonly AdminDeviceChangeRequest[];
  locale: string;
  onReview: (item: AdminDeviceChangeRequest) => void;
}) {
  const { t } = useTranslation("adminStudents");
  if (isMobile) {
    return (
      <div>
        {items.map((item) => (
          <EditorialRow
            key={item.id}
            onClick={() => onReview(item)}
            subtitle={`${item.newDeviceLabel} · ${formatCairoDateTime(item.requestedAt, locale)}`}
            title={item.student.name}
            trailing={
              <Badge size="sm" tone={badgeTone(item.status)}>
                {t(`deviceRequests.tabs.${item.status}`)}
              </Badge>
            }
          />
        ))}
      </div>
    );
  }
  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <div className="divide-y divide-border">
        {items.map((item) => (
          <div
            className="flex flex-wrap items-start justify-between gap-4 px-5 py-4 hover:bg-surface-muted/30"
            key={item.id}
          >
            <Stack spacing="sm">
              <div className="flex items-center gap-2.5">
                <Text className="font-semibold">{item.student.name}</Text>
                <Badge size="sm" tone={badgeTone(item.status)}>
                  {t(`deviceRequests.tabs.${item.status}`)}
                </Badge>
              </div>
              <Text size="sm" tone="muted">
                {t("deviceRequests.newDevice", { label: item.newDeviceLabel })}
              </Text>
              <Text size="sm">{item.reason}</Text>
              <Text size="sm" tone="muted">
                {t("deviceRequests.requestedAt", {
                  date: formatCairoDateTime(item.requestedAt, locale),
                })}
              </Text>
            </Stack>
            <Button onClick={() => onReview(item)} size="sm" variant="secondary">
              {t("deviceRequests.reviewAction")}
            </Button>
          </div>
        ))}
      </div>
    </SurfacePanel>
  );
}

/** Renders separated Desktop SurfacePanel and Mobile hairline device-change request lists with pagination. */
export function DeviceRequestsListSection(props: {
  isMobile: boolean;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  items: readonly AdminDeviceChangeRequest[];
  total: number;
  page: number;
  locale: string;
  onReview: (item: AdminDeviceChangeRequest) => void;
  onRetry: () => void;
  onPageChange: (nextPage: number) => void;
}) {
  const { t } = useTranslation(["adminStudents", "common"]);
  if (props.isLoading) {
    return (
      <Stack spacing="sm">
        <Skeleton height="lg" />
        <Skeleton height="lg" />
      </Stack>
    );
  }
  if (props.error instanceof AppError && props.error.status === 403) {
    return (
      <ErrorState
        description={t("adminStudents:deviceRequests.forbiddenBody")}
        title={t("adminStudents:deviceRequests.forbiddenTitle")}
      />
    );
  }
  if (props.isError) {
    return (
      <ErrorState
        description={t("adminStudents:deviceRequests.errorBody")}
        onRetry={props.onRetry}
        retryLabel={t("common:retry")}
        title={t("adminStudents:deviceRequests.errorTitle")}
      />
    );
  }
  if (props.items.length === 0) {
    return (
      <EmptyState
        description={t("adminStudents:deviceRequests.emptyBody")}
        icon="lock"
        title={t("adminStudents:deviceRequests.emptyTitle")}
      />
    );
  }
  return (
    <Stack spacing="md">
      <DeviceRequestsRows
        isMobile={props.isMobile}
        items={props.items}
        locale={props.locale}
        onReview={props.onReview}
      />
      {props.total > PAGE_SIZE ? (
        <Pagination
          nextLabel={t("common:pagination.next")}
          onPageChange={props.onPageChange}
          onPageSizeChange={() => undefined}
          page={props.page}
          pageLabel={t("common:pagination.label")}
          pageSize={PAGE_SIZE}
          pageSizeLabel={t("common:pagination.pageSize")}
          pageSizeOptions={[PAGE_SIZE]}
          pageSizePlaceholder={String(PAGE_SIZE)}
          pageStatus={(current, count) =>
            t("common:pagination.status", { page: current, pageCount: count })
          }
          previousLabel={t("common:pagination.previous")}
          total={props.total}
        />
      ) : null}
    </Stack>
  );
}
