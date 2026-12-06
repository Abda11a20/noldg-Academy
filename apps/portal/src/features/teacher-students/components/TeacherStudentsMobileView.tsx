import { useTranslation } from "react-i18next";
import {
  Badge,
  EditorialRow,
  EmptyState,
  ErrorState,
  Heading,
  Icon,
  SearchField,
  SegmentTabs,
  Skeleton,
  Text,
} from "@noldg/ui";
import type { TeacherStudentSummary } from "@noldg/api/contracts/teacher-students";
import { AppError } from "@noldg/api/errors";
import { formatNumber } from "../../../shared/i18n/formatting";
import { getTeacherStudentPath } from "../../../shared/navigation/routes";

function formatStudentSubtitle(student: TeacherStudentSummary): string {
  const coursesText = student.courses.map((course) => course.title).join(" · ");
  if (student.track?.name && coursesText) return `${student.track.name} · ${coursesText}`;
  return student.track?.name ?? coursesText;
}

function MobileStudentsBody({
  items,
  hasFilters,
  isLoading,
  isError,
  error,
  onRetry,
}: {
  items: readonly TeacherStudentSummary[];
  hasFilters: boolean;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const { t } = useTranslation("teacherStudents");
  if (isLoading) return <Skeleton height="lg" />;
  if (isError) {
    const isForbidden = error instanceof AppError && error.status === 403;
    return (
      <ErrorState
        description={isForbidden ? t("list.forbiddenBody") : t("list.errorBody")}
        {...(isForbidden ? {} : { onRetry })}
        retryLabel={t("common.retry")}
        title={isForbidden ? t("list.forbiddenTitle") : t("list.errorTitle")}
      />
    );
  }
  if (items.length === 0) {
    return (
      <EmptyState
        description={hasFilters ? t("list.emptyFilteredBody") : t("list.emptyBody")}
        icon="users"
        title={hasFilters ? t("list.emptyFilteredTitle") : t("list.emptyTitle")}
      />
    );
  }
  return (
    <div>
      {items.map((student) => (
        <EditorialRow
          key={student.id}
          leading={
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
            >
              {student.displayName.slice(0, 1)}
            </span>
          }
          subtitle={formatStudentSubtitle(student)}
          title={student.displayName}
          to={getTeacherStudentPath(student.id)}
          trailing={
            <div className="flex items-center gap-2">
              <Badge size="sm" tone={student.activity === "active" ? "primary" : "neutral"}>
                {t(`list.activity.${student.activity}`)}
              </Badge>
              <Icon color="muted" direction="auto" name="chevronEnd" size="sm" />
            </div>
          }
        />
      ))}
    </div>
  );
}

/** Mobile editorial students list with monogram avatars, activity segment tabs, and hairline rows. */
export function TeacherStudentsMobileView({
  items,
  total,
  q,
  activity,
  hasFilters,
  isLoading,
  isError,
  error,
  onUpdate,
  onRetry,
}: {
  items: readonly TeacherStudentSummary[];
  total: number;
  q: string;
  activity: string;
  hasFilters: boolean;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onUpdate: (updates: Record<string, string | null>) => void;
  onRetry: () => void;
}) {
  const { t } = useTranslation("teacherStudents");

  return (
    <div className="space-y-4 pb-6">
      <header className="space-y-1">
        <Heading className="text-3xl" level={1} size="xl">
          {t("list.title")}
        </Heading>
        <Text size="sm" tone="muted">
          {`${formatNumber(total)} · ${t("list.subtitle")}`}
        </Text>
      </header>

      <SearchField
        label={t("list.searchLabel")}
        onChange={(event) => onUpdate({ q: event.target.value || null, search: null, page: null })}
        placeholder={t("list.searchPlaceholder")}
        value={q}
      />

      <SegmentTabs
        items={[
          { value: "all", label: t("list.allActivity") },
          { value: "active", label: t("list.activity.active") },
          { value: "inactive", label: t("list.activity.inactive") },
        ]}
        label={t("list.activityFilterLabel")}
        onValueChange={(value) =>
          onUpdate({ activity: value === "all" ? null : value, page: null })
        }
        value={activity || "all"}
      />

      <MobileStudentsBody
        error={error}
        hasFilters={hasFilters}
        isError={isError}
        isLoading={isLoading}
        items={items}
        onRetry={onRetry}
      />
    </div>
  );
}
