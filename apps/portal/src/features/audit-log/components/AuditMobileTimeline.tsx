import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  DataTable,
  EditorialRow,
  EmptyState,
  ErrorState,
  Icon,
  SegmentTabs,
  Skeleton,
  SurfacePanel,
  type IconName,
} from "@noldg/ui";
import type { AuditLogItem } from "@noldg/api/contracts/settings-audit";
import { formatCairoDateTime } from "../../../shared/time/time";
import { formatAuditAction, formatAuditEntityType } from "../audit-labels";

function iconForEntity(entityType: string): IconName {
  if (entityType === "order") return "wallet";
  if (entityType === "platform_settings") return "settings";
  if (entityType === "user" || entityType === "teacher_application") return "users";
  return "fileText";
}

/** Mobile & APK audit log category filter + icon hairline timeline matching `superadmin_2.html`. */
export function AuditMobileTimeline({
  entityType,
  items,
  locale,
  isLoading,
  isError,
  onFilterEntity,
  onSelect,
  onRetry,
}: {
  entityType: string;
  items: readonly AuditLogItem[];
  locale: string;
  isLoading: boolean;
  isError: boolean;
  onFilterEntity: (nextEntityType: string | undefined) => void;
  onSelect: (id: string) => void;
  onRetry: () => void;
}) {
  const { t, i18n } = useTranslation(["auditLog", "common"]);
  const tabs = [
    { value: "all", label: t("auditLog:filters.allEntities") },
    { value: "order", label: t("auditLog:entities.order") },
    { value: "user", label: t("auditLog:entities.user") },
    { value: "platform_settings", label: t("auditLog:entities.platform_settings") },
  ];
  const activeTab = tabs.some((item) => item.value === entityType) ? entityType : "all";

  return (
    <div className="space-y-4">
      <SegmentTabs
        items={tabs}
        label={t("auditLog:filters.entityType")}
        onValueChange={(value) => onFilterEntity(value === "all" ? undefined : value)}
        value={activeTab}
      />

      {isLoading ? (
        <Skeleton className="h-48 w-full" />
      ) : isError ? (
        <ErrorState
          action={
            <Button onClick={onRetry} variant="secondary">
              {t("common:retry")}
            </Button>
          }
          description={t("auditLog:errorBody")}
          title={t("auditLog:errorTitle")}
        />
      ) : items.length === 0 ? (
        <EmptyState description={t("auditLog:empty")} icon="file" title={t("auditLog:empty")} />
      ) : (
        <div>
          {items.map((row) => (
            <EditorialRow
              key={row.id}
              leading={
                <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-foreground">
                  <Icon name={iconForEntity(row.entityType)} size="sm" />
                </span>
              }
              onClick={() => onSelect(row.id)}
              subtitle={`${row.actor.name} · ${formatCairoDateTime(row.createdAt, locale)}`}
              title={formatAuditAction(i18n, row.action)}
              trailing={
                <Badge size="sm" tone="info">
                  {formatAuditEntityType(i18n, row.entityType)}
                </Badge>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Desktop elevated SurfacePanel audit log table. */
export function AuditDesktopTable({
  items,
  locale,
  isLoading,
  isError,
  onRetry,
  onSelect,
}: {
  items: readonly AuditLogItem[];
  locale: string;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onSelect: (id: string) => void;
}) {
  const { t, i18n } = useTranslation(["auditLog", "common"]);
  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <DataTable
        actionColumnLabel={t("auditLog:table.actions")}
        columns={[
          {
            id: "actor",
            header: t("auditLog:table.actor"),
            render: (row) => <span className="whitespace-nowrap">{row.actor.name}</span>,
          },
          {
            id: "action",
            header: t("auditLog:table.action"),
            render: (row) => <Badge tone="info">{formatAuditAction(i18n, row.action)}</Badge>,
          },
          {
            id: "entity",
            header: t("auditLog:table.entity"),
            render: (row) => (
              <div className="flex flex-col gap-0.5">
                <span className="font-medium">{formatAuditEntityType(i18n, row.entityType)}</span>
                {row.entityLabel ? (
                  <span className="text-sm text-foreground">{row.entityLabel}</span>
                ) : null}
                <span className="font-latin text-xs text-foreground-muted">{row.entityId}</span>
              </div>
            ),
          },
          {
            id: "date",
            header: t("auditLog:table.date"),
            render: (row) => (
              <span className="font-latin whitespace-nowrap">
                {formatCairoDateTime(row.createdAt, locale)}
              </span>
            ),
          },
        ]}
        emptyContent={
          <EmptyState description={t("auditLog:empty")} icon="file" title={t("auditLog:empty")} />
        }
        errorContent={
          isError ? (
            <ErrorState
              action={
                <Button onClick={onRetry} variant="secondary">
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
        loading={isLoading}
        loadingContent={<Skeleton className="h-48 w-full" />}
        rowActions={(row) => (
          <div className="whitespace-nowrap">
            <Button onClick={() => onSelect(row.id)} size="sm" variant="secondary">
              {t("auditLog:table.viewDetails")}
            </Button>
          </div>
        )}
        rows={items}
      />
    </SurfacePanel>
  );
}
