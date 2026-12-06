import { useMemo } from "react";
import { useNavigate } from "react-router";
import { AppError } from "@noldg/api/errors";
import type { TeacherApplication } from "@noldg/api/contracts/admin";
import {
  Badge,
  DataTable,
  DropdownMenu,
  EditorialRow,
  ErrorState,
  Icon,
  SearchField,
  SegmentTabs,
  Select,
  Skeleton,
  SurfacePanel,
  Text,
  type ErrorStateProps,
} from "@noldg/ui";
import { useTranslation } from "react-i18next";
import { useListUrlState } from "../../../shared/navigation/useListUrlState";
import { getAdminTeacherApplicationPath } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { useTeacherApplicationList } from "../hooks/useTeacherAdministration";
import { ApplicationPagination } from "./ApplicationPagination";
import { formatCairoDateTime } from "../../../shared/time/time";
import { APPLICATION_STATUS_LABEL_KEYS, APPLICATION_STATUSES } from "../translation-keys";

function applicationTone(status: TeacherApplication["status"]): "warning" | "success" | "danger" {
  if (status === "approved") return "success";
  if (status === "rejected") return "danger";
  return "warning";
}

function TeacherMonogram({ name }: { name: string }) {
  const cleaned = name.replace(/^(?:أ|د|م)\.\s*/u, "").trim() || name;
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
    >
      {cleaned.slice(0, 1)}
    </span>
  );
}

function applicationError(
  error: unknown,
  t: (
    key:
      | "teachers.states.forbiddenTitle"
      | "teachers.states.forbiddenBody"
      | "teachers.states.unavailableTitle"
      | "teachers.states.unavailableBody"
      | "teachers.actions.retry",
  ) => string,
  retry: () => void,
): ErrorStateProps | undefined {
  if (!error) return undefined;
  const forbidden = error instanceof AppError && error.status === 403;
  const unavailable = error instanceof AppError && error.status === 501;
  const title = t(
    forbidden ? "teachers.states.forbiddenTitle" : "teachers.states.unavailableTitle",
  );
  const description = t(
    forbidden ? "teachers.states.forbiddenBody" : "teachers.states.unavailableBody",
  );
  if (unavailable) return { title, description };
  return { title, description, retryLabel: t("teachers.actions.retry"), onRetry: retry };
}

function MobileApplicationsList({
  rows,
  isLoading,
  errorState,
}: {
  rows: readonly TeacherApplication[];
  isLoading: boolean;
  errorState: ErrorStateProps | undefined;
}) {
  const { t } = useTranslation("admin");
  if (isLoading) return <Skeleton className="h-32" />;
  if (errorState) return <ErrorState {...errorState} />;
  if (rows.length === 0) {
    return (
      <div className="py-6">
        <Text size="sm" tone="muted">
          {t("teachers.states.empty")}
        </Text>
      </div>
    );
  }
  return (
    <div>
      {rows.map((app) => (
        <EditorialRow
          key={app.id}
          leading={<TeacherMonogram name={app.name} />}
          subtitle={app.phone}
          title={app.name}
          to={getAdminTeacherApplicationPath(app.id)}
          trailing={
            <Badge size="sm" tone={applicationTone(app.status)}>
              {t(APPLICATION_STATUS_LABEL_KEYS[app.status])}
            </Badge>
          }
        />
      ))}
    </div>
  );
}

function shouldShowPagination(
  isMobile: boolean,
  data: { total: number; pageSize: number } | undefined,
): boolean {
  return !isMobile || Boolean(data && data.total > data.pageSize);
}

/** Renders paginated teacher applications with separated Desktop SurfacePanel table and Mobile hairline rows. */
export function ApplicationsPanel() {
  const { t, i18n } = useTranslation("admin");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const navigate = useNavigate();
  const isMobile = useLayoutMode() === "mobile";
  const listState = useListUrlState();
  const status = listState.state.filters.status ?? "pending";
  const list = useTeacherApplicationList(listState.state, status);
  const rows = list.data?.items ?? [];
  const columns = useMemo(
    () => [
      {
        id: "name",
        header: t("teachers.fields.name"),
        render: (row: TeacherApplication) => (
          <div className="flex items-center gap-3">
            <TeacherMonogram name={row.name} />
            <span className="font-semibold text-foreground">{row.name}</span>
          </div>
        ),
      },
      {
        id: "phone",
        header: t("teachers.fields.phone"),
        render: (row: TeacherApplication) => <span className="font-latin">{row.phone}</span>,
      },
      {
        id: "status",
        header: t("teachers.fields.status"),
        render: (row: TeacherApplication) => (
          <Badge size="sm" tone={applicationTone(row.status)}>
            {t(APPLICATION_STATUS_LABEL_KEYS[row.status])}
          </Badge>
        ),
      },
      {
        id: "submitted",
        header: t("teachers.fields.submitted"),
        render: (row: TeacherApplication) => formatCairoDateTime(row.submittedAt, locale),
      },
    ],
    [locale, t],
  );
  const errorState = applicationError(list.error, t, () => void list.refetch());
  const statusOptions = APPLICATION_STATUSES.map((value) => ({
    value,
    label: t(APPLICATION_STATUS_LABEL_KEYS[value]),
  }));
  const openApplication = (application: TeacherApplication) => {
    void navigate(getAdminTeacherApplicationPath(application.id));
  };
  const setStatus = (value: string) =>
    listState.setFilters({ ...listState.state.filters, status: value });

  return (
    <div className="space-y-4">
      {isMobile ? (
        <div className="space-y-3">
          <SegmentTabs
            items={statusOptions}
            label={t("teachers.filters.status")}
            onValueChange={setStatus}
            value={status}
          />
          <SearchField
            defaultValue={listState.state.search}
            key={listState.searchKey}
            label={t("teachers.filters.search")}
            onChange={(event) => listState.setSearch(event.currentTarget.value)}
            placeholder={t("teachers.filters.search")}
            variant="underline"
          />
          <MobileApplicationsList errorState={errorState} isLoading={list.isLoading} rows={rows} />
        </div>
      ) : (
        <>
          <SurfacePanel>
            <div className="flex flex-wrap items-end gap-4">
              <div className="w-52">
                <Select
                  id="application-status"
                  label={t("teachers.filters.status")}
                  onValueChange={setStatus}
                  options={statusOptions}
                  placeholder={t("teachers.filters.status")}
                  value={status}
                />
              </div>
              <div className="min-w-60 flex-1">
                <SearchField
                  defaultValue={listState.state.search}
                  key={listState.searchKey}
                  label={t("teachers.filters.search")}
                  onChange={(event) => listState.setSearch(event.currentTarget.value)}
                  placeholder={t("teachers.filters.search")}
                />
              </div>
            </div>
          </SurfacePanel>
          <SurfacePanel className="overflow-hidden" padded={false}>
            <DataTable
              actionColumnLabel={t("teachers.actions.view")}
              columns={columns}
              emptyContent={
                <p className="p-6 text-foreground-muted">{t("teachers.states.empty")}</p>
              }
              {...(errorState ? { errorContent: <ErrorState {...errorState} /> } : {})}
              getRowKey={(row) => row.id}
              label={t("teachers.tabs.applications")}
              loading={list.isLoading}
              loadingContent={<Skeleton className="h-32" />}
              rowActions={(application) => (
                <DropdownMenu
                  items={[
                    {
                      id: "view",
                      label: t("teachers.actions.view"),
                      onSelect: () => openApplication(application),
                    },
                  ]}
                  trigger={<Icon name="menu" />}
                  triggerLabel={t("teachers.actions.view")}
                />
              )}
              rows={rows}
            />
          </SurfacePanel>
        </>
      )}
      {shouldShowPagination(isMobile, list.data) ? (
        <ApplicationPagination
          {...(list.data ? { data: list.data } : {})}
          labels={{
            page: t("list.pageLabel"),
            pageSize: t("list.pageSize"),
            placeholder: t("list.pageSizePlaceholder"),
            previous: t("list.previous"),
            next: t("list.next"),
          }}
          onPage={listState.setPage}
          onPageSize={listState.setPageSize}
          pageStatus={(page, count) => t("list.pageStatus", { page, count })}
        />
      ) : null}
    </div>
  );
}
