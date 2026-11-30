import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  Card,
  CardBody,
  DataTable,
  EmptyState,
  ErrorState,
  Heading,
  Link,
  Pagination,
  Skeleton,
  Stack,
  Text,
} from "@noldg/ui";
import type {
  FinanceLedgerEntry,
  FinanceLedgerEntryType,
  FinanceTeacherBreakdown,
} from "@noldg/api/contracts/finance";
import { formatMoney, formatNumber, getFormattingLocale } from "../../../shared/i18n/formatting";
import { getAdminFinanceTeacherPath } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";
import { buildStatementLink, type FinanceFilterState } from "../period-utils";

/** Maps a finance ledger entry type to a semantic badge tone. */
export function getLedgerTypeTone(type: FinanceLedgerEntryType): "success" | "info" | "neutral" {
  if (type === "sale") return "success";
  if (type === "platform_fee") return "info";
  return "neutral";
}

/** Renders the top-teachers breakdown table and latest read-only ledger entries preview. */
export function FinanceTablesSection({
  teacherRows,
  ledgerEntries,
  loadingTeachers,
  loadingLedger,
  filters,
}: {
  teacherRows: FinanceTeacherBreakdown["rows"];
  ledgerEntries: readonly FinanceLedgerEntry[];
  loadingTeachers: boolean;
  loadingLedger: boolean;
  filters: FinanceFilterState;
}) {
  const { t, i18n } = useTranslation("finance");
  const locale = getFormattingLocale(i18n.language);
  const periodSearch = new URLSearchParams({ from: filters.from, to: filters.to }).toString();

  return (
    <Stack spacing="lg">
      <Card>
        <CardBody>
          <Stack spacing="md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Heading level={2} size="md">
                {t("tables.topTeachersTitle")}
              </Heading>
              <Link to={buildStatementLink(filters, { tab: "teachers" })}>
                {t("dashboard.openStatement")}
              </Link>
            </div>
            <DataTable
              columns={[
                {
                  id: "teacher",
                  header: t("tables.teacher"),
                  render: (row) => (
                    <Link to={getAdminFinanceTeacherPath(row.id, periodSearch)}>{row.name}</Link>
                  ),
                },
                {
                  id: "students",
                  header: t("tables.studentsCount"),
                  render: (row) => (
                    <span className="font-latin">{formatNumber(row.studentsCount)}</span>
                  ),
                },
                {
                  id: "amount",
                  header: t("tables.amount"),
                  render: (row) => <span className="font-latin">{formatMoney(row.amount)}</span>,
                },
              ]}
              emptyContent={
                <EmptyState
                  description={t("statement.emptyTeachers")}
                  icon="users"
                  title={t("statement.emptyTeachers")}
                />
              }
              getRowKey={(row) => row.id}
              label={t("tables.topTeachersTitle")}
              loading={loadingTeachers}
              loadingContent={<Skeleton className="h-32 w-full" />}
              rows={teacherRows.slice(0, 10)}
            />
          </Stack>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <Stack spacing="md">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Heading level={2} size="md">
                {t("tables.latestLedgerTitle")}
              </Heading>
              <Link to={buildStatementLink(filters, { tab: "ledger" })}>
                {t("dashboard.openStatement")}
              </Link>
            </div>
            <Text tone="muted">{t("tables.readOnlyNote")}</Text>
            <DataTable
              columns={[
                {
                  id: "type",
                  header: t("tables.type"),
                  render: (row) => (
                    <Badge tone={getLedgerTypeTone(row.type)}>{t(`entryTypes.${row.type}`)}</Badge>
                  ),
                },
                {
                  id: "order",
                  header: t("tables.orderNumber"),
                  render: (row) => <span className="font-latin">{row.orderNumber}</span>,
                },
                {
                  id: "teacher",
                  header: t("tables.teacher"),
                  render: (row) => row.teacher.name,
                },
                {
                  id: "student",
                  header: t("tables.student"),
                  render: (row) => row.studentDisplayName,
                },
                {
                  id: "amount",
                  header: t("tables.amount"),
                  render: (row) => <span className="font-latin">{formatMoney(row.amount)}</span>,
                },
                {
                  id: "date",
                  header: t("tables.date"),
                  render: (row) => (
                    <span className="font-latin">{formatCairoDateTime(row.createdAt, locale)}</span>
                  ),
                },
              ]}
              emptyContent={
                <EmptyState
                  description={t("statement.emptyLedger")}
                  icon="file"
                  title={t("statement.emptyLedger")}
                />
              }
              getRowKey={(row) => row.id}
              label={t("tables.latestLedgerTitle")}
              loading={loadingLedger}
              loadingContent={<Skeleton className="h-32 w-full" />}
              rows={ledgerEntries}
            />
          </Stack>
        </CardBody>
      </Card>
    </Stack>
  );
}

/** Renders the paginated, read-only finance ledger table for the statement screen. */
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
  const locale = getFormattingLocale(i18n.language);

  return (
    <Stack spacing="md">
      <Text tone="muted">{t("finance:tables.readOnlyNote")}</Text>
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
