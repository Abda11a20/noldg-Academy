import { useQuery } from "@tanstack/react-query";
import { listCourseLessons, listTeacherCourses } from "@noldg/api/endpoints/catalog";

export interface TeacherSelectOption {
  value: string;
  label: string;
}

export interface TeacherQuestionOptions {
  subjects: TeacherSelectOption[];
  courses: TeacherSelectOption[];
  lessons: TeacherSelectOption[];
}

const EMPTY_OPTIONS: TeacherQuestionOptions = {
  subjects: [],
  courses: [],
  lessons: [],
};

const ALL_STATE = { page: 1, pageSize: 100, search: "", filters: {} };

async function loadTeacherQuestionOptions(signal?: AbortSignal): Promise<TeacherQuestionOptions> {
  try {
    const coursePage = await listTeacherCourses(ALL_STATE, signal);
    const subjectMap = new Map<string, string>();
    const courses: TeacherSelectOption[] = [];

    for (const course of coursePage.items) {
      subjectMap.set(course.subject.id, course.subject.name);
      courses.push({
        value: course.id,
        label: `${course.subject.name} — ${course.track.name}`,
      });
    }

    const lessonPages = await Promise.all(
      coursePage.items.map(async (course) => {
        try {
          const page = await listCourseLessons(course.id, ALL_STATE, signal);
          return page.items.map((lesson) => ({
            value: lesson.id,
            label:
              coursePage.items.length > 1 ? `${lesson.title} (${course.track.name})` : lesson.title,
          }));
        } catch {
          return [];
        }
      }),
    );

    const subjects: TeacherSelectOption[] = [...subjectMap.entries()].map(([value, label]) => ({
      value,
      label,
    }));

    return {
      subjects,
      courses,
      lessons: lessonPages.flat(),
    };
  } catch {
    return EMPTY_OPTIONS;
  }
}

/** Ensures a pre-selected URL or existing question ID stays selectable even if not in loaded options. */
export function withSelectedOption(
  options: readonly TeacherSelectOption[],
  selectedValue: string,
): TeacherSelectOption[] {
  if (!selectedValue || options.some((item) => item.value === selectedValue)) {
    return [...options];
  }
  return [...options, { value: selectedValue, label: selectedValue }];
}

/** Loads the authenticated teacher's subjects, courses, and lessons as human-readable Select options. */
export function useTeacherQuestionOptions(): TeacherQuestionOptions {
  const query = useQuery({
    queryKey: ["question-bank", "teacher-options"],
    queryFn: ({ signal }) => loadTeacherQuestionOptions(signal),
    staleTime: 60_000,
    retry: false,
  });
  return query.data ?? EMPTY_OPTIONS;
}
