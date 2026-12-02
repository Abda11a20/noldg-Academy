import { SearchField, Select } from "@noldg/ui";
import { useTeacherQuestionOptions, withSelectedOption } from "../hooks/useTeacherQuestionOptions";
import type { QuestionBankLabels } from "../types";

export interface QuestionFiltersProps {
  search: string;
  filters: Record<string, string>;
  disabled: boolean;
  labels: QuestionBankLabels;
  onSearch: (value: string) => void;
  onFilter: (key: string, value: string) => void;
}

/** Renders shareable question filters using human-readable course, subject, and lesson dropdowns.
 * @param props Current query values, localized labels, capability state, and events.
 */
export function QuestionFilters({
  search,
  filters,
  disabled,
  labels,
  onSearch,
  onFilter,
}: QuestionFiltersProps) {
  const teacherOptions = useTeacherQuestionOptions();
  const subjectId = filters.subjectId ?? "";
  const courseId = filters.courseId ?? "";
  const lessonId = filters.lessonId ?? "";

  return (
    <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
      <SearchField
        label={labels.searchLabel}
        placeholder={labels.searchPlaceholder}
        value={search}
        onChange={(event) => onSearch(event.currentTarget.value)}
      />
      <Select
        id="question-subject-filter"
        label={labels.subjectFilter}
        value={subjectId || "all"}
        disabled={disabled}
        onValueChange={(value) => onFilter("subjectId", value === "all" ? "" : value)}
        options={[
          { value: "all", label: labels.allSubjects },
          ...withSelectedOption(teacherOptions.subjects, subjectId),
        ]}
        placeholder={labels.allSubjects}
      />
      <Select
        id="question-course-filter"
        label={labels.courseFilter}
        value={courseId || "all"}
        disabled={disabled}
        onValueChange={(value) => onFilter("courseId", value === "all" ? "" : value)}
        options={[
          { value: "all", label: labels.allCourses },
          ...withSelectedOption(teacherOptions.courses, courseId),
        ]}
        placeholder={labels.allCourses}
      />
      <Select
        id="question-lesson-filter"
        label={labels.lessonFilter}
        value={lessonId || "all"}
        disabled={disabled}
        onValueChange={(value) => onFilter("lessonId", value === "all" ? "" : value)}
        options={[
          { value: "all", label: labels.allLessons },
          ...withSelectedOption(teacherOptions.lessons, lessonId),
        ]}
        placeholder={labels.allLessons}
      />
      <Select
        id="question-difficulty-filter"
        label={labels.difficultyFilter}
        value={filters.difficulty ?? "all"}
        disabled={disabled}
        onValueChange={(value) => onFilter("difficulty", value === "all" ? "" : value)}
        options={[
          { value: "all", label: labels.allDifficulties },
          { value: "easy", label: labels.easy },
          { value: "medium", label: labels.medium },
          { value: "hard", label: labels.hard },
        ]}
        placeholder={labels.allDifficulties}
      />
      <Select
        id="question-status-filter"
        label={labels.statusFilter}
        value={filters.status ?? "all"}
        disabled={disabled}
        onValueChange={(value) => onFilter("status", value === "all" ? "" : value)}
        options={[
          { value: "all", label: labels.allStatuses },
          { value: "active", label: labels.active },
          { value: "archived", label: labels.archived },
        ]}
        placeholder={labels.allStatuses}
      />
    </div>
  );
}
