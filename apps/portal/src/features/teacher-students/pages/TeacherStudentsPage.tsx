import { useSearchParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Container,
  EditorialHighlight,
  Heading,
  Stack,
  Text,
  type SelectOption,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type {
  TeacherStudentActivity,
  TeacherStudentListQuery,
} from "@noldg/api/contracts/teacher-students";
import { listTeacherStudents } from "@noldg/api/endpoints/teacher-students";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { TeacherStudentsDesktopTable } from "../components/TeacherStudentsDesktopTable";
import { TeacherStudentsFilters } from "../components/TeacherStudentsFilters";
import { TeacherStudentsMobileView } from "../components/TeacherStudentsMobileView";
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
  const q = searchParams.get("q") ?? searchParams.get("search") ?? "";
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

/** Teacher's enrolled students across Mobile and Desktop — never displays contact details. */
export function TeacherStudentsPage() {
  const { t, i18n } = useTranslation(["teacherStudents", "common"]);
  const layoutMode = useLayoutMode();
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const [searchParams, setSearchParams] = useSearchParams();
  const params = readListParams(searchParams);
  const enabled = capabilities.teacherStudents;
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

  if (!enabled) {
    return (
      <Container size="lg">
        <Stack spacing="lg">
          <Heading className="text-3xl" level={1} size="xl">
            <EditorialHighlight>{t("teacherStudents:list.title")}</EditorialHighlight>
          </Heading>
          <Alert tone="info">{t("teacherStudents:list.unavailable")}</Alert>
        </Stack>
      </Container>
    );
  }

  if (layoutMode === "mobile") {
    return (
      <TeacherStudentsMobileView
        activity={params.activity}
        error={studentsQuery.error}
        hasFilters={params.hasFilters}
        isError={studentsQuery.isError}
        isLoading={studentsQuery.isLoading}
        items={data.items}
        onRetry={() => void studentsQuery.refetch()}
        onUpdate={onUpdate}
        q={params.q}
        total={data.total}
      />
    );
  }

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <header className="space-y-1">
          <Heading className="text-3xl" level={1} size="xl">
            <EditorialHighlight>{t("teacherStudents:list.title")}</EditorialHighlight>
          </Heading>
          <Text tone="muted">{t("teacherStudents:list.subtitle")}</Text>
        </header>
        <TeacherStudentsFilters
          activity={params.activity}
          courseId={params.courseId}
          courseOptions={courseOptions}
          hasFilters={params.hasFilters}
          onUpdate={onUpdate}
          q={params.q}
        />
        <TeacherStudentsDesktopTable
          data={data}
          error={studentsQuery.error}
          hasFilters={params.hasFilters}
          isError={studentsQuery.isError}
          isLoading={studentsQuery.isLoading}
          locale={locale}
          onPageChange={(nextPage) => onUpdate({ page: String(nextPage) })}
          onRetry={() => void studentsQuery.refetch()}
          page={params.page}
          pageSize={PAGE_SIZE}
        />
      </Stack>
    </Container>
  );
}
