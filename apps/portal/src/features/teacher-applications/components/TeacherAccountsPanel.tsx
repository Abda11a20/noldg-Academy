import {
  Button,
  DataTable,
  EditorialRow,
  ErrorState,
  SearchField,
  Skeleton,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import type { UserSummary } from "@noldg/api/contracts/admin";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { TeacherAccountPagination } from "./TeacherAccountPagination";
import { TeacherAccountRowActions } from "./TeacherAccountRowActions";
import { TeacherAccountStatusDialog } from "./TeacherAccountStatusDialog";
import { useTeacherAccountsPanel } from "../hooks/useTeacherAccountsPanel";

interface TeacherAccountsPanelProps {
  status: "active" | "suspended";
}

function MobileTeacherAccountsList({
  rows,
  isLoading,
  error,
  emptyLabel,
  actionLabel,
  status,
  onSelect,
}: {
  rows: readonly UserSummary[];
  isLoading: boolean;
  error: React.ReactNode;
  emptyLabel: string;
  actionLabel: string;
  status: "active" | "suspended";
  onSelect: (account: UserSummary) => void;
}) {
  if (isLoading) return <Skeleton className="h-32" />;
  if (error) return <>{error}</>;
  if (rows.length === 0) {
    return (
      <div className="py-6">
        <Text size="sm" tone="muted">
          {emptyLabel}
        </Text>
      </div>
    );
  }
  return (
    <div>
      {rows.map((row) => {
        const cleaned = row.name.replace(/^(?:أ|د|م)\.\s*/u, "").trim() || row.name;
        return (
          <EditorialRow
            key={row.id}
            leading={
              <span
                aria-hidden="true"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
              >
                {cleaned.slice(0, 1)}
              </span>
            }
            subtitle={row.phone}
            title={row.name}
            trailing={
              <Button
                onClick={() => onSelect(row)}
                size="sm"
                variant={status === "active" ? "danger" : "secondary"}
              >
                {actionLabel}
              </Button>
            }
          />
        );
      })}
    </div>
  );
}

const ACCOUNT_LABEL_KEYS = {
  active: {
    title: "teachers.tabs.active",
    action: "teachers.actions.suspend",
    dialog: "teachers.detail.suspendTitle",
  },
  suspended: {
    title: "teachers.tabs.suspended",
    action: "teachers.actions.reactivate",
    dialog: "teachers.detail.reactivateTitle",
  },
} as const;

function shouldShowPagination(
  isMobile: boolean,
  data: { total: number; pageSize: number } | undefined,
): boolean {
  return !isMobile || Boolean(data && data.total > data.pageSize);
}

/** Renders an active or suspended teacher account list with Desktop SurfacePanel table and Mobile editorial rows. */
export function TeacherAccountsPanel({ status }: TeacherAccountsPanelProps) {
  const isMobile = useLayoutMode() === "mobile";
  const state = useTeacherAccountsPanel(status);
  const { t, listState, list } = state;
  const error = state.error ? <ErrorState {...state.error} /> : undefined;
  const labelKeys = ACCOUNT_LABEL_KEYS[status];
  const title = t(labelKeys.title);
  const actionLabel = t(labelKeys.action);
  const dialogTitle = t(labelKeys.dialog);
  const rows = list.data?.items ?? [];

  return (
    <div className="space-y-4">
      {isMobile ? (
        <div className="space-y-3">
          <SearchField
            defaultValue={listState.state.search}
            key={listState.searchKey}
            label={t("teachers.filters.search")}
            onChange={(event) => listState.setSearch(event.currentTarget.value)}
            placeholder={t("teachers.filters.search")}
            variant="underline"
          />
          <MobileTeacherAccountsList
            actionLabel={actionLabel}
            emptyLabel={t("teachers.states.empty")}
            error={error}
            isLoading={list.isLoading}
            onSelect={state.setSelected}
            rows={rows}
            status={status}
          />
        </div>
      ) : (
        <>
          <SurfacePanel>
            <SearchField
              defaultValue={listState.state.search}
              key={listState.searchKey}
              label={t("teachers.filters.search")}
              onChange={(event) => listState.setSearch(event.currentTarget.value)}
              placeholder={t("teachers.filters.search")}
            />
          </SurfacePanel>
          <SurfacePanel className="overflow-hidden" padded={false}>
            <DataTable
              actionColumnLabel={actionLabel}
              columns={state.columns}
              emptyContent={
                <p className="p-6 text-foreground-muted">{t("teachers.states.empty")}</p>
              }
              {...(error ? { errorContent: error } : {})}
              getRowKey={(row) => row.id}
              label={title}
              loading={list.isLoading}
              loadingContent={<Skeleton className="h-32" />}
              rowActions={(row) => (
                <TeacherAccountRowActions
                  account={row}
                  actionLabel={actionLabel}
                  nextStatus={state.nextStatus}
                  onSelect={state.setSelected}
                />
              )}
              rows={rows}
            />
          </SurfacePanel>
        </>
      )}
      {shouldShowPagination(isMobile, list.data) ? (
        <TeacherAccountPagination
          {...(list.data ? { data: list.data } : {})}
          nextLabel={t("list.next")}
          onPage={listState.setPage}
          onPageSize={listState.setPageSize}
          pageLabel={t("list.pageLabel")}
          pageSizeLabel={t("list.pageSize")}
          pageStatus={(page, count) => t("list.pageStatus", { page, count })}
          placeholder={t("list.pageSizePlaceholder")}
          previousLabel={t("list.previous")}
        />
      ) : null}
      <TeacherAccountStatusDialog
        {...(state.selected ? { account: state.selected } : {})}
        cancelLabel={t("academic.actions.cancel")}
        closeLabel={t("common.close")}
        confirmLabel={t("teachers.actions.save")}
        onConfirm={state.confirmStatus}
        onOpenChange={(open) => {
          if (!open) state.setSelected(undefined);
        }}
        reasonHint={t("teachers.detail.reasonHint", { count: 10 })}
        reasonLabel={t("teachers.fields.reason")}
        title={dialogTitle}
      />
    </div>
  );
}
