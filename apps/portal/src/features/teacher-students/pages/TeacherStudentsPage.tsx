import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Container,
  DataTable,
  EmptyState,
  ErrorState,
  Heading,
  Link,
  Pagination,
  Skeleton,
  Stack,
  Text,
  type DataColumn,
  type SelectOption,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type {
  TeacherStudentActivity,
  TeacherStudentListQuery,
  TeacherStudentSummary,
} from "@noldg/api/contracts/teacher-students";
import { listTeacherStudents } from "@noldg/api/endpoints/teacher-students";
import { AppError } from "@noldg/api/errors";
import { getTeacherStudentPath } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";
import { TeacherStudentsFilters } from "../components/TeacherStudentsFilters";
import { TEACHER_STUDENTS_QUERY_KEYS } from "../teacher-students-query-keys";

const PAGE_SIZE = 20;
const COURSE_OPTIONS_PAGE_SIZE = 100;

function readPage(raw: string | null): number {
  const parsed = Number(raw);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : 1;
}

function readActivity(raw: string | null): TeacherStudentActivity | undefined {
  return raw === "active" || raw === "inactive" ? raw : undefined;
}

function readListParams(searchParams: URLSearchParams) {
  const q = searchParams.get("q") ?? "";
  const courseId = searchParams.get("courseId") ?? "";
  const activity = readActivity(searchParams.get("activity"));
  const page = readPage(searchParams.get("page"));
  const query: Partial<TeacherStudentListQuery> = { page, pageSize: PAGE_SIZE };
  if (q) query.q = q;
  if (courseId) query.courseId = courseId;
  if (activity) query.activity = activity;
  return {
    q,
    courseId,
    activity: activity ?? "",
    page,
    hasFilters: Boolean(q || courseId || activity),
    query,
  };
}

function useStudentColumns(locale: "ar-EG" | "en-EG"): DataColumn<TeacherStudentSummary>[] {
  const { t } = useTranslation("teacherStudents");
  return [
    {
      id: "student",
      header: t("list.columns.student"),
      render: (row) => <Text className="font-medium">{row.displayName}</Text>,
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
        <Badge size="sm" tone={row.activity === "active" ? "success" : "neutral"}>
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

function useCourseOptions(enabled: boolean): SelectOption[] {
  const query = useQuery({
    queryKey: TEACHER_STUDENTS_QUERY_KEYS.courseOptions,
    queryFn: ({ signal }) =>
      listTeacherStudents({ page: 1, pageSize: COURSE_OPTIONS_PAGE_SIZE }, signal),
    enabled,
  });
  const byId = new Map<string, string>();
  for (const student of query.data?.items ?? []) {
    for (const course of student.courses) byId.set(course.id, course.title);
  }
  return [...byId.entries()].map(([value, label]) => ({ value, label }));
}

/** Teacher's enrolled students: display name, track, courses, activity — never contact details. */
export function TeacherStudentsPage() {
  const { t, i18n } = useTranslation(["teacherStudents", "common"]);
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const [searchParams, setSearchParams] = useSearchParams();
  const params = readListParams(searchParams);
  const enabled = capabilities.teacherStudents;
  const columns = useStudentColumns(locale);
  const courseOptions = useCourseOptions(enabled);

  const studentsQuery = useQuery({
    queryKey: TEACHER_STUDENTS_QUERY_KEYS.list(params.query),
    queryFn: ({ signal }) => listTeacherStudents(params.query, signal),
    enabled,
  });

  const onUpdate = (updates: Record<string, string | null>) => {
    const next = new URLSearchParams(searchParams);
    for (const [key, value] of Object.entries(updates)) {
      if (!value) next.delete(key);
      else next.set(key, value);
    }
    setSearchParams(next, { replace: true });
  };
  const data = studentsQuery.data ?? { items: [], total: 0 };

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <Stack spacing="sm">
          <Heading level={1}>{t("teacherStudents:list.title")}</Heading>
          <Text tone="muted">{t("teacherStudents:list.subtitle")}</Text>
        </Stack>

        {!enabled ? (
          <Alert tone="info">{t("teacherStudents:list.unavailable")}</Alert>
        ) : (
          <>
            <TeacherStudentsFilters
              activity={params.activity}
              courseId={params.courseId}
              courseOptions={courseOptions}
              hasFilters={params.hasFilters}
              onUpdate={onUpdate}
              q={params.q}
            />
            <DataTable
              actionColumnLabel={t("teacherStudents:list.columns.actions")}
              columns={columns}
              emptyContent={
                <EmptyState
                  description={
                    params.hasFilters
                      ? t("teacherStudents:list.emptyFilteredBody")
                      : t("teacherStudents:list.emptyBody")
                  }
                  icon="users"
                  title={
                    params.hasFilters
                      ? t("teacherStudents:list.emptyFilteredTitle")
                      : t("teacherStudents:list.emptyTitle")
                  }
                />
              }
              errorContent={
                studentsQuery.isError ? (
                  <StudentsErrorView
                    error={studentsQuery.error}
                    onRetry={() => void studentsQuery.refetch()}
                  />
                ) : undefined
              }
              getRowKey={(row) => row.id}
              label={t("teacherStudents:list.tableLabel")}
              loading={studentsQuery.isLoading}
              loadingContent={
                <Stack spacing="sm">
                  <Skeleton height="lg" />
                  <Skeleton height="lg" />
                </Stack>
              }
              rowActions={(row) => (
                <Link to={getTeacherStudentPath(row.id)}>
                  {t("teacherStudents:common.openDetail")}
                </Link>
              )}
              rows={data.items}
            />
            {data.total > PAGE_SIZE ? (
              <Pagination
                nextLabel={t("common:pagination.next")}
                onPageChange={(nextPage) => onUpdate({ page: String(nextPage) })}
                onPageSizeChange={() => undefined}
                page={params.page}
                pageLabel={t("common:pagination.label")}
                pageSize={PAGE_SIZE}
                pageSizeLabel={t("common:pagination.pageSize")}
                pageSizeOptions={[PAGE_SIZE]}
                pageSizePlaceholder={String(PAGE_SIZE)}
                pageStatus={(current, count) =>
                  t("common:pagination.status", { page: current, pageCount: count })
                }
                previousLabel={t("common:pagination.previous")}
                total={data.total}
              />
            ) : null}
          </>
        )}
      </Stack>
    </Container>
  );
}
