import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  DataTable,
  EditorialRow,
  EmptyState,
  ErrorState,
  SegmentTabs,
  Skeleton,
  SurfacePanel,
} from "@noldg/ui";
import type { AdminAccount } from "@noldg/api/contracts/settings-audit";
import { formatCairoDateTime } from "../../../shared/time/time";

export interface AdminStatusTarget {
  account: AdminAccount;
  nextStatus: "active" | "suspended";
}

function AdminMonogram({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
    >
      {name.slice(0, 1)}
    </span>
  );
}

/** Mobile & APK admin accounts list with active/suspended SegmentTabs and monogram rows (`superadmin_1.html`). */
export function MobileAdminAccountsList({
  rows,
  isLoading,
  isError,
  onRetry,
  onSelectStatus,
}: {
  rows: readonly AdminAccount[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelectStatus: (target: AdminStatusTarget) => void;
}) {
  const { t } = useTranslation(["adminAccounts", "common"]);
  const [filter, setFilter] = useState<"active" | "suspended">("active");
  const filtered = rows.filter((row) => row.status === filter);

  return (
    <div className="space-y-4">
      <SegmentTabs
        items={[
          { value: "active", label: t("adminAccounts:status.active") },
          { value: "suspended", label: t("adminAccounts:status.suspended") },
        ]}
        label={t("adminAccounts:table.status")}
        onValueChange={(value) => setFilter(value === "suspended" ? "suspended" : "active")}
        value={filter}
      />
      {isLoading ? (
        <Skeleton className="h-40 w-full" />
      ) : isError ? (
        <ErrorState
          action={
            <Button onClick={onRetry} variant="secondary">
              {t("common:retry")}
            </Button>
          }
          description={t("adminAccounts:errorBody")}
          title={t("adminAccounts:errorTitle")}
        />
      ) : filtered.length === 0 ? (
        <EmptyState
          description={t("adminAccounts:empty")}
          icon="users"
          title={t("adminAccounts:empty")}
        />
      ) : (
        <div>
          {filtered.map((row) => (
            <EditorialRow
              key={row.id}
              leading={<AdminMonogram name={row.name} />}
              subtitle={`${t(`adminAccounts:roles.${row.role}`)} · ${row.phone}`}
              title={row.name}
              trailing={
                row.role === "super_admin" ? (
                  <Badge size="sm" tone="primary">
                    {t(`adminAccounts:roles.${row.role}`)}
                  </Badge>
                ) : (
                  <Button
                    onClick={() =>
                      onSelectStatus({
                        account: row,
                        nextStatus: row.status === "active" ? "suspended" : "active",
                      })
                    }
                    size="sm"
                    variant="secondary"
                  >
                    {row.status === "active"
                      ? t("adminAccounts:table.suspend")
                      : t("adminAccounts:table.reactivate")}
                  </Button>
                )
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Desktop elevated SurfacePanel admin accounts table with monogram avatars. */
export function AdminAccountsTable({
  rows,
  isLoading,
  isError,
  locale,
  onRetry,
  onSelectStatus,
}: {
  rows: readonly AdminAccount[];
  isLoading: boolean;
  isError: boolean;
  locale: string;
  onRetry: () => void;
  onSelectStatus: (target: AdminStatusTarget) => void;
}) {
  const { t } = useTranslation(["adminAccounts", "common"]);
  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <DataTable
        actionColumnLabel={t("adminAccounts:table.actions")}
        columns={[
          {
            id: "name",
            header: t("adminAccounts:table.name"),
            render: (row) => (
              <div className="flex items-center gap-3">
                <AdminMonogram name={row.name} />
                <span className="font-semibold text-foreground">{row.name}</span>
              </div>
            ),
          },
          {
            id: "phone",
            header: t("adminAccounts:table.phone"),
            render: (row) => <span className="font-latin">{row.phone}</span>,
          },
          {
            id: "role",
            header: t("adminAccounts:table.role"),
            render: (row) => t(`adminAccounts:roles.${row.role}`),
          },
          {
            id: "status",
            header: t("adminAccounts:table.status"),
            render: (row) => (
              <Badge tone={row.status === "active" ? "success" : "danger"}>
                {t(`adminAccounts:status.${row.status}`)}
              </Badge>
            ),
          },
          {
            id: "created",
            header: t("adminAccounts:table.createdAt"),
            render: (row) => (
              <span className="font-latin">{formatCairoDateTime(row.createdAt, locale)}</span>
            ),
          },
        ]}
        emptyContent={
          <EmptyState
            description={t("adminAccounts:empty")}
            icon="users"
            title={t("adminAccounts:empty")}
          />
        }
        errorContent={
          isError ? (
            <ErrorState
              action={
                <Button onClick={onRetry} variant="secondary">
                  {t("common:retry")}
                </Button>
              }
              description={t("adminAccounts:errorBody")}
              title={t("adminAccounts:errorTitle")}
            />
          ) : undefined
        }
        getRowKey={(row) => row.id}
        label={t("adminAccounts:table.label")}
        loading={isLoading}
        loadingContent={<Skeleton className="h-48 w-full" />}
        rowActions={(row) =>
          row.role === "super_admin" ? null : row.status === "active" ? (
            <Button
              onClick={() => onSelectStatus({ account: row, nextStatus: "suspended" })}
              size="sm"
              variant="secondary"
            >
              {t("adminAccounts:table.suspend")}
            </Button>
          ) : (
            <Button
              onClick={() => onSelectStatus({ account: row, nextStatus: "active" })}
              size="sm"
              variant="secondary"
            >
              {t("adminAccounts:table.reactivate")}
            </Button>
          )
        }
        rows={rows}
      />
    </SurfacePanel>
  );
}
