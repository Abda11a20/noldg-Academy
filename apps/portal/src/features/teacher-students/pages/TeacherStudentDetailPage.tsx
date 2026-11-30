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
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { TeacherStudentDetail } from "@noldg/api/contracts/teacher-students";
import { getTeacherStudent } from "@noldg/api/endpoints/teacher-students";
import { AppError } from "@noldg/api/errors";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";
import {
  StudentAssessmentsCard,
  StudentCourseProgressCard,
  StudentPurchasesCard,
} from "../components/StudentProgressSections";
import { TeacherGrantsCard } from "../components/TeacherGrantsCard";
import { TEACHER_STUDENTS_QUERY_KEYS } from "../teacher-students-query-keys";

function StudentDetailContent({ student }: { student: TeacherStudentDetail }) {
  const { t, i18n } = useTranslation("teacherStudents");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  return (
    <Stack spacing="lg">
      <Stack spacing="sm">
        <div className="flex flex-wrap items-center gap-3">
          <Heading level={1}>{student.displayName}</Heading>
          <Badge tone={student.activity === "active" ? "success" : "neutral"}>
            {t(`list.activity.${student.activity}`)}
          </Badge>
        </div>
        {student.track ? <Text tone="muted">{student.track.name}</Text> : null}
        <Text size="sm" tone="muted">
          {student.lastActivityAt
            ? t("detail.lastActivity", {
                time: formatCairoDateTime(student.lastActivityAt, locale),
              })
            : t("detail.noActivityYet")}
        </Text>
      </Stack>
      <StudentCourseProgressCard courses={student.courses} />
      <StudentAssessmentsCard courses={student.courses} locale={locale} />
      <StudentPurchasesCard locale={locale} purchases={student.purchases} />
      <TeacherGrantsCard studentId={student.id} studentName={student.displayName} />
    </Stack>
  );
}

function StudentDetailState({
  isLoading,
  error,
  data,
  onRetry,
}: {
  isLoading: boolean;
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
  return <StudentDetailContent student={data} />;
}

/** Teacher view of one student: progress, results, and purchases with this teacher, plus grants. */
export function TeacherStudentDetailPage() {
  const { studentId = "" } = useParams();
  const { t } = useTranslation("teacherStudents");
  const query = useQuery({
    queryKey: TEACHER_STUDENTS_QUERY_KEYS.detail(studentId),
    queryFn: ({ signal }) => getTeacherStudent(studentId, signal),
    enabled: capabilities.teacherStudents && Boolean(studentId),
  });

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <Breadcrumbs
          items={[
            { label: t("list.title"), to: ROUTE_PATHS.teacherStudents },
            { label: query.data?.displayName ?? t("detail.title") },
          ]}
          label={t("common.backToStudents")}
        />
        <StudentDetailState
          data={query.data}
          error={query.error}
          isLoading={query.isLoading}
          onRetry={() => void query.refetch()}
        />
      </Stack>
    </Container>
  );
}
