import { useState, type ReactNode } from "react";
import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Container,
  EditorialHighlight,
  Heading,
  SearchField,
  SegmentTabs,
  Stack,
  SurfacePanel,
  Tabs,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AdminDeviceChangeRequest, DeviceChangeStatus } from "@noldg/api/contracts/account";
import { listAdminDeviceChangeRequests } from "@noldg/api/endpoints/admin-students";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { DeviceRequestDetailDialog } from "../components/DeviceRequestDetailDialog";
import { DeviceRequestsListSection } from "../components/DeviceRequestsListSection";

const PAGE_SIZE = 20;
const STATUS_TABS: readonly DeviceChangeStatus[] = ["pending", "approved", "rejected"];

function readStatusTab(raw: string | null): DeviceChangeStatus {
  return raw === "approved" || raw === "rejected" ? raw : "pending";
}

function readPage(raw: string | null): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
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

function DeviceRequestsWorkspace({
  isMobile,
  status,
  q,
  listSection,
  onUpdate,
}: {
  isMobile: boolean;
  status: DeviceChangeStatus;
  q: string;
  listSection: ReactNode;
  onUpdate: (updates: Record<string, string | null>) => void;
}) {
  const { t } = useTranslation("adminStudents");
  if (isMobile) {
    return (
      <div className="space-y-4">
        <SegmentTabs
          items={STATUS_TABS.map((tabStatus) => ({
            value: tabStatus,
            label: t(`deviceRequests.tabs.${tabStatus}`),
          }))}
          label={t("deviceRequests.tabsLabel")}
          onValueChange={(nextStatus) => onUpdate({ status: nextStatus, page: null })}
          value={status}
        />
        <SearchField
          label={t("deviceRequests.searchLabel")}
          onChange={(event) => onUpdate({ q: event.target.value || null, page: null })}
          placeholder={t("deviceRequests.searchPlaceholder")}
          value={q}
          variant="underline"
        />
        {listSection}
      </div>
    );
  }
  return (
    <>
      <SurfacePanel>
        <SearchField
          label={t("deviceRequests.searchLabel")}
          onChange={(event) => onUpdate({ q: event.target.value || null, page: null })}
          placeholder={t("deviceRequests.searchPlaceholder")}
          value={q}
        />
      </SurfacePanel>
      <Tabs
        items={STATUS_TABS.map((tabStatus) => ({
          value: tabStatus,
          label: t(`deviceRequests.tabs.${tabStatus}`),
          content: listSection,
        }))}
        label={t("deviceRequests.tabsLabel")}
        onValueChange={(nextStatus) => onUpdate({ status: nextStatus, page: null })}
        value={status}
      />
    </>
  );
}

/** Separated Desktop SurfacePanel and Mobile hairline device-change review queue. */
export function AdminDeviceRequestsPage() {
  const { t, i18n } = useTranslation("adminStudents");
  const isMobile = useLayoutMode() === "mobile";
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

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <header className="space-y-1.5">
          <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
            {isMobile ? (
              t("deviceRequests.title")
            ) : (
              <EditorialHighlight>{t("deviceRequests.title")}</EditorialHighlight>
            )}
          </Heading>
          <Text size="sm" tone="muted">
            {t("deviceRequests.subtitle")}
          </Text>
        </header>

        {!enabled ? (
          <Alert tone="info">{t("deviceRequests.unavailable")}</Alert>
        ) : (
          <>
            {feedback ? <Alert tone={feedback.tone}>{feedback.text}</Alert> : null}
            <DeviceRequestsWorkspace
              isMobile={isMobile}
              listSection={
                <DeviceRequestsListSection
                  error={query.error}
                  isError={query.isError}
                  isLoading={query.isLoading}
                  isMobile={isMobile}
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
              }
              onUpdate={updateParams}
              q={q}
              status={status}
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
