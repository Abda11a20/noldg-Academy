import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  DataTable,
  EditorialRow,
  EmptyState,
  Link,
  SearchField,
  Select,
  Skeleton,
  Stack,
  SurfacePanel,
  Tabs,
  TextField,
} from "@noldg/ui";
import type { FinanceLedgerEntryType, FinanceTeacherBreakdown } from "@noldg/api/contracts/finance";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { getAdminFinanceTeacherPath } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";

export type StatementTab = "teachers" | "students" | "ledger";

function StatementTeachersTab({
  isMobile,
  teacherRows,
  loadingTeachers,
  periodSearch,
}: {
  isMobile: boolean;
  teacherRows: FinanceTeacherBreakdown["rows"];
  loadingTeachers: boolean;
  periodSearch: string;
}) {
  const { t } = useTranslation("finance");
  if (isMobile) {
    if (loadingTeachers) return <Skeleton className="h-40 w-full" />;
    if (teacherRows.length === 0) {
      return (
        <EmptyState
          description={t("statement.emptyTeachers")}
          icon="users"
          title={t("statement.emptyTeachers")}
        />
      );
    }
    return (
      <div>
        {teacherRows.map((row) => (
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
        ))}
      </div>
    );
  }
  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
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
            render: (row) => <span className="font-latin">{formatNumber(row.studentsCount)}</span>,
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
        label={t("statement.tabs.teachers")}
        loading={loadingTeachers}
        loadingContent={<Skeleton className="h-40 w-full" />}
        rows={teacherRows}
      />
    </SurfacePanel>
  );
}

/** Renders the three statement tabs (By teacher, By student, Read-only ledger). */
export function FinanceStatementTabs({
  tab,
  teacherRows,
  loadingTeachers,
  periodSearch,
  studentId,
  orderNumber,
  entryType,
  ledgerPanel,
  onPatch,
}: {
  tab: StatementTab;
  teacherRows: FinanceTeacherBreakdown["rows"];
  loadingTeachers: boolean;
  periodSearch: string;
  studentId: string;
  orderNumber: string;
  entryType: FinanceLedgerEntryType | undefined;
  ledgerPanel: ReactNode;
  onPatch: (updates: Record<string, string | undefined>) => void;
}) {
  const { t } = useTranslation("finance");
  const isMobile = useLayoutMode() === "mobile";
  return (
    <Tabs
      items={[
        {
          value: "teachers",
          label: t("statement.tabs.teachers"),
          content: (
            <StatementTeachersTab
              isMobile={isMobile}
              loadingTeachers={loadingTeachers}
              periodSearch={periodSearch}
              teacherRows={teacherRows}
            />
          ),
        },
        {
          value: "students",
          label: t("statement.tabs.students"),
          content: (
            <Stack spacing="md">
              <SearchField
                id="finance-student-search"
                label={t("filters.studentSearch")}
                onChange={(event) =>
                  onPatch({ studentId: event.target.value || undefined, page: "1" })
                }
                value={studentId}
                {...(isMobile ? { variant: "underline" as const } : {})}
              />
              {ledgerPanel}
            </Stack>
          ),
        },
        {
          value: "ledger",
          label: t("statement.tabs.ledger"),
          content: (
            <Stack spacing="md">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                <Select
                  id="finance-type-filter"
                  label={t("filters.type")}
                  onValueChange={(value) =>
                    onPatch({ type: value === "__all__" ? undefined : value, page: "1" })
                  }
                  options={[
                    { value: "__all__", label: t("filters.allTypes") },
                    { value: "sale", label: t("entryTypes.sale") },
                    { value: "platform_fee", label: t("entryTypes.platform_fee") },
                    { value: "teacher_share", label: t("entryTypes.teacher_share") },
                  ]}
                  placeholder={t("filters.allTypes")}
                  value={entryType ?? "__all__"}
                />
                <TextField
                  id="finance-order-filter"
                  label={t("filters.orderNumber")}
                  onChange={(event) =>
                    onPatch({ orderNumber: event.target.value || undefined, page: "1" })
                  }
                  placeholder={t("filters.orderNumberPlaceholder")}
                  value={orderNumber}
                />
                <TextField
                  id="finance-ledger-student-filter"
                  label={t("filters.studentSearch")}
                  onChange={(event) =>
                    onPatch({ studentId: event.target.value || undefined, page: "1" })
                  }
                  value={studentId}
                />
              </div>
              {ledgerPanel}
            </Stack>
          ),
        },
      ]}
      label={t("statement.title")}
      onValueChange={(nextTab) => onPatch({ tab: nextTab, page: "1" })}
      value={tab}
    />
  );
}
