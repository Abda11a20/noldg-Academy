import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Container,
  DataTable,
  EditorialHighlight,
  EmptyState,
  Heading,
  Link,
  Pagination,
  Skeleton,
  Stack,
  SurfacePanel,
  Text,
  type DataColumn,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AdminStudentListQuery, AdminStudentSummary } from "@noldg/api/contracts/account";
import { listAdminStudents } from "@noldg/api/endpoints/admin-students";
import { getPublicCatalog } from "@noldg/api/endpoints/auth";
import { getAdminStudentPath } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import {
  MobileStudentsSection,
  StudentMonogram,
  StudentsErrorView,
} from "../components/AdminStudentMobileViews";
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
        <div className="flex items-center gap-3">
          <StudentMonogram name={row.name} />
          <Text className="font-semibold">{row.name}</Text>
        </div>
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
      render: (row) => <span className="font-latin">{row.phone ?? "—"}</span>,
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

function DesktopStudentsSection({
  params,
  trackOptions,
  items,
  isLoading,
  isError,
  error,
  onUpdate,
  onRetry,
}: {
  params: ReturnType<typeof readStudentListParams>;
  trackOptions: readonly { value: string; label: string }[];
  items: readonly AdminStudentSummary[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onUpdate: (updates: Record<string, string | null>) => void;
  onRetry: () => void;
}) {
  const { t } = useTranslation("adminStudents");
  const columns = useStudentColumns();
  return (
    <>
      <StudentFiltersCard
        hasFilters={params.hasFilters}
        onUpdate={onUpdate}
        q={params.q}
        status={params.status}
        trackId={params.trackId}
        trackOptions={trackOptions}
      />
      <SurfacePanel className="overflow-hidden" padded={false}>
        <DataTable
          actionColumnLabel={t("students.actionsColumn")}
          columns={columns}
          emptyContent={
            <EmptyState
              description={t("students.emptyBody")}
              icon="users"
              title={t("students.emptyTitle")}
            />
          }
          errorContent={isError ? <StudentsErrorView error={error} onRetry={onRetry} /> : undefined}
          getRowKey={(row) => row.id}
          label={t("students.tableLabel")}
          loading={isLoading}
          loadingContent={
            <Stack spacing="sm">
              <Skeleton height="lg" />
              <Skeleton height="lg" />
            </Stack>
          }
          rowActions={(row) => (
            <Link to={getAdminStudentPath(row.id)}>{t("students.viewDetails")}</Link>
          )}
          rows={items}
        />
      </SurfacePanel>
    </>
  );
}

function AdminStudentsHeader({ isMobile }: { isMobile: boolean }) {
  const { t } = useTranslation("adminStudents");
  return (
    <header className="space-y-1.5">
      <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
        {isMobile ? (
          t("students.title")
        ) : (
          <EditorialHighlight>{t("students.title")}</EditorialHighlight>
        )}
      </Heading>
      <Text size="sm" tone="muted">
        {t("students.subtitle")}
      </Text>
    </header>
  );
}

/** Separated Desktop SurfacePanel and Mobile (`admin_3.html`) student list with search, filters, and pagination. */
export function AdminStudentsPage() {
  const { t } = useTranslation(["adminStudents", "common"]);
  const isMobile = useLayoutMode() === "mobile";
  const [searchParams, setSearchParams] = useSearchParams();
  const params = readStudentListParams(searchParams);
  const enabled = capabilities.adminStudents;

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
        <AdminStudentsHeader isMobile={isMobile} />

        {!enabled ? (
          <Alert tone="info">{t("adminStudents:students.unavailable")}</Alert>
        ) : isMobile ? (
          <MobileStudentsSection
            error={studentsQuery.error}
            isError={studentsQuery.isError}
            isLoading={studentsQuery.isLoading}
            items={data.items}
            onRetry={() => void studentsQuery.refetch()}
            onUpdate={onUpdate}
            q={params.q}
            status={params.status}
          />
        ) : (
          <DesktopStudentsSection
            error={studentsQuery.error}
            isError={studentsQuery.isError}
            isLoading={studentsQuery.isLoading}
            items={data.items}
            onRetry={() => void studentsQuery.refetch()}
            onUpdate={onUpdate}
            params={params}
            trackOptions={trackOptions}
          />
        )}

        {enabled && data.total > PAGE_SIZE ? (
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
      </Stack>
    </Container>
  );
}
