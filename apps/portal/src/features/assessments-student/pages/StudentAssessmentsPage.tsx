import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { Alert, EditorialHighlight, Heading, SurfacePanel, Tabs, type TabItem } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type {
  StudentAssessmentAvailability,
  StudentAssessmentListQuery,
} from "@noldg/api/contracts/attempts";
import { useListUrlState } from "../../../shared/navigation/useListUrlState";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { STUDENT_ASSESSMENT_FILTER_TYPES, STUDENT_ASSESSMENT_TABS } from "../constants";
import { useStudentAssessments } from "../hooks/useStudentAssessmentQueries";
import { StudentAssessmentsFilters } from "../components/StudentAssessmentsFilters";
import { StudentAssessmentsMobileView } from "../components/StudentAssessmentsMobileView";
import { StudentAssessmentsTable } from "../components/StudentAssessmentsTable";
import {
  buildCourseFilterOptions,
  FILTER_ALL_VALUE,
} from "../components/assessment-display-helpers";

function resolveStatus(value: string | undefined): StudentAssessmentAvailability {
  return STUDENT_ASSESSMENT_TABS.find((tab) => tab === value) ?? "open";
}

function resolveType(value: string | undefined): "exam" | "homework" | undefined {
  return STUDENT_ASSESSMENT_FILTER_TYPES.find((item) => item === value);
}

/** Displays the student's URL-driven assessments list across separated Mobile and Desktop views. */
export function StudentAssessmentsPage() {
  const { t } = useTranslation("studentAssessments");
  const layoutMode = useLayoutMode();
  const list = useListUrlState();
  const status = resolveStatus(list.state.filters.status);
  const type = resolveType(list.state.filters.type);
  const courseId = list.state.filters.courseId || undefined;

  const query = useMemo<StudentAssessmentListQuery>(
    () => ({
      page: list.state.page,
      pageSize: list.state.pageSize,
      status,
      ...(type ? { type } : {}),
      ...(courseId ? { courseId } : {}),
      ...(list.state.search ? { search: list.state.search } : {}),
    }),
    [courseId, list.state.page, list.state.pageSize, list.state.search, status, type],
  );

  const result = useStudentAssessments(query, capabilities.studentAssessmentList);

  const updateFilter = (key: "status" | "type" | "courseId", value?: string) => {
    const next = { ...list.state.filters };
    if (value) next[key] = value;
    else delete next[key];
    list.setFilters(next);
  };

  const typeOptions = useMemo(
    () => [
      { value: FILTER_ALL_VALUE, label: t("list.allTypes") },
      ...STUDENT_ASSESSMENT_FILTER_TYPES.map((item) => ({
        value: item,
        label: t(`types.${item}`),
      })),
    ],
    [t],
  );

  const courseOptions = useMemo(
    () =>
      buildCourseFilterOptions(
        (result.data?.items ?? []).map((item) => item.course),
        t("list.allCourses"),
        courseId,
      ),
    [courseId, result.data?.items, t],
  );

  if (!capabilities.studentAssessmentList) {
    return (
      <section className="flex flex-col gap-5">
        <Heading level={1}>{t("list.title")}</Heading>
        <Alert title={t("list.unavailableTitle")} tone="info">
          {t("list.unavailableDescription")}
        </Alert>
      </section>
    );
  }

  if (layoutMode === "mobile") {
    return (
      <StudentAssessmentsMobileView
        data={result.data}
        error={result.error}
        isError={result.isError}
        isPending={result.isPending}
        onRetry={() => void result.refetch()}
        onStatusChange={(nextTab) => updateFilter("status", nextTab)}
        status={status}
      />
    );
  }

  const content = (
    <div className="flex flex-col gap-5">
      <StudentAssessmentsFilters
        courseLabel={t("list.courseFilterLabel")}
        courseOptions={courseOptions}
        coursePlaceholder={t("list.allCourses")}
        {...(courseId ? { courseValue: courseId } : {})}
        onCourseChange={(value) => updateFilter("courseId", value)}
        onSearchChange={list.setSearch}
        onTypeChange={(value) => updateFilter("type", value)}
        search={list.state.search}
        searchLabel={t("list.searchLabel")}
        searchPlaceholder={t("list.searchPlaceholder")}
        typeLabel={t("list.typeFilterLabel")}
        typeOptions={typeOptions}
        typePlaceholder={t("list.allTypes")}
        {...(type ? { typeValue: type } : {})}
      />
      <StudentAssessmentsTable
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
    </div>
  );

  const tabs: TabItem[] = STUDENT_ASSESSMENT_TABS.map((tab) => ({
    value: tab,
    label: t(`availability.${tab}`),
    content: tab === status ? content : null,
  }));

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <Heading className="text-3xl" level={1} size="xl">
        <EditorialHighlight>{t("list.title")}</EditorialHighlight>
      </Heading>
      <SurfacePanel>
        <Tabs
          items={tabs}
          label={t("list.tabsLabel")}
          onValueChange={(nextTab) => updateFilter("status", nextTab)}
          value={status}
        />
      </SurfacePanel>
    </section>
  );
}
