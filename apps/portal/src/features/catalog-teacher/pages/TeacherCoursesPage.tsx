import { useState, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Container,
  DataTable,
  EditorialHighlight,
  EditorialRow,
  EmptyState,
  ErrorState,
  Heading,
  Icon,
  Link,
  Pagination,
  SegmentTabs,
  Skeleton,
  SurfacePanel,
} from "@noldg/ui";
import type { DataColumn } from "@noldg/ui";
import type { CatalogCourse } from "@noldg/api/contracts/catalog";
import { useListUrlState } from "../../../shared/navigation/useListUrlState";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { useCatalogQueries } from "../hooks/useCatalogQueries";
import { formatNumber } from "../../../shared/i18n/formatting";
import { getTeacherCoursePath } from "../../../shared/navigation/routes";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { CATALOG_PAGE_SIZE_OPTIONS } from "../constants";

type CourseStatusFilter = "all" | "active" | "inactive";

function statusTone(status: CatalogCourse["status"]): "primary" | "neutral" {
  return status === "active" ? "primary" : "neutral";
}

function CoursesErrorCard({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation(["catalog", "errors"]);
  const forbidden = isForbiddenError(error);
  return (
    <ErrorState
      description={forbidden ? t("errors:forbidden") : t("errors:requestFailed")}
      onRetry={onRetry}
      retryLabel={t("catalog:retry")}
      title={forbidden ? t("errors:forbidden") : t("catalog:coursesLoadError")}
    />
  );
}

function TeacherCoursesMobileList({
  items,
  loading,
  isError,
  error,
  onRetry,
}: {
  items: readonly CatalogCourse[];
  loading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const { t } = useTranslation(["catalog", "errors"]);
  const [filter, setFilter] = useState<CourseStatusFilter>("all");

  if (loading) return <Skeleton height="lg" />;
  if (isError) return <CoursesErrorCard error={error} onRetry={onRetry} />;

  const filtered = filter === "all" ? items : items.filter((course) => course.status === filter);

  return (
    <div className="space-y-4 pb-6">
      <Heading className="text-3xl" level={1} size="xl">
        {t("catalog:coursesTitle")}
      </Heading>
      <SegmentTabs
        items={[
          { value: "all", label: t("catalog:allStatuses") },
          { value: "active", label: t("catalog:active") },
          { value: "inactive", label: t("catalog:inactive") },
        ]}
        label={t("catalog:statusFilter")}
        onValueChange={(value) => setFilter(value as CourseStatusFilter)}
        value={filter}
      />
      {filtered.length === 0 ? (
        <EmptyState
          description={t("catalog:coursesEmptyDescription")}
          icon="book"
          title={t("catalog:coursesEmptyTitle")}
        />
      ) : (
        <div>
          {filtered.map((course) => {
            const lessonSummary =
              course.lessonCount === undefined
                ? t("catalog:countsUnavailable")
                : `${formatNumber(course.lessonCount)} ${t("catalog:courseCounts")}`;
            return (
              <EditorialRow
                key={course.id}
                subtitle={`${course.track.name} · ${lessonSummary}`}
                title={course.subject.name}
                to={getTeacherCoursePath(course.id)}
                trailing={
                  <div className="flex items-center gap-2">
                    <Badge size="sm" tone={statusTone(course.status)}>
                      {course.status
                        ? t(`catalog:${course.status}`)
                        : t("catalog:countsUnavailable")}
                    </Badge>
                    <Icon color="muted" direction="auto" name="chevronEnd" size="sm" />
                  </div>
                }
              />
            );
          })}
        </div>
      )}
    </div>
  );
}

function TeacherCoursesDesktopView({
  courses,
  pagination,
}: {
  courses: ReturnType<typeof useCatalogQueries>["courses"];
  pagination: ReactNode;
}) {
  const { t } = useTranslation(["catalog", "errors"]);
  const columns: DataColumn<CatalogCourse>[] = [
    {
      id: "subject",
      header: t("catalog:subject"),
      render: (course) => (
        <span className="font-display font-bold text-foreground">{course.subject.name}</span>
      ),
    },
    {
      id: "track",
      header: t("catalog:track"),
      render: (course) => `${course.track.name} · ${course.track.grade}`,
    },
    {
      id: "counts",
      header: t("catalog:courseCounts"),
      render: (course) =>
        course.lessonCount === undefined
          ? t("catalog:countsUnavailable")
          : formatNumber(course.lessonCount),
    },
    {
      id: "status",
      header: t("catalog:courseStatus"),
      render: (course) => (
        <Badge size="sm" tone={statusTone(course.status)}>
          {course.status ? t(`catalog:${course.status}`) : t("catalog:countsUnavailable")}
        </Badge>
      ),
    },
  ];

  return (
    <Container size="lg">
      <section className="space-y-6">
        <header>
          <Heading className="text-3xl" level={1} size="xl">
            <EditorialHighlight>{t("catalog:coursesTitle")}</EditorialHighlight>
          </Heading>
        </header>
        <SurfacePanel className="overflow-hidden" padded={false}>
          <div className="p-5">
            <DataTable
              columns={columns}
              emptyContent={
                <EmptyState
                  description={t("catalog:coursesEmptyDescription")}
                  icon="book"
                  title={t("catalog:coursesEmptyTitle")}
                />
              }
              errorContent={
                courses.isError ? (
                  <CoursesErrorCard error={courses.error} onRetry={() => void courses.refetch()} />
                ) : undefined
              }
              getRowKey={(course) => course.id}
              label={t("catalog:coursesTitle")}
              loading={courses.isPending}
              loadingContent={<Skeleton />}
              rowActions={(course) => (
                <Link className="font-semibold" to={getTeacherCoursePath(course.id)}>
                  {t("catalog:openCourse")}
                </Link>
              )}
              rows={courses.data?.items ?? []}
            />
          </div>
          <div className="border-t border-border bg-surface-muted/40 px-5 py-3">{pagination}</div>
        </SurfacePanel>
      </section>
    </Container>
  );
}

/** Displays approved teacher courses with separated Mobile editorial list and Desktop SurfacePanel table. */
export function TeacherCoursesPage() {
  const { t } = useTranslation(["common"]);
  const layoutMode = useLayoutMode();
  const { state, setPage, setPageSize } = useListUrlState();
  const { courses } = useCatalogQueries(undefined, state);
  const items = courses.data?.items ?? [];
  const total = courses.data?.total ?? 0;
  const page = courses.data?.page ?? state.page;

  const pagination = (
    <Pagination
      nextLabel={t("common:pagination.next")}
      onPageChange={setPage}
      onPageSizeChange={setPageSize}
      page={page}
      pageLabel={t("common:pagination.label")}
      pageSize={state.pageSize}
      pageSizeLabel={t("common:pagination.pageSize")}
      pageSizeOptions={CATALOG_PAGE_SIZE_OPTIONS}
      pageSizePlaceholder={t("common:pagination.pageSize")}
      pageStatus={(currentPage, pageCount) =>
        t("common:pagination.status", { page: currentPage, pageCount })
      }
      previousLabel={t("common:pagination.previous")}
      total={total}
    />
  );

  if (layoutMode === "mobile") {
    return (
      <section className="space-y-4">
        <TeacherCoursesMobileList
          error={courses.error}
          isError={courses.isError}
          items={items}
          loading={courses.isPending}
          onRetry={() => void courses.refetch()}
        />
        {total > state.pageSize ? pagination : null}
      </section>
    );
  }

  return <TeacherCoursesDesktopView courses={courses} pagination={pagination} />;
}
