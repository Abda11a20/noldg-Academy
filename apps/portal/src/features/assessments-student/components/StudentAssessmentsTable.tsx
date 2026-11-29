import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  Link,
  Pagination,
  Skeleton,
  type DataColumn,
} from "@noldg/ui";
import type {
  StudentAssessmentList,
  StudentAssessmentSummary,
} from "@noldg/api/contracts/attempts";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { STUDENT_ASSESSMENT_PAGE_SIZES } from "../constants";
import { getStudentAssessmentIntroPath, getStudentAttemptPath } from "../routes";
import {
  assessmentTypeTone,
  availabilityTone,
  formatAssessmentWindow,
} from "./assessment-display-helpers";

export interface StudentAssessmentsTableProps {
  data: StudentAssessmentList | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  page: number;
  pageSize: number;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

function AssessmentRowAction({ row }: { row: StudentAssessmentSummary }) {
  const { t } = useTranslation("studentAssessments");
  if (row.currentAttemptId) {
    return (
      <Button size="sm" to={getStudentAttemptPath(row.currentAttemptId)} variant="primary">
        {t("list.actions.continue")}
      </Button>
    );
  }
  if (row.availability === "open") {
    return (
      <Button size="sm" to={getStudentAssessmentIntroPath(row.id)} variant="primary">
        {t("list.actions.start")}
      </Button>
    );
  }
  if (row.availability === "submitted") {
    return (
      <Button size="sm" to={getStudentAssessmentIntroPath(row.id)} variant="secondary">
        {t("list.actions.viewResult")}
      </Button>
    );
  }
  if (row.availability === "upcoming") {
    return <Badge tone="info">{t("list.actions.opensSoon")}</Badge>;
  }
  if (row.attemptsUsed === 0) {
    return (
      <div className="flex flex-wrap items-center gap-1.5">
        <Badge tone="neutral">{t("list.actions.notTaken")}</Badge>
        <Badge tone="neutral">{t("list.actions.closed")}</Badge>
      </div>
    );
  }
  return (
    <Button size="sm" to={getStudentAssessmentIntroPath(row.id)} variant="secondary">
      {t("list.actions.viewResult")}
    </Button>
  );
}

/** Renders the responsive table, status badges, actions, and pagination for student assessments.
 * @param props Query result state, paging values, and retry/paging callbacks.
 */
export function StudentAssessmentsTable({
  data,
  isPending,
  isError,
  error,
  page,
  pageSize,
  onRetry,
  onPageChange,
  onPageSizeChange,
}: StudentAssessmentsTableProps) {
  const { t, i18n } = useTranslation("studentAssessments");
  const { t: tCommon } = useTranslation("common");

  const columns = useMemo<readonly DataColumn<StudentAssessmentSummary>[]>(
    () => [
      {
        id: "title",
        header: t("list.columns.title"),
        render: (row) => <Link to={getStudentAssessmentIntroPath(row.id)}>{row.title}</Link>,
      },
      {
        id: "type",
        header: t("list.columns.type"),
        render: (row) => (
          <Badge size="sm" tone={assessmentTypeTone(row.type)}>
            {t(`types.${row.type}`)}
          </Badge>
        ),
      },
      {
        id: "course",
        header: t("list.columns.course"),
        render: (row) => row.course.name,
      },
      {
        id: "teacher",
        header: t("list.columns.teacher"),
        render: (row) => row.teacher.name,
      },
      {
        id: "window",
        header: t("list.columns.window"),
        render: (row) =>
          formatAssessmentWindow(row.windowStart, row.windowEnd, i18n.language, {
            range: (start, end) => t("list.windowRange", { start, end }),
            startsAt: (start) => t("list.windowStartsAt", { start }),
            endsAt: (end) => t("list.windowEndsAt", { end }),
            openEnded: t("list.windowOpenEnded"),
          }),
      },
      {
        id: "availability",
        header: t("list.columns.availability"),
        render: (row) => (
          <Badge size="sm" tone={availabilityTone(row.availability)}>
            {t(`availability.${row.availability}`)}
          </Badge>
        ),
      },
      {
        id: "attempts",
        header: t("list.columns.attempts"),
        render: (row) =>
          t("list.attemptsFraction", { used: row.attemptsUsed, max: row.maxAttempts }),
      },
    ],
    [i18n.language, t],
  );

  const errorContent = isError ? (
    isForbiddenError(error) ? (
      <ErrorState description={t("list.forbiddenDescription")} title={t("list.forbiddenTitle")} />
    ) : (
      <ErrorState
        description={t("list.loadErrorDescription")}
        onRetry={onRetry}
        retryLabel={tCommon("retry")}
        title={t("list.loadErrorTitle")}
      />
    )
  ) : undefined;

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        actionColumnLabel={t("list.columns.action")}
        columns={columns}
        emptyContent={
          <EmptyState
            description={t("list.emptyDescription")}
            icon="file"
            title={t("list.emptyTitle")}
          />
        }
        errorContent={errorContent}
        getRowKey={(row) => row.id}
        label={t("list.tableLabel")}
        loading={isPending}
        loadingContent={<Skeleton height="lg" />}
        rowActions={(row) => <AssessmentRowAction row={row} />}
        rows={data?.items ?? []}
      />
      {data && data.total > 0 ? (
        <Pagination
          nextLabel={tCommon("pagination.next")}
          onPageChange={onPageChange}
          onPageSizeChange={onPageSizeChange}
          page={page}
          pageLabel={tCommon("pagination.label")}
          pageSize={pageSize}
          pageSizeLabel={tCommon("pagination.pageSize")}
          pageSizeOptions={STUDENT_ASSESSMENT_PAGE_SIZES}
          pageSizePlaceholder={String(pageSize)}
          pageStatus={(current, count) =>
            tCommon("pagination.status", { page: current, pageCount: count })
          }
          previousLabel={tCommon("pagination.previous")}
          total={data.total}
        />
      ) : null}
    </div>
  );
}
