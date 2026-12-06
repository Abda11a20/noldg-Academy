import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useParams, useSearchParams } from "react-router";
import {
  Button,
  Container,
  DataTable,
  EditorialHighlight,
  EditorialRow,
  EmptyState,
  ErrorState,
  Heading,
  Link,
  Skeleton,
  Stack,
  SurfacePanel,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { FinanceTeacherStatement } from "@noldg/api/contracts/finance";
import { getFinanceTeacherStatement } from "@noldg/api/endpoints/finance";
import { AppError } from "@noldg/api/errors";
import { SuperAdminGuard } from "../../../shared/auth/SuperAdminGuard";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { FINANCE_QUERY_KEYS } from "../finance-query-keys";

function TeacherStatementBody({ data }: { data: FinanceTeacherStatement }) {
  const { t } = useTranslation("finance");
  const isMobile = useLayoutMode() === "mobile";

  if (isMobile) {
    return (
      <>
        <div className="space-y-3 border-y border-border-strong py-4">
          <div>
            <div className="text-xs font-medium text-foreground-muted">
              {t("summary.grossSales")}
            </div>
            <div className="mt-1 font-display text-3xl font-bold tabular-nums text-foreground">
              {formatMoney(data.grossSales)}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 border-t border-border pt-3">
            <div className="min-w-0">
              <div className="text-xs text-foreground-muted">{t("summary.platformFee")}</div>
              <div className="mt-0.5 truncate font-display text-base font-bold tabular-nums text-foreground">
                {formatMoney(data.platformFee)}
              </div>
            </div>
            <div className="min-w-0">
              <div className="text-xs text-foreground-muted">{t("summary.teachersShare")}</div>
              <div className="mt-0.5 truncate font-display text-base font-bold tabular-nums text-foreground">
                {formatMoney(data.teachersShare)}
              </div>
            </div>
          </div>
        </div>
        {data.students.length === 0 ? (
          <EmptyState
            description={t("teacherDetail.emptyStudents")}
            icon="users"
            title={t("teacherDetail.emptyStudents")}
          />
        ) : (
          <div>
            {data.students.map((row) => (
              <EditorialRow
                key={row.studentId}
                subtitle={`${t("tables.ordersCount")}: ${formatNumber(row.ordersCount)}`}
                title={row.studentDisplayName}
                trailing={
                  <span className="font-display text-sm font-bold tabular-nums text-foreground">
                    {formatMoney(row.amount)}
                  </span>
                }
              />
            ))}
          </div>
        )}
      </>
    );
  }

  return (
    <>
      <SurfacePanel
        className="grid grid-cols-1 divide-y divide-border sm:grid-cols-3 sm:divide-x sm:divide-y-0"
        padded={false}
      >
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-foreground-muted">{t("summary.grossSales")}</div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
            {formatMoney(data.grossSales)}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-foreground-muted">
            {t("summary.platformFee")}
          </div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
            {formatMoney(data.platformFee)}
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-foreground-muted">
            {t("summary.teachersShare")}
          </div>
          <div className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
            {formatMoney(data.teachersShare)}
          </div>
        </div>
      </SurfacePanel>
      <SurfacePanel className="overflow-hidden" padded={false}>
        <DataTable
          columns={[
            {
              id: "student",
              header: t("tables.student"),
              render: (row) => row.studentDisplayName,
            },
            {
              id: "orders",
              header: t("tables.ordersCount"),
              render: (row) => <span className="font-latin">{formatNumber(row.ordersCount)}</span>,
            },
            {
              id: "amount",
              header: t("tables.amount"),
              render: (row) => <span className="font-latin">{formatMoney(row.amount)}</span>,
            },
          ]}
          emptyContent={
            <EmptyState
              description={t("teacherDetail.emptyStudents")}
              icon="users"
              title={t("teacherDetail.emptyStudents")}
            />
          }
          getRowKey={(row) => row.studentId}
          label={t("teacherDetail.tableLabel")}
          loading={false}
          loadingContent={<Skeleton className="h-32 w-full" />}
          rows={data.students}
        />
      </SurfacePanel>
    </>
  );
}

function TeacherStatementSlot({
  data,
  isError,
  isLoading,
  onRetry,
}: {
  data: FinanceTeacherStatement | undefined;
  isError: boolean;
  isLoading: boolean;
  onRetry: () => void;
}) {
  const { t } = useTranslation(["finance", "common", "errors"]);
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
  if (isLoading) return <Skeleton className="h-48 w-full rounded-md" />;
  return data ? <TeacherStatementBody data={data} /> : null;
}

function TeacherStatementHeader({ isMobile, title }: { isMobile: boolean; title: string }) {
  const { t } = useTranslation("finance");
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
        {isMobile ? title : <EditorialHighlight>{title}</EditorialHighlight>}
      </Heading>
      <Link to={ROUTE_PATHS.adminFinanceStatement}>{t("teacherDetail.backToStatement")}</Link>
    </div>
  );
}

function FinanceTeacherStatementContent() {
  const { t } = useTranslation(["finance", "common", "errors"]);
  const isMobile = useLayoutMode() === "mobile";
  const { teacherId = "" } = useParams();
  const [searchParams] = useSearchParams();
  const from = searchParams.get("from");
  const to = searchParams.get("to");
  const periodQuery = { ...(from ? { from } : {}), ...(to ? { to } : {}) };

  const query = useQuery({
    queryKey: FINANCE_QUERY_KEYS.teacherDetail(teacherId, periodQuery),
    queryFn: ({ signal }) => getFinanceTeacherStatement(teacherId, periodQuery, signal),
    enabled: Boolean(teacherId) && capabilities.financeBreakdown,
  });

  if (!capabilities.financeBreakdown) {
    return (
      <Container size="lg">
        <Stack spacing="lg">
          <Heading level={1} size="lg">
            {t("finance:teacherDetail.title")}
          </Heading>
          <EmptyState
            description={t("finance:dashboard.unavailable")}
            icon="wallet"
            title={t("finance:dashboard.unavailable")}
          />
        </Stack>
      </Container>
    );
  }

  if (query.error instanceof AppError && query.error.status === 403) {
    return (
      <Container size="md">
        <ErrorState description={t("errors:forbidden")} title={t("errors:forbidden")} />
      </Container>
    );
  }

  const title = query.data
    ? `${t("finance:teacherDetail.title")} — ${query.data.teacher.name}`
    : t("finance:teacherDetail.title");

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <TeacherStatementHeader isMobile={isMobile} title={title} />
        <TeacherStatementSlot
          data={query.data}
          isError={query.isError}
          isLoading={query.isLoading}
          onRetry={() => void query.refetch()}
        />
      </Stack>
    </Container>
  );
}

/** Super-admin per-teacher finance statement showing server-supplied totals and per-student breakdown. */
export function FinanceTeacherStatementPage() {
  return (
    <SuperAdminGuard>
      <FinanceTeacherStatementContent />
    </SuperAdminGuard>
  );
}
