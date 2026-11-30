import { useState } from "react";
import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  Container,
  EmptyState,
  ErrorState,
  Heading,
  Pagination,
  SearchField,
  Skeleton,
  Stack,
  Tabs,
  Text,
  type TabItem,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AdminDeviceChangeRequest, DeviceChangeStatus } from "@noldg/api/contracts/account";
import { listAdminDeviceChangeRequests } from "@noldg/api/endpoints/admin-students";
import { AppError } from "@noldg/api/errors";
import { formatCairoDateTime } from "../../../shared/time/time";
import { DeviceRequestDetailDialog } from "../components/DeviceRequestDetailDialog";

const PAGE_SIZE = 20;
const STATUS_TABS: readonly DeviceChangeStatus[] = ["pending", "approved", "rejected"];

function readStatusTab(raw: string | null): DeviceChangeStatus {
  return raw === "approved" || raw === "rejected" ? raw : "pending";
}

function readPage(raw: string | null): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function badgeTone(status: DeviceChangeStatus): "warning" | "success" | "danger" {
  if (status === "approved") return "success";
  if (status === "rejected") return "danger";
  return "warning";
}

interface RequestListSectionProps {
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
}

function RequestListSection({
  isLoading,
  isError,
  error,
  items,
  total,
  page,
  locale,
  onReview,
  onRetry,
  onPageChange,
}: RequestListSectionProps) {
  const { t } = useTranslation(["adminStudents", "common"]);
  if (isLoading) {
    return (
      <Stack spacing="sm">
        <Skeleton height="lg" />
        <Skeleton height="lg" />
      </Stack>
    );
  }
  if (error instanceof AppError && error.status === 403) {
    return (
      <ErrorState
        description={t("adminStudents:deviceRequests.forbiddenBody")}
        title={t("adminStudents:deviceRequests.forbiddenTitle")}
      />
    );
  }
  if (isError) {
    return (
      <ErrorState
        description={t("adminStudents:deviceRequests.errorBody")}
        onRetry={onRetry}
        retryLabel={t("common:retry")}
        title={t("adminStudents:deviceRequests.errorTitle")}
      />
    );
  }
  if (items.length === 0) {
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
      {items.map((item) => (
        <Card key={item.id}>
          <CardBody>
            <div className="flex flex-wrap items-start justify-between gap-4">
              <Stack spacing="sm">
                <div className="flex items-center gap-2">
                  <Text className="font-semibold">{item.student.name}</Text>
                  <Badge size="sm" tone={badgeTone(item.status)}>
                    {t(`adminStudents:deviceRequests.tabs.${item.status}`)}
                  </Badge>
                </div>
                <Text size="sm" tone="muted">
                  {t("adminStudents:deviceRequests.newDevice", { label: item.newDeviceLabel })}
                </Text>
                <Text size="sm">{item.reason}</Text>
                <Text size="sm" tone="muted">
                  {t("adminStudents:deviceRequests.requestedAt", {
                    date: formatCairoDateTime(item.requestedAt, locale),
                  })}
                </Text>
              </Stack>
              <Button onClick={() => onReview(item)} size="sm" variant="secondary">
                {t("adminStudents:deviceRequests.reviewAction")}
              </Button>
            </div>
          </CardBody>
        </Card>
      ))}
      {total > PAGE_SIZE ? (
        <Pagination
          nextLabel={t("common:pagination.next")}
          onPageChange={onPageChange}
          onPageSizeChange={() => undefined}
          page={page}
          pageLabel={t("common:pagination.label")}
          pageSize={PAGE_SIZE}
          pageSizeLabel={t("common:pagination.pageSize")}
          pageSizeOptions={[PAGE_SIZE]}
          pageSizePlaceholder={String(PAGE_SIZE)}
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

function applyRequestParams(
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

/** Admin device-change review queue with status tabs, search, device replace choice, and reject reason. */
export function AdminDeviceRequestsPage() {
  const { t, i18n } = useTranslation("adminStudents");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const [searchParams, setSearchParams] = useSearchParams();
  const [selected, setSelected] = useState<AdminDeviceChangeRequest | null>(null);
  const [feedback, setFeedback] = useState<{
    tone: "success" | "warning" | "danger";
    text: string;
  } | null>(null);

  const status = readStatusTab(searchParams.get("status"));
  const q = searchParams.get("q") ?? "";
  const page = readPage(searchParams.get("page"));
  const enabled = capabilities.adminDeviceRequests;

  const query = useQuery({
    queryKey: ["admin-device-requests", { status, q, page, pageSize: PAGE_SIZE }],
    queryFn: () =>
      listAdminDeviceChangeRequests({ status, page, pageSize: PAGE_SIZE, ...(q ? { q } : {}) }),
    enabled,
  });

  const updateParams = (updates: Record<string, string | null>) =>
    setSearchParams(applyRequestParams(searchParams, updates), { replace: true });
  const data = query.data ?? { items: [], total: 0 };

  const listSection = (
    <RequestListSection
      error={query.error}
      isError={query.isError}
      isLoading={query.isLoading}
      items={data.items}
      locale={locale}
      onPageChange={(nextPage) => updateParams({ page: String(nextPage) })}
      onRetry={() => void query.refetch()}
      onReview={(item) => {
        setFeedback(null);
        setSelected(item);
      }}
      page={page}
      total={data.total}
    />
  );

  const tabItems: TabItem[] = STATUS_TABS.map((tabStatus) => ({
    value: tabStatus,
    label: t(`deviceRequests.tabs.${tabStatus}`),
    content: listSection,
  }));

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <Stack spacing="sm">
          <Heading level={1}>{t("deviceRequests.title")}</Heading>
          <Text tone="muted">{t("deviceRequests.subtitle")}</Text>
        </Stack>

        {!enabled ? (
          <Alert tone="info">{t("deviceRequests.unavailable")}</Alert>
        ) : (
          <>
            {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}
            <SearchField
              label={t("deviceRequests.searchLabel")}
              onChange={(event) => updateParams({ q: event.target.value || null, page: null })}
              placeholder={t("deviceRequests.searchPlaceholder")}
              value={q}
            />
            <Tabs
              items={tabItems}
              label={t("deviceRequests.tabsLabel")}
              onValueChange={(nextStatus) => updateParams({ status: nextStatus, page: null })}
              value={status}
            />
            <DeviceRequestDetailDialog
              key={selected?.id ?? "none"}
              onClose={() => setSelected(null)}
              onFeedback={setFeedback}
              request={selected}
            />
          </>
        )}
      </Stack>
    </Container>
  );
}
