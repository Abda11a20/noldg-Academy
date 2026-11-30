import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useParams, useSearchParams } from "react-router";
import {
  Button,
  Container,
  DataTable,
  EmptyState,
  ErrorState,
  Heading,
  Link,
  Skeleton,
  Stack,
  StatCard,
  StatGrid,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { FinanceTeacherStatement } from "@noldg/api/contracts/finance";
import { getFinanceTeacherStatement } from "@noldg/api/endpoints/finance";
import { AppError } from "@noldg/api/errors";
import { SuperAdminGuard } from "../../../shared/auth/SuperAdminGuard";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { FINANCE_QUERY_KEYS } from "../finance-query-keys";

function TeacherStatementBody({ data }: { data: FinanceTeacherStatement }) {
  const { t } = useTranslation("finance");
  return (
    <>
      <StatGrid columns={3}>
        <StatCard label={t("summary.grossSales")} value={formatMoney(data.grossSales)} />
        <StatCard label={t("summary.platformFee")} value={formatMoney(data.platformFee)} />
        <StatCard label={t("summary.teachersShare")} value={formatMoney(data.teachersShare)} />
      </StatGrid>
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
  const { t } = useTranslation(["finance", "common"]);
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

function FinanceTeacherStatementContent() {
  const { t } = useTranslation(["finance", "common"]);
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
        <ErrorState
          description={t("common:superAdminOnlyBody")}
          title={t("common:superAdminOnlyTitle")}
        />
      </Container>
    );
  }

  const title = query.data
    ? `${t("finance:teacherDetail.title")} — ${query.data.teacher.name}`
    : t("finance:teacherDetail.title");

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Heading level={1} size="lg">
            {title}
          </Heading>
          <Link to={ROUTE_PATHS.adminFinanceStatement}>
            {t("finance:teacherDetail.backToStatement")}
          </Link>
        </div>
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
