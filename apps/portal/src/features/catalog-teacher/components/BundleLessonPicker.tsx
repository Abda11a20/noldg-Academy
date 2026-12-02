import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Badge, Button, Checkbox, Chip, SearchField } from "@noldg/ui";
import type { CatalogLesson } from "@noldg/api/contracts/catalog";

interface BundleLessonPickerProps {
  lessons: CatalogLesson[];
  allLessons: CatalogLesson[];
  selectedIds: string[];
  announcedCount: number;
  search: string;
  loading: boolean;
  onSearchChange: (search: string) => void;
  onToggleLesson: (lessonId: string, checked: boolean | "indeterminate") => void;
}

interface BundleLessonListProps {
  hasAnyLessons: boolean;
  lessons: CatalogLesson[];
  loading: boolean;
  selectedIds: string[];
  onToggleLesson: (lessonId: string, checked: boolean | "indeterminate") => void;
}

function BundleLessonList(props: BundleLessonListProps) {
  const { t } = useTranslation(["catalog"]);
  if (props.loading) {
    return <p className="py-2 text-sm text-foreground-muted">{t("catalog:loadingLessons")}</p>;
  }
  if (!props.hasAnyLessons) {
    return (
      <p className="py-2 text-sm text-foreground-muted">{t("catalog:bundleNoLessonsInCourse")}</p>
    );
  }
  if (props.lessons.length === 0) {
    return (
      <p className="py-2 text-sm text-foreground-muted">{t("catalog:bundleNoMatchingLessons")}</p>
    );
  }
  return (
    <ul className="max-h-48 divide-y divide-border overflow-y-auto">
      {props.lessons.map((lesson) => (
        <li className="flex items-center justify-between gap-2 py-2" key={lesson.id}>
          <Checkbox
            checked={props.selectedIds.includes(lesson.id)}
            id={`bundle-lesson-${lesson.id}`}
            label={lesson.title}
            onCheckedChange={(checked) => props.onToggleLesson(lesson.id, checked)}
          />
          <Badge tone={lesson.access === "free" ? "neutral" : "info"}>
            {t(lesson.access === "free" ? "catalog:freeAccess" : "catalog:paidAccess")}
          </Badge>
        </li>
      ))}
    </ul>
  );
}

/** Renders a searchable dropdown-style multi-select picker for bundle lessons. @param props Picker state and callbacks. */
export function BundleLessonPicker(props: BundleLessonPickerProps) {
  const { t } = useTranslation(["catalog"]);
  const [open, setOpen] = useState(true);
  const selectedLessons = props.allLessons.filter((lesson) =>
    props.selectedIds.includes(lesson.id),
  );
  const exceedsLimit =
    Number.isFinite(props.announcedCount) &&
    props.announcedCount > 0 &&
    props.selectedIds.length > props.announcedCount;
  const summary =
    props.selectedIds.length > 0
      ? t("catalog:bundleLessonsSelectedCount", { count: props.selectedIds.length })
      : t("catalog:bundleLessonsPlaceholder");

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium text-foreground">{t("catalog:chooseLessons")}</legend>
      <Button
        aria-expanded={open}
        className="w-full justify-between font-normal"
        iconEnd={open ? "chevronUp" : "chevronDown"}
        onClick={() => setOpen((current) => !current)}
        type="button"
        variant="secondary"
      >
        {summary}
      </Button>
      {selectedLessons.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {selectedLessons.map((lesson) => (
            <Chip
              key={lesson.id}
              onRemove={() => props.onToggleLesson(lesson.id, false)}
              removeLabel={t("catalog:removeBundleLesson", { title: lesson.title })}
            >
              {lesson.title}
            </Chip>
          ))}
        </div>
      ) : null}
      {open ? (
        <div className="space-y-2 rounded-md border border-border bg-surface p-2.5 shadow-sm">
          <SearchField
            id="bundle-lesson-search"
            label={t("catalog:searchLessons")}
            onChange={(event) => props.onSearchChange(event.currentTarget.value)}
            placeholder={t("catalog:searchLessonsPlaceholder")}
            value={props.search}
          />
          <BundleLessonList
            hasAnyLessons={props.allLessons.length > 0}
            lessons={props.lessons}
            loading={props.loading}
            onToggleLesson={props.onToggleLesson}
            selectedIds={props.selectedIds}
          />
        </div>
      ) : null}
      {exceedsLimit ? (
        <p className="text-sm text-danger">{t("catalog:bundleLessonLimit")}</p>
      ) : null}
    </fieldset>
  );
}
