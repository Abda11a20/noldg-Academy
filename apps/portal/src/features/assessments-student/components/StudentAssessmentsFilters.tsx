import { SearchField, Select, type SelectOption } from "@noldg/ui";
import { FILTER_ALL_VALUE } from "./assessment-display-helpers";

export interface StudentAssessmentsFiltersProps {
  search: string;
  searchLabel: string;
  searchPlaceholder: string;
  onSearchChange: (value: string) => void;
  typeValue?: string;
  typeLabel: string;
  typePlaceholder: string;
  typeOptions: readonly SelectOption[];
  onTypeChange: (value?: string) => void;
  courseValue?: string;
  courseLabel: string;
  coursePlaceholder: string;
  courseOptions: readonly SelectOption[];
  onCourseChange: (value?: string) => void;
}

/** Shared search, type, and course filter controls for student assessment and result lists.
 * @param props Current URL-backed filter values, localized labels, options, and change callbacks.
 */
export function StudentAssessmentsFilters({
  search,
  searchLabel,
  searchPlaceholder,
  onSearchChange,
  typeValue,
  typeLabel,
  typePlaceholder,
  typeOptions,
  onTypeChange,
  courseValue,
  courseLabel,
  coursePlaceholder,
  courseOptions,
  onCourseChange,
}: StudentAssessmentsFiltersProps) {
  return (
    <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
      <div className="col-span-2 flex flex-col justify-end md:col-span-1">
        <SearchField
          defaultValue={search}
          key={search}
          label={searchLabel}
          onChange={(event) => onSearchChange(event.currentTarget.value)}
          placeholder={searchPlaceholder}
        />
      </div>
      <Select
        id="student-assessments-type-filter"
        label={typeLabel}
        onValueChange={(value) => onTypeChange(value === FILTER_ALL_VALUE ? undefined : value)}
        options={typeOptions}
        placeholder={typePlaceholder}
        value={typeValue ?? FILTER_ALL_VALUE}
      />
      <Select
        id="student-assessments-course-filter"
        label={courseLabel}
        onValueChange={(value) => onCourseChange(value === FILTER_ALL_VALUE ? undefined : value)}
        options={courseOptions}
        placeholder={coursePlaceholder}
        value={courseValue ?? FILTER_ALL_VALUE}
      />
    </div>
  );
}
