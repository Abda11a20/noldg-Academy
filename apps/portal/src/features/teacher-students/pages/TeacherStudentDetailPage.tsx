import { useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Breadcrumbs,
  Container,
  ErrorState,
  Heading,
  Skeleton,
  Stack,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { TeacherStudentDetail } from "@noldg/api/contracts/teacher-students";
import { getTeacherStudent } from "@noldg/api/endpoints/teacher-students";
import { AppError } from "@noldg/api/errors";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";
import {
  StudentAssessmentsCard,
  StudentCourseProgressCard,
  StudentPurchasesCard,
} from "../components/StudentProgressSections";
import { TeacherGrantsCard } from "../components/TeacherGrantsCard";
import { TEACHER_STUDENTS_QUERY_KEYS } from "../teacher-students-query-keys";

function StudentDetailContent({
  student,
  isMobile,
}: {
  student: TeacherStudentDetail;
  isMobile: boolean;
}) {
  const { t, i18n } = useTranslation("teacherStudents");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const activityMeta = student.lastActivityAt
    ? t("detail.lastActivity", { time: formatCairoDateTime(student.lastActivityAt, locale) })
    : t("detail.noActivityYet");

  const headerInner = (
    <div className="flex flex-wrap items-center gap-4">
      <span
        aria-hidden="true"
        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary font-display text-xl font-bold text-primary-foreground"
      >
        {student.displayName.slice(0, 1)}
      </span>
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-center gap-2.5">
          <Heading level={1} size="lg">
            {student.displayName}
          </Heading>
          <Badge size="sm" tone={student.activity === "active" ? "primary" : "neutral"}>
            {t(`list.activity.${student.activity}`)}
          </Badge>
        </div>
        {student.track ? <Text tone="muted">{student.track.name}</Text> : null}
        <Text size="sm" tone="muted">
          {activityMeta}
        </Text>
      </div>
    </div>
  );

  return (
    <Stack spacing="lg">
      {isMobile ? headerInner : <SurfacePanel>{headerInner}</SurfacePanel>}
      <StudentCourseProgressCard courses={student.courses} />
      <StudentAssessmentsCard courses={student.courses} locale={locale} />
      <StudentPurchasesCard locale={locale} purchases={student.purchases} />
      <TeacherGrantsCard studentId={student.id} studentName={student.displayName} />
    </Stack>
  );
}

function StudentDetailState({
  isLoading,
  isMobile,
  error,
  data,
  onRetry,
}: {
  isLoading: boolean;
  isMobile: boolean;
  error: unknown;
  data: TeacherStudentDetail | undefined;
  onRetry: () => void;
}) {
  const { t } = useTranslation("teacherStudents");
  if (!capabilities.teacherStudents) {
    return <Alert tone="info">{t("detail.unavailable")}</Alert>;
  }
  if (isLoading) {
    return (
      <Stack spacing="md">
        <Skeleton height="lg" />
        <Skeleton height="lg" />
      </Stack>
    );
  }
  const status = error instanceof AppError ? error.status : undefined;
  if (status === 403) {
    return (
      <ErrorState description={t("detail.forbiddenBody")} title={t("detail.forbiddenTitle")} />
    );
  }
  if (status === 404) {
    return <ErrorState description={t("detail.notFoundBody")} title={t("detail.notFoundTitle")} />;
  }
  if (!data) {
    return (
      <ErrorState
        description={t("detail.errorBody")}
        onRetry={onRetry}
        retryLabel={t("common.retry")}
        title={t("detail.errorTitle")}
      />
    );
  }
  return <StudentDetailContent isMobile={isMobile} student={data} />;
}

/** Teacher view of one student across Mobile and Desktop: progress, results, purchases, and grants. */
export function TeacherStudentDetailPage() {
  const { studentId = "" } = useParams();
  const { t } = useTranslation("teacherStudents");
  const layoutMode = useLayoutMode();
  const isMobile = layoutMode === "mobile";
  const query = useQuery({
    queryKey: TEACHER_STUDENTS_QUERY_KEYS.detail(studentId),
    queryFn: ({ signal }) => getTeacherStudent(studentId, signal),
    enabled: capabilities.teacherStudents && Boolean(studentId),
  });

  const body = (
    <Stack spacing="lg">
      {!isMobile ? (
        <Breadcrumbs
          items={[
            { label: t("list.title"), to: ROUTE_PATHS.teacherStudents },
            { label: query.data?.displayName ?? t("detail.title") },
          ]}
          label={t("common.backToStudents")}
        />
      ) : null}
      <StudentDetailState
        data={query.data}
        error={query.error}
        isLoading={query.isLoading}
        isMobile={isMobile}
        onRetry={() => void query.refetch()}
      />
    </Stack>
  );

  return isMobile ? <div className="pb-6">{body}</div> : <Container size="lg">{body}</Container>;
}
