import { useTranslation } from "react-i18next";
import {
  Badge,
  DataTable,
  EmptyState,
  ErrorState,
  Link,
  Pagination,
  Skeleton,
  Stack,
  SurfacePanel,
  Text,
  type DataColumn,
} from "@noldg/ui";
import type { TeacherStudentSummary } from "@noldg/api/contracts/teacher-students";
import { AppError } from "@noldg/api/errors";
import { getTeacherStudentPath } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

function StudentsErrorView({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation("teacherStudents");
  if (error instanceof AppError && error.status === 403) {
    return <ErrorState description={t("list.forbiddenBody")} title={t("list.forbiddenTitle")} />;
  }
  return (
    <ErrorState
      description={t("list.errorBody")}
      onRetry={onRetry}
      retryLabel={t("common.retry")}
      title={t("list.errorTitle")}
    />
  );
}

function useStudentColumns(locale: "ar-EG" | "en-EG"): DataColumn<TeacherStudentSummary>[] {
  const { t } = useTranslation("teacherStudents");
  return [
    {
      id: "student",
      header: t("list.columns.student"),
      render: (row) => (
        <div className="flex items-center gap-3">
          <span
            aria-hidden="true"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
          >
            {row.displayName.slice(0, 1)}
          </span>
          <Text className="font-semibold text-foreground">{row.displayName}</Text>
        </div>
      ),
    },
    {
      id: "track",
      header: t("list.columns.track"),
      render: (row) => row.track?.name ?? t("common.notAvailable"),
    },
    {
      id: "courses",
      header: t("list.columns.courses"),
      render: (row) => row.courses.map((course) => course.title).join(" · "),
    },
    {
      id: "activity",
      header: t("list.columns.activity"),
      render: (row) => (
        <Badge size="sm" tone={row.activity === "active" ? "primary" : "neutral"}>
          {t(`list.activity.${row.activity}`)}
        </Badge>
      ),
    },
    {
      id: "lastActivity",
      header: t("list.columns.lastActivity"),
      render: (row) =>
        row.lastActivityAt
          ? formatCairoDateTime(row.lastActivityAt, locale)
          : t("common.notAvailable"),
    },
  ];
}

/** Elevated desktop students table matching the teacher desktop reference (zero PII exposure). */
export function TeacherStudentsDesktopTable({
  data,
  hasFilters,
  locale,
  page,
  pageSize,
  isLoading,
  isError,
  error,
  onRetry,
  onPageChange,
}: {
  data: { items: TeacherStudentSummary[]; total: number };
  hasFilters: boolean;
  locale: "ar-EG" | "en-EG";
  page: number;
  pageSize: number;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  onPageChange: (nextPage: number) => void;
}) {
  const { t } = useTranslation(["teacherStudents", "common"]);
  const columns = useStudentColumns(locale);
  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <div className="p-5">
        <DataTable
          actionColumnLabel={t("teacherStudents:list.columns.actions")}
          columns={columns}
          emptyContent={
            <EmptyState
              description={
                hasFilters
                  ? t("teacherStudents:list.emptyFilteredBody")
                  : t("teacherStudents:list.emptyBody")
              }
              icon="users"
              title={
                hasFilters
                  ? t("teacherStudents:list.emptyFilteredTitle")
                  : t("teacherStudents:list.emptyTitle")
              }
            />
          }
          errorContent={isError ? <StudentsErrorView error={error} onRetry={onRetry} /> : undefined}
          getRowKey={(row) => row.id}
          label={t("teacherStudents:list.tableLabel")}
          loading={isLoading}
          loadingContent={
            <Stack spacing="sm">
              <Skeleton height="lg" />
              <Skeleton height="lg" />
            </Stack>
          }
          rowActions={(row) => (
            <Link className="font-semibold" to={getTeacherStudentPath(row.id)}>
              {t("teacherStudents:common.openDetail")}
            </Link>
          )}
          rows={data.items}
        />
      </div>
      {data.total > pageSize ? (
        <div className="border-t border-border bg-surface-muted/40 px-5 py-3">
          <Pagination
            nextLabel={t("common:pagination.next")}
            onPageChange={onPageChange}
            onPageSizeChange={() => undefined}
            page={page}
            pageLabel={t("common:pagination.label")}
            pageSize={pageSize}
            pageSizeLabel={t("common:pagination.pageSize")}
            pageSizeOptions={[pageSize]}
            pageSizePlaceholder={String(pageSize)}
            pageStatus={(current, count) =>
              t("common:pagination.status", { page: current, pageCount: count })
            }
            previousLabel={t("common:pagination.previous")}
            total={data.total}
          />
        </div>
      ) : null}
    </SurfacePanel>
  );
}
