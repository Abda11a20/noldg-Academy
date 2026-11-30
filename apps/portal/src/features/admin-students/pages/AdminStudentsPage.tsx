import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Container,
  DataTable,
  EmptyState,
  ErrorState,
  Heading,
  Link,
  Pagination,
  Skeleton,
  Stack,
  Text,
  type DataColumn,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AdminStudentListQuery, AdminStudentSummary } from "@noldg/api/contracts/account";
import { listAdminStudents } from "@noldg/api/endpoints/admin-students";
import { getPublicCatalog } from "@noldg/api/endpoints/auth";
import { AppError } from "@noldg/api/errors";
import { getAdminStudentPath } from "../../../shared/navigation/routes";
import { StudentFiltersCard } from "../components/StudentFiltersCard";

const PAGE_SIZE = 20;

function readPositivePage(raw: string | null): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function readStatusParam(raw: string | null): "active" | "suspended" | undefined {
  return raw === "active" || raw === "suspended" ? raw : undefined;
}

function buildStudentQuery(
  page: number,
  q: string,
  trackId: string,
  status: "active" | "suspended" | undefined,
): AdminStudentListQuery {
  const query: AdminStudentListQuery = { page, pageSize: PAGE_SIZE };
  if (q) query.q = q;
  if (trackId) query.trackId = trackId;
  if (status) query.status = status;
  return query;
}

function readStudentListParams(searchParams: URLSearchParams) {
  const q = searchParams.get("q") ?? "";
  const trackId = searchParams.get("trackId") ?? "";
  const status = readStatusParam(searchParams.get("status"));
  const page = readPositivePage(searchParams.get("page"));
  return {
    q,
    trackId,
    status: status ?? "",
    page,
    hasFilters: Boolean(q || trackId || status),
    query: buildStudentQuery(page, q, trackId, status),
  };
}

function updateSearchParams(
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

function useStudentColumns(): DataColumn<AdminStudentSummary>[] {
  const { t } = useTranslation("adminStudents");
  return [
    {
      id: "name",
      header: t("students.columns.name"),
      render: (row) => (
        <Stack spacing="sm">
          <Text className="font-medium">{row.name}</Text>
          <Text size="sm" tone="muted">
            {row.email}
          </Text>
        </Stack>
      ),
    },
    {
      id: "track",
      header: t("students.columns.track"),
      render: (row) => row.track?.name ?? t("students.noTrack"),
    },
    {
      id: "phone",
      header: t("students.columns.phone"),
      render: (row) => row.phone ?? "—",
    },
    {
      id: "devices",
      header: t("students.columns.devices"),
      render: (row) => String(row.deviceCount),
    },
    {
      id: "status",
      header: t("students.columns.status"),
      render: (row) => (
        <Badge size="sm" tone={row.status === "active" ? "success" : "danger"}>
          {t(`students.statuses.${row.status}`)}
        </Badge>
      ),
    },
  ];
}

function StudentsErrorView({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation(["adminStudents", "common"]);
  const isForbidden = error instanceof AppError && error.status === 403;
  return (
    <ErrorState
      description={
        isForbidden
          ? t("adminStudents:students.forbiddenBody")
          : t("adminStudents:students.errorBody")
      }
      {...(isForbidden ? {} : { onRetry, retryLabel: t("common:retry") })}
      title={
        isForbidden
          ? t("adminStudents:students.forbiddenTitle")
          : t("adminStudents:students.errorTitle")
      }
    />
  );
}

/** Admin student list with search, track filter, status filter, URL state, and pagination. */
export function AdminStudentsPage() {
  const { t } = useTranslation(["adminStudents", "common"]);
  const [searchParams, setSearchParams] = useSearchParams();
  const params = readStudentListParams(searchParams);
  const enabled = capabilities.adminStudents;
  const columns = useStudentColumns();

  const catalogQuery = useQuery({
    queryKey: ["admin-students", "catalog"],
    queryFn: () => getPublicCatalog(),
    enabled: enabled && capabilities.publicCatalog,
  });

  const studentsQuery = useQuery({
    queryKey: ["admin-students", "list", params.query],
    queryFn: () => listAdminStudents(params.query),
    enabled,
  });

  const onUpdate = (updates: Record<string, string | null>) =>
    setSearchParams(updateSearchParams(searchParams, updates), { replace: true });

  const trackOptions = (catalogQuery.data?.tracks ?? []).map((track) => ({
    value: track.id,
    label: track.name,
  }));
  const data = studentsQuery.data ?? { items: [], total: 0 };

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <Stack spacing="sm">
          <Heading level={1}>{t("adminStudents:students.title")}</Heading>
          <Text tone="muted">{t("adminStudents:students.subtitle")}</Text>
        </Stack>

        {!enabled ? (
          <Alert tone="info">{t("adminStudents:students.unavailable")}</Alert>
        ) : (
          <>
            <StudentFiltersCard
              hasFilters={params.hasFilters}
              onUpdate={onUpdate}
              q={params.q}
              status={params.status}
              trackId={params.trackId}
              trackOptions={trackOptions}
            />

            <DataTable
              actionColumnLabel={t("adminStudents:students.actionsColumn")}
              columns={columns}
              emptyContent={
                <EmptyState
                  description={t("adminStudents:students.emptyBody")}
                  icon="users"
                  title={t("adminStudents:students.emptyTitle")}
                />
              }
              errorContent={
                studentsQuery.isError ? (
                  <StudentsErrorView
                    error={studentsQuery.error}
                    onRetry={() => void studentsQuery.refetch()}
                  />
                ) : undefined
              }
              getRowKey={(row) => row.id}
              label={t("adminStudents:students.tableLabel")}
              loading={studentsQuery.isLoading}
              loadingContent={
                <Stack spacing="sm">
                  <Skeleton height="lg" />
                  <Skeleton height="lg" />
                </Stack>
              }
              rowActions={(row) => (
                <Link to={getAdminStudentPath(row.id)}>
                  {t("adminStudents:students.viewDetails")}
                </Link>
              )}
              rows={data.items}
            />

            {data.total > PAGE_SIZE ? (
              <Pagination
                nextLabel={t("common:pagination.next")}
                onPageChange={(nextPage) => onUpdate({ page: String(nextPage) })}
                onPageSizeChange={() => undefined}
                page={params.page}
                pageLabel={t("common:pagination.label")}
                pageSize={PAGE_SIZE}
                pageSizeLabel={t("common:pagination.pageSize")}
                pageSizeOptions={[PAGE_SIZE]}
                pageSizePlaceholder={String(PAGE_SIZE)}
                pageStatus={(current, count) =>
                  t("common:pagination.status", { page: current, pageCount: count })
                }
                previousLabel={t("common:pagination.previous")}
                total={data.total}
              />
            ) : null}
          </>
        )}
      </Stack>
    </Container>
  );
}
