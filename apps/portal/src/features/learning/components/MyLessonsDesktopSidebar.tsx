import { useTranslation } from "react-i18next";
import { Avatar, Button, Heading, Icon, Link, SurfacePanel, Text } from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import {
  getStudentLessonPath,
  getStudentTeacherBrowsePath,
} from "../../../shared/navigation/routes";
import {
  formatAttachmentSize,
  teacherInitial,
  type CourseLessonGroup,
} from "../utils/lesson-grouping";

interface MaterialItem {
  id: string;
  name: string;
  size: number;
  lessonId: string;
}

function collectMaterials(lessons: readonly StudentLesson[]): MaterialItem[] {
  const seen = new Set<string>();
  const items: MaterialItem[] = [];
  for (const lesson of lessons) {
    for (const att of lesson.attachments) {
      if (seen.has(att.id)) continue;
      seen.add(att.id);
      items.push({ id: att.id, name: att.name, size: att.size, lessonId: lesson.id });
    }
  }
  return items.slice(0, 5);
}

/** Side column cards (teacher, handouts, quiz lock) for Desktop My Lessons. */
export function MyLessonsDesktopSidebar({
  group,
  lessons,
}: {
  group: CourseLessonGroup;
  lessons: readonly StudentLesson[];
}) {
  const { t, i18n } = useTranslation("learning");
  const materials = collectMaterials(lessons);
  const readyQuizLesson = lessons.find((item) => item.quiz.available && item.quiz.id);

  return (
    <div className="space-y-5">
      <SurfacePanel className="space-y-4">
        <Heading level={2} size="md">
          {t("myLessons.teacherCardTitle")}
        </Heading>
        <div className="flex items-center gap-3">
          <Avatar
            className="bg-primary text-primary-foreground border-primary"
            initials={teacherInitial(group.teacherName)}
            label={group.teacherName}
            size="md"
          />
          <div className="min-w-0">
            <p className="truncate text-sm font-bold text-foreground">{group.teacherName}</p>
            <p className="truncate text-xs text-foreground-muted">{group.courseName}</p>
          </div>
        </div>
        <Button
          className="rounded-xl shadow-none"
          fullWidth
          size="sm"
          to={getStudentTeacherBrowsePath(group.teacherId)}
          variant="secondary"
        >
          {t("myLessons.openTeacherCta")}
        </Button>
      </SurfacePanel>

      <SurfacePanel className="space-y-3.5">
        <Heading level={2} size="md">
          {t("myLessons.materialsCardTitle")}
        </Heading>
        {materials.length === 0 ? (
          <div className="rounded-xl border border-dashed border-border p-4 text-center">
            <Text size="sm" tone="muted">
              {t("myLessons.materialsEmpty")}
            </Text>
          </div>
        ) : (
          <div className="divide-y divide-border">
            {materials.map((item) => (
              <Link
                className="flex items-center justify-between gap-3 py-2.5 no-underline first:pt-0 last:pb-0 hover:opacity-80"
                key={item.id}
                to={getStudentLessonPath(item.lessonId)}
                tone="inherit"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <Icon color="muted" name="file" size="sm" />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{item.name}</p>
                    {item.size > 0 ? (
                      <p className="text-xs text-foreground-muted">
                        {formatAttachmentSize(item.size, i18n.language)}
                      </p>
                    ) : null}
                  </div>
                </div>
                <Icon color="muted" name="download" size="sm" />
              </Link>
            ))}
          </div>
        )}
      </SurfacePanel>

      <SurfacePanel className="space-y-3">
        <Heading level={2} size="md">
          {t("myLessons.quizCardTitle")}
        </Heading>
        {readyQuizLesson ? (
          <div className="space-y-3">
            <Text size="sm" tone="muted">
              {t("myLessons.quizAvailableHint")}
            </Text>
            <Button
              fullWidth
              size="sm"
              to={`${getStudentLessonPath(readyQuizLesson.id)}/quiz`}
              variant="primary"
            >
              {t("lesson.openQuiz")}
            </Button>
          </div>
        ) : (
          <div className="flex items-center gap-2.5 rounded-xl border border-dashed border-border bg-surface-muted/40 p-3.5 text-xs text-foreground-muted">
            <Icon color="muted" name="lock" size="sm" />
            <span>{t("myLessons.quizLockedHint")}</span>
          </div>
        )}
      </SurfacePanel>
    </div>
  );
}
