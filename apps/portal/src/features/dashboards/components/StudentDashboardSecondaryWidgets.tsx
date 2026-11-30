import { useTranslation } from "react-i18next";
import { Avatar, Badge, Card, CardBody, EmptyState, Heading, Link, Stack, Text } from "@noldg/ui";
import type { StudentDashboard } from "@noldg/api/contracts/dashboards";
import { getStudentTeacherBrowsePath, ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

function getAssessmentIntroPath(id: string): string {
  return `${ROUTE_PATHS.studentAssessments}/${encodeURIComponent(id)}`;
}

function getAttemptResultPath(attemptId: string): string {
  return `${ROUTE_PATHS.student}/attempts/${encodeURIComponent(attemptId)}/result`;
}

/** Shared dashboard widget card shell with optional header subtitle and action link. */
export function DashboardWidgetCard({
  title,
  subtitle,
  actionTo,
  actionLabel,
  children,
}: {
  title: string;
  subtitle?: string;
  actionTo?: string;
  actionLabel?: string;
  children: React.ReactNode;
}) {
  return (
    <Card className="min-w-0">
      <CardBody>
        <Stack spacing="md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Stack spacing="sm">
              <Heading level={2} size="md">
                {title}
              </Heading>
              {subtitle ? (
                <Text size="sm" tone="muted">
                  {subtitle}
                </Text>
              ) : null}
            </Stack>
            {actionTo && actionLabel ? <Link to={actionTo}>{actionLabel}</Link> : null}
          </div>
          {children}
        </Stack>
      </CardBody>
    </Card>
  );
}

/** Upcoming open or scheduled assessments widget for the student dashboard. */
export function UpcomingAssessmentsWidget({
  items,
  locale,
}: {
  items: StudentDashboard["upcomingAssessments"];
  locale: "ar-EG" | "en-EG";
}) {
  const { t } = useTranslation("dashboards");
  return (
    <DashboardWidgetCard
      actionLabel={t("common.viewAll")}
      actionTo={ROUTE_PATHS.studentAssessments}
      title={t("student.upcomingAssessments.title")}
    >
      {items.length === 0 ? (
        <EmptyState
          description={t("student.upcomingAssessments.emptyBody")}
          icon="file"
          title={t("student.upcomingAssessments.emptyTitle")}
        />
      ) : (
        <Stack spacing="sm">
          {items.map((item) => (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
              key={item.id}
            >
              <div className="min-w-0 flex-1">
                <Link className="font-medium" to={getAssessmentIntroPath(item.id)}>
                  {item.title}
                </Link>
                <Text size="sm" tone="muted">
                  {t("student.upcomingAssessments.windowEnds", {
                    time: formatCairoDateTime(item.windowEnd, locale),
                  })}
                </Text>
              </div>
              <Badge size="sm" tone={item.availability === "open" ? "success" : "info"}>
                {item.type}
              </Badge>
            </div>
          ))}
        </Stack>
      )}
    </DashboardWidgetCard>
  );
}

/** Up to five recent visible assessment results for the student dashboard. */
export function RecentResultsWidget({ results }: { results: StudentDashboard["recentResults"] }) {
  const { t } = useTranslation("dashboards");
  const visibleResults = results.slice(0, 5);
  return (
    <DashboardWidgetCard
      actionLabel={t("common.viewAll")}
      actionTo={ROUTE_PATHS.studentResults}
      title={t("student.recentResults.title")}
    >
      {visibleResults.length === 0 ? (
        <EmptyState
          description={t("student.recentResults.emptyBody")}
          icon="graduationCap"
          title={t("student.recentResults.emptyTitle")}
        />
      ) : (
        <Stack spacing="sm">
          {visibleResults.map((result) => (
            <div
              className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3"
              key={result.attemptId}
            >
              <Link className="font-medium" to={getAttemptResultPath(result.attemptId)}>
                {result.title}
              </Link>
              <Badge size="sm" tone="primary">
                {t("student.recentResults.score", {
                  score: result.score,
                  total: result.total,
                  percent: result.percentage,
                })}
              </Badge>
            </div>
          ))}
        </Stack>
      )}
    </DashboardWidgetCard>
  );
}

/** Student's subscribed teachers with optional new-lessons count badge. */
export function MyTeachersWidget({ teachers }: { teachers: StudentDashboard["myTeachers"] }) {
  const { t } = useTranslation("dashboards");
  return (
    <DashboardWidgetCard
      actionLabel={t("student.findTeachersAction")}
      actionTo={ROUTE_PATHS.studentTeachers}
      title={t("student.myTeachers.title")}
    >
      {teachers.length === 0 ? (
        <EmptyState
          action={<Link to={ROUTE_PATHS.studentTeachers}>{t("student.findTeachersAction")}</Link>}
          description={t("student.myTeachers.emptyBody")}
          icon="users"
          title={t("student.myTeachers.emptyTitle")}
        />
      ) : (
        <Stack spacing="sm">
          {teachers.map((teacher) => (
            <div
              className="flex items-center justify-between gap-3 rounded-md border border-border p-3"
              key={teacher.id}
            >
              <div className="flex min-w-0 items-center gap-3">
                <Avatar
                  initials={teacher.name.slice(0, 1)}
                  label={teacher.name}
                  size="sm"
                  {...(teacher.photoUrl ? { remoteSrc: teacher.photoUrl } : {})}
                />
                <Link className="truncate font-medium" to={getStudentTeacherBrowsePath(teacher.id)}>
                  {teacher.name}
                </Link>
              </div>
              {teacher.newLessonsCount > 0 ? (
                <Badge size="sm" tone="info">
                  {t("student.myTeachers.newLessons", { count: teacher.newLessonsCount })}
                </Badge>
              ) : null}
            </div>
          ))}
        </Stack>
      )}
    </DashboardWidgetCard>
  );
}
