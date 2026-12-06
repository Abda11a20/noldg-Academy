import type { StudentLesson } from "@noldg/api/contracts/learning";

export interface CourseLessonGroup {
  courseId: string;
  courseName: string;
  teacherId: string;
  teacherName: string;
  lessons: StudentLesson[];
  completedCount: number;
  averagePercent: number;
}

/** Groups student lessons by course while preserving API order. */
export function groupLessonsByCourse(items: readonly StudentLesson[]): CourseLessonGroup[] {
  const byCourse = new Map<string, CourseLessonGroup>();
  for (const lesson of items) {
    const existing = byCourse.get(lesson.course.id);
    if (existing) {
      existing.lessons.push(lesson);
    } else {
      byCourse.set(lesson.course.id, {
        courseId: lesson.course.id,
        courseName: lesson.course.name,
        teacherId: lesson.teacher.id,
        teacherName: lesson.teacher.name,
        lessons: [lesson],
        completedCount: 0,
        averagePercent: 0,
      });
    }
  }
  return [...byCourse.values()].map((group) => {
    const completedCount = group.lessons.filter(
      (item) => item.progress.thresholdReached || item.progress.watchedPercent >= 80,
    ).length;
    const totalPct = group.lessons.reduce((sum, item) => sum + item.progress.watchedPercent, 0);
    return {
      ...group,
      completedCount,
      averagePercent: group.lessons.length > 0 ? Math.round(totalPct / group.lessons.length) : 0,
    };
  });
}

/** Strips Arabic honorific prefixes so teacher monograms display the person's initial. */
export function teacherInitial(name: string): string {
  const cleaned = name.replace(/^(?:أ|د|م)\.\s*/u, "").trim();
  return (cleaned || name).slice(0, 1);
}

/** Formats attachment byte size compactly for Arabic or English displays. */
export function formatAttachmentSize(bytes: number, language: string): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return "";
  const isAr = language.startsWith("ar");
  if (bytes >= 1024 * 1024) {
    const mb = (bytes / (1024 * 1024)).toFixed(1);
    return isAr ? `${mb} ميجا` : `${mb} MB`;
  }
  const kb = Math.max(1, Math.round(bytes / 1024));
  return isAr ? `${kb} ك.ب` : `${kb} KB`;
}
