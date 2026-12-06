import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  EditorialRow,
  Heading,
  Icon,
  SectionHeader,
  SegmentedProgress,
  SegmentTabs,
} from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { formatNumber } from "../../../shared/i18n/formatting";
import { getStudentLessonPath } from "../../../shared/navigation/routes";
import { groupLessonsByCourse, type CourseLessonGroup } from "../utils/lesson-grouping";

function MobileCourseGroup({ group }: { group: CourseLessonGroup }) {
  const { t } = useTranslation("learning");
  const resumeId = group.lessons.find(
    (item) => item.availability === "available" && !item.progress.thresholdReached,
  )?.id;

  return (
    <section className="space-y-2.5">
      <SectionHeader
        action={
          <span className="text-xs text-foreground-muted">
            {t("myLessons.completedOfTotal", {
              completed: formatNumber(group.completedCount),
              total: formatNumber(group.lessons.length),
            })}
          </span>
        }
        level={3}
        title={group.courseName}
      />
      <SegmentedProgress
        completed={group.completedCount}
        label={group.courseName}
        showCurrent={group.completedCount < group.lessons.length}
        total={Math.max(1, group.lessons.length)}
      />
      <div>
        {group.lessons.map((lesson, idx) => {
          const isCompleted =
            lesson.progress.thresholdReached || lesson.progress.watchedPercent >= 80;
          const isResume = lesson.id === resumeId;
          const iconName = isCompleted
            ? "check"
            : lesson.availability === "available"
              ? "play"
              : "lock";
          const subtitleParts = [lesson.teacher.name];
          if (lesson.progress.watchedPercent > 0 && !isCompleted) {
            subtitleParts.push(
              t("myLessons.watchedProgress", {
                percent: formatNumber(lesson.progress.watchedPercent),
              }),
            );
          } else if (lesson.availability !== "available") {
            subtitleParts.push(t(`availability.${lesson.availability}`));
          }

          return (
            <EditorialRow
              key={lesson.id}
              leading={
                <Icon
                  color={lesson.availability === "available" ? "primary" : "muted"}
                  name={iconName}
                  size="sm"
                />
              }
              subtitle={subtitleParts.join(" · ")}
              title={`${formatNumber(idx + 1)}. ${lesson.title}`}
              to={getStudentLessonPath(lesson.id)}
              trailing={
                isResume ? (
                  <Badge
                    className="bg-accent text-accent-foreground border-accent"
                    size="sm"
                    tone="warning"
                  >
                    {t("myLessons.continueTag")}
                  </Badge>
                ) : null
              }
            />
          );
        })}
      </div>
    </section>
  );
}

/** Mobile & APK My Lessons view matching `student_2.html` (`دروسي` + course `SegmentTabs` + segmented bar + hairline rows). */
export function MyLessonsMobileView({ items }: { items: readonly StudentLesson[] }) {
  const { t } = useTranslation("learning");
  const groups = groupLessonsByCourse(items);
  const [selectedCourseId, setSelectedCourseId] = useState<string>("all");

  const activeId =
    selectedCourseId === "all" || groups.some((g) => g.courseId === selectedCourseId)
      ? selectedCourseId
      : "all";
  const visibleGroups = activeId === "all" ? groups : groups.filter((g) => g.courseId === activeId);

  return (
    <div className="space-y-4 pb-4">
      <Heading className="text-3xl" level={1} size="xl">
        {t("myLessons.title")}
      </Heading>
      {groups.length > 1 ? (
        <SegmentTabs
          items={[
            { value: "all", label: t("myLessons.allCourses") },
            ...groups.map((g) => ({ value: g.courseId, label: g.courseName })),
          ]}
          label={t("myLessons.allCourses")}
          onValueChange={setSelectedCourseId}
          value={activeId}
        />
      ) : null}
      <div className="space-y-6">
        {visibleGroups.map((group) => (
          <MobileCourseGroup group={group} key={group.courseId} />
        ))}
      </div>
    </div>
  );
}
