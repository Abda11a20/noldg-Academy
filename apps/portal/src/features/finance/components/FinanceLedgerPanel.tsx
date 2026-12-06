import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  DataTable,
  EditorialRow,
  EmptyState,
  ErrorState,
  Link,
  Pagination,
  Skeleton,
  Stack,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import type { FinanceLedgerEntry, FinanceLedgerEntryType } from "@noldg/api/contracts/finance";
import { formatMoney, getFormattingLocale } from "../../../shared/i18n/formatting";
import { getAdminFinanceTeacherPath } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";

function getLedgerTypeTone(type: FinanceLedgerEntryType): "success" | "info" | "neutral" {
  if (type === "sale") return "success";
  if (type === "platform_fee") return "info";
  return "neutral";
}

function MobileLedgerList({
  items,
  isLoading,
  isError,
  onRetry,
}: {
  items: readonly FinanceLedgerEntry[];
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation(["finance", "common"]);
  if (isLoading) return <Skeleton className="h-40 w-full" />;
  if (isError) {
    return (
      <ErrorState
        action={
          <Button onClick={onRetry} variant="secondary">
            {t("common:retry")}
          </Button>
        }
        description={t("finance:dashboard.errorBody")}
        title={t("finance:dashboard.errorTitle")}
      />
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        description={t("finance:statement.emptyLedger")}
        icon="file"
        title={t("finance:statement.emptyLedger")}
      />
    );
  }
  return (
    <div>
      {items.map((row) => (
        <EditorialRow
          key={row.id}
          subtitle={`${row.orderNumber} · ${row.teacher.name} · ${row.studentDisplayName}`}
          title={t(`finance:entryTypes.${row.type}`)}
          trailing={
            <span className="font-display text-sm font-bold tabular-nums text-foreground">
              {formatMoney(row.amount)}
            </span>
          }
        />
      ))}
    </div>
  );
}

/** Renders the paginated, read-only finance ledger table (Desktop SurfacePanel / Mobile hairline rows). */
export function FinanceLedgerPanel({
  items,
  total,
  page,
  pageSize,
  periodSearch,
  isLoading,
  isError,
  onRetry,
  onPageChange,
}: {
  items: readonly FinanceLedgerEntry[];
  total: number;
  page: number;
  pageSize: number;
  periodSearch: string;
  isLoading: boolean;
  isError: boolean;
  onRetry: () => void;
  onPageChange: (nextPage: number) => void;
}) {
  const { t, i18n } = useTranslation(["finance", "common"]);
  const isMobile = useLayoutMode() === "mobile";
  const locale = getFormattingLocale(i18n.language);

  return (
    <Stack spacing="md">
      <Text size="sm" tone="muted">
        {t("finance:tables.readOnlyNote")}
      </Text>
      {isMobile ? (
        <MobileLedgerList isError={isError} isLoading={isLoading} items={items} onRetry={onRetry} />
      ) : (
        <SurfacePanel className="overflow-hidden" padded={false}>
          <DataTable
            columns={[
              {
                id: "type",
                header: t("finance:tables.type"),
                render: (row) => (
                  <Badge tone={getLedgerTypeTone(row.type)}>
                    {t(`finance:entryTypes.${row.type}`)}
                  </Badge>
                ),
              },
              {
                id: "order",
                header: t("finance:tables.orderNumber"),
                render: (row) => <span className="font-latin">{row.orderNumber}</span>,
              },
              {
                id: "teacher",
                header: t("finance:tables.teacher"),
                render: (row) => (
                  <Link to={getAdminFinanceTeacherPath(row.teacher.id, periodSearch)}>
                    {row.teacher.name}
                  </Link>
                ),
              },
              {
                id: "student",
                header: t("finance:tables.student"),
                render: (row) => row.studentDisplayName,
              },
              {
                id: "amount",
                header: t("finance:tables.amount"),
                render: (row) => <span className="font-latin">{formatMoney(row.amount)}</span>,
              },
              {
                id: "date",
                header: t("finance:tables.date"),
                render: (row) => (
                  <span className="font-latin">{formatCairoDateTime(row.createdAt, locale)}</span>
                ),
              },
            ]}
            emptyContent={
              <EmptyState
                description={t("finance:statement.emptyLedger")}
                icon="file"
                title={t("finance:statement.emptyLedger")}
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
                  description={t("finance:dashboard.errorBody")}
                  title={t("finance:dashboard.errorTitle")}
                />
              ) : undefined
            }
            getRowKey={(row) => row.id}
            label={t("finance:statement.tabs.ledger")}
            loading={isLoading}
            loadingContent={<Skeleton className="h-40 w-full" />}
            rows={items}
          />
        </SurfacePanel>
      )}
      {total > pageSize ? (
        <Pagination
          nextLabel={t("common:pagination.next")}
          onPageChange={onPageChange}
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
    </Stack>
  );
}
