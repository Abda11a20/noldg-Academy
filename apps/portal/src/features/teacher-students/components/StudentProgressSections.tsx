import { useTranslation } from "react-i18next";
import {
  Badge,
  Card,
  CardBody,
  DataTable,
  EmptyState,
  Heading,
  ProgressList,
  Stack,
  Text,
  type DataColumn,
} from "@noldg/ui";
import type { TeacherStudentDetail } from "@noldg/api/contracts/teacher-students";
import { formatMoney } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";

type Locale = "ar-EG" | "en-EG";
type PurchaseRow = TeacherStudentDetail["purchases"][number];
type CourseProgress = TeacherStudentDetail["courses"][number];
type ScoreRow = CourseProgress["quizResults"][number];

/** Per-course lesson progress (server-computed percentages only). */
export function StudentCourseProgressCard({
  courses,
}: {
  courses: TeacherStudentDetail["courses"];
}) {
  const { t } = useTranslation("teacherStudents");
  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("detail.progress.title")}
          </Heading>
          {courses.length === 0 ? (
            <EmptyState
              description={t("detail.progress.emptyBody")}
              icon="video"
              title={t("detail.progress.emptyTitle")}
            />
          ) : (
            <ProgressList
              items={courses.map((course) => ({
                id: course.courseId,
                label: course.courseTitle,
                value: `${course.progressPercent}%`,
                progress: course.progressPercent,
                secondary: t("detail.progress.lessonsCount", {
                  watched: course.lessonsWatched,
                  available: course.lessonsAvailable,
                }),
              }))}
              label={t("detail.progress.listLabel")}
            />
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}

function ScoreGroup({ title, rows, locale }: { title: string; rows: ScoreRow[]; locale: Locale }) {
  const { t } = useTranslation("teacherStudents");
  if (rows.length === 0) return null;
  return (
    <Stack spacing="sm">
      <Text className="font-semibold">{title}</Text>
      {rows.map((row) => (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
          key={row.assessmentId}
        >
          <div className="min-w-0 flex-1">
            <Text className="font-medium">{row.title}</Text>
            <Text size="sm" tone="muted">
              {formatCairoDateTime(row.submittedAt, locale)}
            </Text>
          </div>
          <Badge size="sm" tone="primary">
            {t("detail.assessments.score", {
              score: row.score,
              total: row.total,
              percent: row.percentage,
            })}
          </Badge>
        </div>
      ))}
    </Stack>
  );
}

/** Quiz, exam, and homework results limited to this teacher's courses. */
export function StudentAssessmentsCard({
  courses,
  locale,
}: {
  courses: TeacherStudentDetail["courses"];
  locale: Locale;
}) {
  const { t } = useTranslation("teacherStudents");
  const quizzes = courses.flatMap((course) => course.quizResults);
  const exams = courses.flatMap((course) => course.examResults);
  const homework = courses.flatMap((course) => course.homeworkResults);
  const isEmpty = quizzes.length + exams.length + homework.length === 0;

  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("detail.assessments.title")}
          </Heading>
          {isEmpty ? (
            <EmptyState
              description={t("detail.assessments.emptyBody")}
              icon="file"
              title={t("detail.assessments.emptyTitle")}
            />
          ) : (
            <Stack spacing="md">
              <ScoreGroup locale={locale} rows={quizzes} title={t("detail.assessments.quizzes")} />
              <ScoreGroup locale={locale} rows={exams} title={t("detail.assessments.exams")} />
              <ScoreGroup
                locale={locale}
                rows={homework}
                title={t("detail.assessments.homework")}
              />
            </Stack>
          )}
        </Stack>
      </CardBody>
    </Card>
  );
}

/** Purchases this student made from this teacher; amounts shown exactly as the server supplies. */
export function StudentPurchasesCard({
  purchases,
  locale,
}: {
  purchases: TeacherStudentDetail["purchases"];
  locale: Locale;
}) {
  const { t } = useTranslation("teacherStudents");
  const columns: DataColumn<PurchaseRow>[] = [
    {
      id: "order",
      header: t("detail.purchases.columns.order"),
      render: (row) => row.orderNumber,
    },
    {
      id: "product",
      header: t("detail.purchases.columns.product"),
      render: (row) => row.productName,
    },
    {
      id: "amount",
      header: t("detail.purchases.columns.amount"),
      render: (row) => formatMoney(row.amount),
    },
    {
      id: "status",
      header: t("detail.purchases.columns.status"),
      render: (row) => t(`detail.purchases.statuses.${row.status}`),
    },
    {
      id: "date",
      header: t("detail.purchases.columns.date"),
      render: (row) => formatCairoDateTime(row.purchasedAt, locale),
    },
  ];

  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("detail.purchases.title")}
          </Heading>
          <DataTable
            columns={columns}
            emptyContent={
              <EmptyState
                description={t("detail.purchases.emptyBody")}
                icon="wallet"
                title={t("detail.purchases.emptyTitle")}
              />
            }
            getRowKey={(row) => row.orderId}
            label={t("detail.purchases.tableLabel")}
            loadingContent={null}
            rows={purchases}
          />
        </Stack>
      </CardBody>
    </Card>
  );
}
