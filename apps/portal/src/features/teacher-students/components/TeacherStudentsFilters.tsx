import { useTranslation } from "react-i18next";
import { Button, SearchField, Select, SurfacePanel, type SelectOption } from "@noldg/ui";

const ALL_VALUE = "all";

export interface TeacherStudentsFiltersProps {
  q: string;
  courseId: string;
  activity: string;
  courseOptions: readonly SelectOption[];
  hasFilters: boolean;
  onUpdate: (updates: Record<string, string | null>) => void;
}

/** Search, course, and activity filters for `/teacher/students`, synced to the URL. */
export function TeacherStudentsFilters({
  q,
  courseId,
  activity,
  courseOptions,
  hasFilters,
  onUpdate,
}: TeacherStudentsFiltersProps) {
  const { t } = useTranslation("teacherStudents");
  const courses: SelectOption[] = [
    { value: ALL_VALUE, label: t("list.allCourses") },
    ...courseOptions,
  ];
  const activities: SelectOption[] = [
    { value: ALL_VALUE, label: t("list.allActivity") },
    { value: "active", label: t("list.activity.active") },
    { value: "inactive", label: t("list.activity.inactive") },
  ];

  return (
    <SurfacePanel className="py-4">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="flex flex-col justify-end">
          <SearchField
            label={t("list.searchLabel")}
            onChange={(event) =>
              onUpdate({ q: event.target.value || null, search: null, page: null })
            }
            placeholder={t("list.searchPlaceholder")}
            value={q}
          />
        </div>
        <Select
          id="teacher-students-course"
          label={t("list.courseFilterLabel")}
          onValueChange={(value) =>
            onUpdate({ courseId: value === ALL_VALUE ? null : value, page: null })
          }
          options={courses}
          placeholder={t("list.allCourses")}
          value={courseId || ALL_VALUE}
        />
        <Select
          id="teacher-students-activity"
          label={t("list.activityFilterLabel")}
          onValueChange={(value) =>
            onUpdate({ activity: value === ALL_VALUE ? null : value, page: null })
          }
          options={activities}
          placeholder={t("list.allActivity")}
          value={activity || ALL_VALUE}
        />
        {hasFilters ? (
          <div className="flex items-end">
            <Button
              onClick={() =>
                onUpdate({ q: null, search: null, courseId: null, activity: null, page: null })
              }
              variant="ghost"
            >
              {t("list.clearFilters")}
            </Button>
          </div>
        ) : null}
      </div>
    </SurfacePanel>
  );
}
