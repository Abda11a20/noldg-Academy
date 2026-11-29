import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  DataTable,
  EmptyState,
  ErrorState,
  Pagination,
  Skeleton,
  Text,
  type DataColumn,
} from "@noldg/ui";
import type { MyAttemptList, MyAttemptSummary } from "@noldg/api/contracts/attempts";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { formatCairoDateTime } from "../../../shared/time/time";
import { STUDENT_ASSESSMENT_PAGE_SIZES } from "../constants";
import { getStudentAttemptResultPath } from "../routes";
import { assessmentTypeTone, getCairoLocale } from "./assessment-display-helpers";

export interface StudentResultsTableProps {
  data: MyAttemptList | undefined;
  isPending: boolean;
  isError: boolean;
  error: unknown;
  page: number;
  pageSize: number;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

/** Renders the student's submitted attempts table with visible server scores and pagination.
 * @param props Query result state, paging values, and retry/paging callbacks.
 */
export function StudentResultsTable({
  data,
  isPending,
  isError,
  error,
  page,
  pageSize,
  onRetry,
  onPageChange,
  onPageSizeChange,
}: StudentResultsTableProps) {
  const { t, i18n } = useTranslation("studentAssessments");
  const { t: tCommon } = useTranslation("common");
  const locale = getCairoLocale(i18n.language);

  const columns = useMemo<readonly DataColumn<MyAttemptSummary>[]>(
    () => [
      {
        id: "assessment",
        header: t("resultsList.columns.assessment"),
        render: (row) => row.assessmentTitle,
      },
      {
        id: "type",
        header: t("resultsList.columns.type"),
        render: (row) => (
          <Badge size="sm" tone={assessmentTypeTone(row.type)}>
            {t(`types.${row.type}`)}
          </Badge>
        ),
      },
      {
        id: "course",
        header: t("resultsList.columns.course"),
        render: (row) => row.course.name,
      },
      {
        id: "submittedAt",
        header: t("resultsList.columns.submittedAt"),
        render: (row) => formatCairoDateTime(row.submittedAt, locale),
      },
      {
        id: "score",
        header: t("resultsList.columns.score"),
        render: (row) =>
          row.resultsVisible && row.score !== undefined && row.total !== undefined ? (
            <Badge size="sm" tone="success">
              {t("result.scoreValue", { score: row.score, total: row.total })}
            </Badge>
          ) : (
            <Text size="sm" tone="muted">
              {t("resultsList.scoreHidden")}
            </Text>
          ),
      },
    ],
    [locale, t],
  );

  const errorContent = isError ? (
    isForbiddenError(error) ? (
      <ErrorState
        description={t("resultsList.forbiddenDescription")}
        title={t("resultsList.forbiddenTitle")}
      />
    ) : (
      <ErrorState
        description={t("resultsList.loadErrorDescription")}
        onRetry={onRetry}
        retryLabel={tCommon("retry")}
        title={t("resultsList.loadErrorTitle")}
      />
    )
  ) : undefined;

  return (
    <div className="flex flex-col gap-4">
      <DataTable
        actionColumnLabel={t("resultsList.columns.action")}
        columns={columns}
        emptyContent={
          <EmptyState
            description={t("resultsList.emptyDescription")}
            icon="graduationCap"
            title={t("resultsList.emptyTitle")}
          />
        }
        errorContent={errorContent}
        getRowKey={(row) => row.id}
        label={t("resultsList.tableLabel")}
        loading={isPending}
        loadingContent={<Skeleton height="lg" />}
        rowActions={(row) => (
          <Button size="sm" to={getStudentAttemptResultPath(row.id)} variant="secondary">
            {t("resultsList.viewDetail")}
          </Button>
        )}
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
