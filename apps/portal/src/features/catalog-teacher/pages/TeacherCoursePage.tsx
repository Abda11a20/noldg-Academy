import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useParams } from "react-router";
import {
  Badge,
  Breadcrumbs,
  Container,
  EditorialHighlight,
  ErrorState,
  Heading,
  SegmentTabs,
  Skeleton,
  SurfacePanel,
  Tabs,
} from "@noldg/ui";
import type { CatalogCourse } from "@noldg/api/contracts/catalog";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { useCatalogQueries } from "../hooks/useCatalogQueries";
import { LessonsPanel } from "../components/LessonsPanel";
import { BundlesPanel } from "../components/BundlesPanel";
import { COURSE_LOOKUP_PAGE_SIZE } from "../constants";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { AssessmentListPanel } from "../../assessments/index";

type CourseTab = "lessons" | "bundles" | "exams" | "homework";

function CourseMobileView({ course }: { course: CatalogCourse }) {
  const { t } = useTranslation(["catalog", "assessments"]);
  const [activeTab, setActiveTab] = useState<CourseTab>("lessons");

  return (
    <section className="space-y-4 pb-6">
      <header className="space-y-1.5">
        <Heading className="text-2xl leading-snug" level={1} size="lg">
          {course.subject.name}
        </Heading>
        <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-muted">
          <span>{`${course.track.name} · ${course.track.grade}`}</span>
          {course.status ? (
            <Badge size="sm" tone={course.status === "active" ? "primary" : "neutral"}>
              {t(`catalog:${course.status}`)}
            </Badge>
          ) : null}
        </div>
      </header>
      <SegmentTabs
        items={[
          { value: "lessons", label: t("catalog:courseLessons") },
          { value: "bundles", label: t("catalog:courseBundles") },
          { value: "exams", label: t("assessments:examsTitle") },
          { value: "homework", label: t("assessments:homeworkTitle") },
        ]}
        label={t("catalog:courseTabs")}
        onValueChange={(value) => setActiveTab(value as CourseTab)}
        value={activeTab}
      />
      {activeTab === "lessons" ? <LessonsPanel courseId={course.id} /> : null}
      {activeTab === "bundles" ? <BundlesPanel courseId={course.id} /> : null}
      {activeTab === "exams" ? <AssessmentListPanel courseId={course.id} type="exam" /> : null}
      {activeTab === "homework" ? (
        <AssessmentListPanel courseId={course.id} type="homework" />
      ) : null}
    </section>
  );
}

/** Composes the teacher course header and its lesson, bundle, exam, and homework tabs across Mobile and Desktop. */
export function TeacherCoursePage() {
  const { t } = useTranslation(["catalog", "errors", "assessments"]);
  const layoutMode = useLayoutMode();
  const { courseId } = useParams();
  const { courses } = useCatalogQueries(undefined, {
    page: 1,
    pageSize: COURSE_LOOKUP_PAGE_SIZE,
    search: "",
    filters: {},
  });

  if (!courseId) {
    return (
      <ErrorState description={t("catalog:courseNotFound")} title={t("catalog:courseNotFound")} />
    );
  }
  if (courses.isPending) return <Skeleton height="lg" />;
  const course = courses.data?.items.find((item) => item.id === courseId);
  if (courses.isError) {
    const label = isForbiddenError(courses.error)
      ? t("errors:forbidden")
      : t("catalog:courseNotFound");
    return <ErrorState description={label} title={label} />;
  }
  if (!course) {
    return (
      <ErrorState description={t("catalog:courseNotFound")} title={t("catalog:courseNotFound")} />
    );
  }

  if (layoutMode === "mobile") return <CourseMobileView course={course} />;

  return (
    <Container size="lg">
      <section className="space-y-6">
        <Breadcrumbs
          items={[
            { label: t("catalog:coursesTitle"), to: ROUTE_PATHS.teacherCourses },
            { label: course.subject.name },
          ]}
          label={t("catalog:courseBreadcrumb")}
        />
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-1">
            <Heading className="text-3xl" level={1} size="xl">
              <EditorialHighlight>{course.subject.name}</EditorialHighlight>
            </Heading>
            <p className="text-sm text-foreground-muted">
              {`${course.track.name} · ${course.track.grade}`}
            </p>
          </div>
          {course.status ? (
            <Badge tone={course.status === "active" ? "primary" : "neutral"}>
              {t(`catalog:${course.status}`)}
            </Badge>
          ) : null}
        </header>
        <SurfacePanel>
          <Tabs
            items={[
              {
                value: "lessons",
                label: t("catalog:courseLessons"),
                content: <LessonsPanel courseId={course.id} />,
              },
              {
                value: "bundles",
                label: t("catalog:courseBundles"),
                content: <BundlesPanel courseId={course.id} />,
              },
              {
                value: "exams",
                label: t("assessments:examsTitle"),
                content: <AssessmentListPanel courseId={course.id} type="exam" />,
              },
              {
                value: "homework",
                label: t("assessments:homeworkTitle"),
                content: <AssessmentListPanel courseId={course.id} type="homework" />,
              },
            ]}
            label={t("catalog:courseTabs")}
          />
        </SurfacePanel>
      </section>
    </Container>
  );
}
