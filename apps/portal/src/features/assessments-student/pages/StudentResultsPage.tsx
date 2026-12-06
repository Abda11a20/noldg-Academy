import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Alert, EditorialHighlight, Heading, SurfacePanel } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { MyAttemptListQuery, StudentAssessmentType } from "@noldg/api/contracts/attempts";
import { useListUrlState } from "../../../shared/navigation/useListUrlState";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { STUDENT_RESULT_FILTER_TYPES } from "../constants";
import { useMyAttempts } from "../hooks/useStudentAssessmentQueries";
import { StudentAssessmentsFilters } from "../components/StudentAssessmentsFilters";
import { StudentResultsMobileView } from "../components/StudentResultsMobileView";
import { StudentResultsTable } from "../components/StudentResultsTable";
import {
  buildCourseFilterOptions,
  FILTER_ALL_VALUE,
} from "../components/assessment-display-helpers";

function resolveType(value: string | undefined): StudentAssessmentType | undefined {
  return STUDENT_RESULT_FILTER_TYPES.find((item) => item === value);
}

/** Renders the student's URL-filtered history of submitted attempts across Mobile and Desktop views. */
export function StudentResultsPage() {
  const { t } = useTranslation("studentAssessments");
  const layoutMode = useLayoutMode();
  const list = useListUrlState();
  const type = resolveType(list.state.filters.type);
  const courseId = list.state.filters.courseId || undefined;

  const query = useMemo<MyAttemptListQuery>(
    () => ({
      page: list.state.page,
      pageSize: list.state.pageSize,
      ...(type ? { type } : {}),
      ...(courseId ? { courseId } : {}),
      ...(list.state.search ? { search: list.state.search } : {}),
    }),
    [courseId, list.state.page, list.state.pageSize, list.state.search, type],
  );

  const result = useMyAttempts(query, capabilities.meAttemptsList);

  const updateFilter = (key: "type" | "courseId", value?: string) => {
    const next = { ...list.state.filters };
    if (value) next[key] = value;
    else delete next[key];
    list.setFilters(next);
  };

  const typeOptions = useMemo(
    () => [
      { value: FILTER_ALL_VALUE, label: t("resultsList.allTypes") },
      ...STUDENT_RESULT_FILTER_TYPES.map((item) => ({ value: item, label: t(`types.${item}`) })),
    ],
    [t],
  );

  const courseOptions = useMemo(
    () =>
      buildCourseFilterOptions(
        (result.data?.items ?? []).map((item) => item.course),
        t("resultsList.allCourses"),
        courseId,
      ),
    [courseId, result.data?.items, t],
  );

  if (!capabilities.meAttemptsList) {
    return (
      <section className="flex flex-col gap-5">
        <Heading level={1}>{t("resultsList.title")}</Heading>
        <Alert title={t("resultsList.unavailableTitle")} tone="info">
          {t("resultsList.unavailableDescription")}
        </Alert>
      </section>
    );
  }

  if (layoutMode === "mobile") {
    return (
      <StudentResultsMobileView
        data={result.data}
        error={result.error}
        isError={result.isError}
        isPending={result.isPending}
        onRetry={() => void result.refetch()}
      />
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <Heading className="text-3xl" level={1} size="xl">
        <EditorialHighlight>{t("resultsList.title")}</EditorialHighlight>
      </Heading>
      <SurfacePanel className="space-y-5">
        <StudentAssessmentsFilters
          courseLabel={t("resultsList.courseFilterLabel")}
          courseOptions={courseOptions}
          coursePlaceholder={t("resultsList.allCourses")}
          {...(courseId ? { courseValue: courseId } : {})}
          onCourseChange={(value) => updateFilter("courseId", value)}
          onSearchChange={list.setSearch}
          onTypeChange={(value) => updateFilter("type", value)}
          search={list.state.search}
          searchLabel={t("resultsList.searchLabel")}
          searchPlaceholder={t("resultsList.searchPlaceholder")}
          typeLabel={t("resultsList.typeFilterLabel")}
          typeOptions={typeOptions}
          typePlaceholder={t("resultsList.allTypes")}
          {...(type ? { typeValue: type } : {})}
        />
        <StudentResultsTable
          data={result.data}
          error={result.error}
          isError={result.isError}
          isPending={result.isPending}
          onPageChange={list.setPage}
          onPageSizeChange={list.setPageSize}
          onRetry={() => void result.refetch()}
          page={query.page}
          pageSize={query.pageSize}
        />
      </SurfacePanel>
    </section>
  );
}
