import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import {
  Container,
  EditorialHighlight,
  EmptyState,
  ErrorState,
  Heading,
  Pagination,
  Stack,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AuditLogQuery } from "@noldg/api/contracts/settings-audit";
import { listAuditLogs } from "@noldg/api/endpoints/settings-audit";
import { AppError } from "@noldg/api/errors";
import { SuperAdminGuard } from "../../../shared/auth/SuperAdminGuard";
import { getFormattingLocale } from "../../../shared/i18n/formatting";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { AuditDetailDialog } from "../components/AuditDetailDialog";
import { AuditFiltersBar, type AuditFiltersState } from "../components/AuditFiltersBar";
import { AuditDesktopTable, AuditMobileTimeline } from "../components/AuditMobileTimeline";

function parseAuditFilters(searchParams: URLSearchParams) {
  const filters: AuditFiltersState = {
    actorId: searchParams.get("actorId") ?? "",
    action: searchParams.get("action") ?? "",
    entityType: searchParams.get("entityType") ?? "",
    entityId: searchParams.get("entityId") ?? "",
    from: searchParams.get("from") ?? "",
    to: searchParams.get("to") ?? "",
  };
  const page = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);
  return { filters, page };
}

function buildAuditQuery(filters: AuditFiltersState, page: number): Partial<AuditLogQuery> {
  return {
    ...(filters.actorId ? { actorId: filters.actorId } : {}),
    ...(filters.action ? { action: filters.action } : {}),
    ...(filters.entityType ? { entityType: filters.entityType } : {}),
    ...(filters.entityId ? { entityId: filters.entityId } : {}),
    ...(filters.from ? { from: filters.from } : {}),
    ...(filters.to ? { to: filters.to } : {}),
    page,
    pageSize: 20,
  };
}

function applySearchUpdates(
  current: URLSearchParams,
  updates: Record<string, string | undefined>,
): URLSearchParams {
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(updates)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return next;
}

function extractAuditPageData(data: Awaited<ReturnType<typeof listAuditLogs>> | undefined) {
  return {
    items: data ? data.items : [],
    total: data ? data.total : 0,
    pageSize: data ? data.pageSize : 20,
  };
}

function isForbidden(error: unknown): boolean {
  return error instanceof AppError && error.status === 403;
}

function AuditLogContent() {
  const { t, i18n } = useTranslation(["auditLog", "common", "errors"]);
  const isMobile = useLayoutMode() === "mobile";
  const locale = getFormattingLocale(i18n.language);
  const [searchParams, setSearchParams] = useSearchParams();
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { filters, page } = parseAuditFilters(searchParams);
  const invalidRange = Boolean(filters.from && filters.to && filters.from > filters.to);
  const queryParams = buildAuditQuery(filters, page);

  const query = useQuery({
    queryKey: ["admin", "audit-logs", queryParams],
    queryFn: ({ signal }) => listAuditLogs(queryParams, signal),
    enabled: capabilities.auditLog && !invalidRange,
  });

  if (!capabilities.auditLog) {
    return (
      <Container size="lg">
        <Stack spacing="lg">
          <Heading level={1} size="lg">
            {t("auditLog:title")}
          </Heading>
          <EmptyState
            description={t("auditLog:unavailable")}
            icon="file"
            title={t("auditLog:unavailable")}
          />
        </Stack>
      </Container>
    );
  }

  if (isForbidden(query.error)) {
    return (
      <Container size="md">
        <ErrorState description={t("errors:forbidden")} title={t("errors:forbidden")} />
      </Container>
    );
  }

  const { items, total, pageSize } = extractAuditPageData(query.data);

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <header className="space-y-1.5">
          <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
            {isMobile ? (
              t("auditLog:title")
            ) : (
              <EditorialHighlight>{t("auditLog:title")}</EditorialHighlight>
            )}
          </Heading>
          <Text size="sm" tone="muted">
            {t("auditLog:subtitle")}
          </Text>
          <Text size="sm" tone="muted">
            {t("auditLog:readOnlyNote")}
          </Text>
        </header>

        {isMobile ? (
          <AuditMobileTimeline
            entityType={filters.entityType}
            isError={query.isError}
            isLoading={query.isLoading}
            items={items}
            locale={locale}
            onFilterEntity={(entityType) =>
              setSearchParams(applySearchUpdates(searchParams, { entityType, page: "1" }))
            }
            onRetry={() => void query.refetch()}
            onSelect={setSelectedId}
          />
        ) : (
          <>
            <AuditFiltersBar
              filters={filters}
              invalidRange={invalidRange}
              onPatch={(updates) => setSearchParams(applySearchUpdates(searchParams, updates))}
              onReset={() => setSearchParams(new URLSearchParams())}
            />
            <AuditDesktopTable
              isError={query.isError}
              isLoading={query.isLoading}
              items={items}
              locale={locale}
              onRetry={() => void query.refetch()}
              onSelect={setSelectedId}
            />
          </>
        )}

        {total > pageSize ? (
          <Pagination
            nextLabel={t("common:pagination.next")}
            onPageChange={(nextPage) =>
              setSearchParams(applySearchUpdates(searchParams, { page: String(nextPage) }))
            }
            onPageSizeChange={() => undefined}
            page={page}
            pageLabel={t("common:pagination.label")}
            pageSize={pageSize}
            pageSizeLabel={t("common:pagination.pageSize")}
            pageSizeOptions={[20]}
            pageSizePlaceholder={String(pageSize)}
            pageStatus={(current, count) =>
              t("common:pagination.status", { page: current, pageCount: count })
            }
            previousLabel={t("common:pagination.previous")}
            total={total}
          />
        ) : null}

        <AuditDetailDialog auditId={selectedId} onClose={() => setSelectedId(null)} />
      </Stack>
    </Container>
  );
}

/** Super-admin append-only audit log page with separated Desktop SurfacePanel table and Mobile timeline. */
export function AuditLogPage() {
  return (
    <SuperAdminGuard>
      <AuditLogContent />
    </SuperAdminGuard>
  );
}
