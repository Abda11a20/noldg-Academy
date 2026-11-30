import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import {
  Badge,
  Button,
  Container,
  DataTable,
  EmptyState,
  ErrorState,
  Heading,
  Pagination,
  Skeleton,
  Stack,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AuditLogQuery } from "@noldg/api/contracts/settings-audit";
import { listAuditLogs } from "@noldg/api/endpoints/settings-audit";
import { AppError } from "@noldg/api/errors";
import { SuperAdminGuard } from "../../../shared/auth/SuperAdminGuard";
import { getFormattingLocale } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";
import { AuditDetailDialog } from "../components/AuditDetailDialog";
import { AuditFiltersBar, type AuditFiltersState } from "../components/AuditFiltersBar";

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
  const { t, i18n } = useTranslation(["auditLog", "common"]);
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
        <ErrorState
          description={t("common:superAdminOnlyBody")}
          title={t("common:superAdminOnlyTitle")}
        />
      </Container>
    );
  }

  const { items, total, pageSize } = extractAuditPageData(query.data);

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <Stack spacing="sm">
          <Heading level={1} size="lg">
            {t("auditLog:title")}
          </Heading>
          <Text tone="muted">{t("auditLog:subtitle")}</Text>
          <Text tone="muted">{t("auditLog:readOnlyNote")}</Text>
        </Stack>

        <AuditFiltersBar
          filters={filters}
          invalidRange={invalidRange}
          onPatch={(updates) => setSearchParams(applySearchUpdates(searchParams, updates))}
          onReset={() => setSearchParams(new URLSearchParams())}
        />

        <DataTable
          actionColumnLabel={t("auditLog:table.actions")}
          columns={[
            {
              id: "actor",
              header: t("auditLog:table.actor"),
              render: (row) => row.actor.name,
            },
            {
              id: "action",
              header: t("auditLog:table.action"),
              render: (row) => <Badge tone="info">{row.action}</Badge>,
            },
            {
              id: "entity",
              header: t("auditLog:table.entity"),
              render: (row) => (
                <span className="font-latin">{`${row.entityType}/${row.entityId}`}</span>
              ),
            },
            {
              id: "date",
              header: t("auditLog:table.date"),
              render: (row) => (
                <span className="font-latin">{formatCairoDateTime(row.createdAt, locale)}</span>
              ),
            },
          ]}
          emptyContent={
            <EmptyState description={t("auditLog:empty")} icon="file" title={t("auditLog:empty")} />
          }
          errorContent={
            query.isError ? (
              <ErrorState
                action={
                  <Button onClick={() => void query.refetch()} variant="secondary">
                    {t("common:retry")}
                  </Button>
                }
                description={t("auditLog:errorBody")}
                title={t("auditLog:errorTitle")}
              />
            ) : undefined
          }
          getRowKey={(row) => row.id}
          label={t("auditLog:table.label")}
          loading={query.isLoading}
          loadingContent={<Skeleton className="h-48 w-full" />}
          rowActions={(row) => (
            <Button onClick={() => setSelectedId(row.id)} size="sm" variant="secondary">
              {t("auditLog:table.viewDetails")}
            </Button>
          )}
          rows={items}
        />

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

/** Super-admin append-only audit log page with URL-synced filters and JSON detail dialog. */
export function AuditLogPage() {
  return (
    <SuperAdminGuard>
      <AuditLogContent />
    </SuperAdminGuard>
  );
}
