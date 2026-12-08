import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  EditorialRow,
  EmptyState,
  ErrorState,
  Icon,
  SearchField,
  SegmentTabs,
  Skeleton,
  StickyBottomBar,
} from "@noldg/ui";
import type { CatalogLesson } from "@noldg/api/contracts/catalog";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { getTeacherLessonPath } from "../../../shared/navigation/routes";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import type { useCatalogQueries } from "../hooks/useCatalogQueries";
import type { TFunction } from "i18next";

type CatalogTranslate = TFunction<["catalog", "common", "errors"]>;

export const VIDEO_STATE_LABELS = {
  none: "catalog:videoNone",
  uploading: "catalog:videoUploading",
  processing: "catalog:videoProcessing",
  ready: "catalog:videoReady",
  failed: "catalog:videoFailed",
  archived: "catalog:videoArchived",
} as const;

export function getLessonPriceLabel(lesson: CatalogLesson, t: CatalogTranslate): string {
  if (lesson.access === "free") return t("catalog:freeAccess");
  if (lesson.price === undefined) return t("catalog:paidAccess");
  return formatMoney(lesson.price);
}

export function getLessonBadgeTone(lesson: CatalogLesson): "primary" | "warning" | "neutral" {
  if (lesson.status === "published") return "primary";
  if (lesson.videoState === "uploading" || lesson.videoState === "processing") return "warning";
  return "neutral";
}

export function getLessonErrorContent(
  isError: boolean,
  error: unknown,
  retry: () => void,
  t: CatalogTranslate,
) {
  if (!isError) return undefined;
  const title = isForbiddenError(error) ? t("errors:forbidden") : t("catalog:coursesLoadError");
  return (
    <ErrorState description={title} onRetry={retry} retryLabel={t("catalog:retry")} title={title} />
  );
}

/** Mobile editorial lesson list with hairline rows, status tabs, and sticky create action. */
export function LessonsMobileList({
  courseId,
  lessons,
  search,
  statusFilter,
  onSearch,
  onStatusChange,
  onRetry,
  onCreate,
}: {
  courseId: string;
  lessons: ReturnType<typeof useCatalogQueries>["lessons"];
  search: string;
  statusFilter: string;
  onSearch: (next: string) => void;
  onStatusChange: (next: string) => void;
  onRetry: () => void;
  onCreate: () => void;
}) {
  const { t } = useTranslation(["catalog", "common", "errors"]);
  const items = lessons.data?.items ?? [];
  const errorContent = getLessonErrorContent(lessons.isError, lessons.error, onRetry, t);
  const showList = !lessons.isPending && !lessons.isError;

  return (
    <div className="space-y-4 pb-24">
      <SearchField
        label={t("catalog:searchLessons")}
        onChange={(event) => onSearch(event.currentTarget.value)}
        value={search}
      />
      <SegmentTabs
        items={[
          { value: "all", label: t("catalog:allStatuses") },
          { value: "published", label: t("catalog:published") },
          { value: "draft", label: t("catalog:draft") },
          { value: "archived", label: t("catalog:archived") },
        ]}
        label={t("catalog:statusFilter")}
        onValueChange={onStatusChange}
        value={statusFilter}
      />
      {lessons.isPending ? <Skeleton height="lg" /> : null}
      {errorContent}
      {showList && items.length === 0 ? (
        <EmptyState
          description={t("catalog:lessonsEmptyDescription")}
          icon="book"
          title={t("catalog:lessonsEmptyTitle")}
        />
      ) : null}
      {showList && items.length > 0 ? (
        <div>
          {items.map((lesson, idx) => (
            <EditorialRow
              key={lesson.id}
              leading={<Icon color="primary" name="video" size="sm" />}
              subtitle={`${getLessonPriceLabel(lesson, t)} · ${t(VIDEO_STATE_LABELS[lesson.videoState])}`}
              title={`${formatNumber(idx + 1)}. ${lesson.title}`}
              to={getTeacherLessonPath(courseId, lesson.id)}
              trailing={
                <Badge size="sm" tone={getLessonBadgeTone(lesson)}>
                  {t(`catalog:${lesson.status}`)}
                </Badge>
              }
            />
          ))}
        </div>
      ) : null}
      <StickyBottomBar>
        <Button fullWidth iconStart="plus" onClick={onCreate} size="lg">
          {t("catalog:createLesson")}
        </Button>
      </StickyBottomBar>
    </div>
  );
}
