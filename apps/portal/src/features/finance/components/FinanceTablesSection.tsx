import { useTranslation } from "react-i18next";
import {
  Badge,
  DataTable,
  EditorialRow,
  EmptyState,
  Heading,
  Link,
  SectionHeader,
  Skeleton,
  Stack,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import type {
  FinanceLedgerEntry,
  FinanceLedgerEntryType,
  FinanceTeacherBreakdown,
} from "@noldg/api/contracts/finance";
import { formatMoney, formatNumber, getFormattingLocale } from "../../../shared/i18n/formatting";
import { getAdminFinanceTeacherPath } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";
import { buildStatementLink, type FinanceFilterState } from "../period-utils";

/** Maps a finance ledger entry type to a semantic badge tone. */
function getLedgerTypeTone(type: FinanceLedgerEntryType): "success" | "info" | "neutral" {
  if (type === "sale") return "success";
  if (type === "platform_fee") return "info";
  return "neutral";
}

function MobileFinanceTables({
  teacherRows,
  ledgerEntries,
  loadingTeachers,
  loadingLedger,
  filters,
  periodSearch,
}: {
  teacherRows: FinanceTeacherBreakdown["rows"];
  ledgerEntries: readonly FinanceLedgerEntry[];
  loadingTeachers: boolean;
  loadingLedger: boolean;
  filters: FinanceFilterState;
  periodSearch: string;
}) {
  const { t } = useTranslation("finance");
  return (
    <Stack spacing="lg">
      <section>
        <SectionHeader
          action={
            <Link
              className="border-b border-border-strong pb-0.5 text-xs text-foreground no-underline"
              to={buildStatementLink(filters, { tab: "teachers" })}
            >
              {t("dashboard.openStatement")}
            </Link>
          }
          level={3}
          title={t("tables.topTeachersTitle")}
        />
        {loadingTeachers ? (
          <Skeleton className="h-24 w-full" />
        ) : teacherRows.length === 0 ? (
          <EmptyState
            description={t("statement.emptyTeachers")}
            icon="users"
            title={t("statement.emptyTeachers")}
          />
        ) : (
          teacherRows
            .slice(0, 10)
            .map((row) => (
              <EditorialRow
                key={row.id}
                subtitle={`${t("tables.studentsCount")}: ${formatNumber(row.studentsCount)}`}
                title={row.name}
                to={getAdminFinanceTeacherPath(row.id, periodSearch)}
                trailing={
                  <span className="font-display text-sm font-bold tabular-nums text-foreground">
                    {formatMoney(row.amount)}
                  </span>
                }
              />
            ))
        )}
      </section>

      <section>
        <SectionHeader
          action={
            <Link
              className="border-b border-border-strong pb-0.5 text-xs text-foreground no-underline"
              to={buildStatementLink(filters, { tab: "ledger" })}
            >
              {t("dashboard.openStatement")}
            </Link>
          }
          level={3}
          title={t("tables.latestLedgerTitle")}
        />
        <Text className="mb-2" size="sm" tone="muted">
          {t("tables.readOnlyNote")}
        </Text>
        {loadingLedger ? (
          <Skeleton className="h-24 w-full" />
        ) : ledgerEntries.length === 0 ? (
          <EmptyState
            description={t("statement.emptyLedger")}
            icon="file"
            title={t("statement.emptyLedger")}
          />
        ) : (
          ledgerEntries.map((row) => (
            <EditorialRow
              key={row.id}
              subtitle={`${row.orderNumber} · ${row.teacher.name}`}
              title={t(`entryTypes.${row.type}`)}
              trailing={
                <span className="font-display text-sm font-bold tabular-nums text-foreground">
                  {formatMoney(row.amount)}
                </span>
              }
            />
          ))
        )}
      </section>
    </Stack>
  );
}

/** Renders the separated Desktop SurfacePanel and Mobile hairline top-teachers and ledger previews. */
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
  const isMobile = useLayoutMode() === "mobile";
  const locale = getFormattingLocale(i18n.language);
  const periodSearch = new URLSearchParams({ from: filters.from, to: filters.to }).toString();

  if (isMobile) {
    return (
      <MobileFinanceTables
        filters={filters}
        ledgerEntries={ledgerEntries}
        loadingLedger={loadingLedger}
        loadingTeachers={loadingTeachers}
        periodSearch={periodSearch}
        teacherRows={teacherRows}
      />
    );
  }

  return (
    <Stack spacing="lg">
      <SurfacePanel className="overflow-hidden" padded={false}>
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-5 py-4">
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
      </SurfacePanel>

      <SurfacePanel className="overflow-hidden" padded={false}>
        <div className="space-y-1 border-b border-border px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Heading level={2} size="md">
              {t("tables.latestLedgerTitle")}
            </Heading>
            <Link to={buildStatementLink(filters, { tab: "ledger" })}>
              {t("dashboard.openStatement")}
            </Link>
          </div>
          <Text size="sm" tone="muted">
            {t("tables.readOnlyNote")}
          </Text>
        </div>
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
      </SurfacePanel>
    </Stack>
  );
}
