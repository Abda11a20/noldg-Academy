import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import {
  Badge,
  Button,
  ConfirmDialog,
  DataTable,
  EmptyState,
  Pagination,
  SearchField,
  Select,
  Skeleton,
} from "@noldg/ui";
import type { DataColumn } from "@noldg/ui";
import type { CatalogLesson } from "@noldg/api/contracts/catalog";
import { useListUrlState } from "../../../shared/navigation/useListUrlState";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";
import { getFormattingLocale } from "../../../shared/i18n/formatting";
import { CATALOG_PAGE_SIZE_OPTIONS } from "../constants";
import { useCatalogQueries } from "../hooks/useCatalogQueries";
import { getNewTeacherLessonPath, getTeacherLessonPath } from "../../../shared/navigation/routes";
import { useCatalogMutations } from "../hooks/useCatalogMutations";
import { LessonRowActions } from "./LessonRowActions";
import {
  getLessonBadgeTone,
  getLessonErrorContent,
  getLessonPriceLabel,
  LessonsMobileList,
  VIDEO_STATE_LABELS,
} from "./LessonsMobileList";
import type { TFunction } from "i18next";

type CatalogTranslate = TFunction<["catalog", "common", "errors"]>;
const LESSON_STATUS_LABELS = {
  draft: "catalog:draft",
  published: "catalog:published",
  archived: "catalog:archived",
} as const;

function makeLessonColumns(
  t: CatalogTranslate,
  language: string | undefined,
): DataColumn<CatalogLesson>[] {
  const locale = getFormattingLocale(language);
  return [
    { id: "title", header: t("catalog:lessonTitle"), render: (lesson) => lesson.title },
    {
      id: "status",
      header: t("catalog:lessonStatus"),
      render: (lesson) => (
        <Badge size="sm" tone={getLessonBadgeTone(lesson)}>
          {t(`catalog:${lesson.status}`)}
        </Badge>
      ),
    },
    {
      id: "window",
      header: t("catalog:lessonWindow"),
      render: (lesson) =>
        `${formatCairoDateTime(lesson.availableFrom, locale)} – ${formatCairoDateTime(lesson.availableUntil, locale)}`,
    },
    {
      id: "access",
      header: t("catalog:lessonAccess"),
      render: (lesson) => getLessonPriceLabel(lesson, t),
    },
    {
      id: "video",
      header: t("catalog:videoState"),
      render: (lesson) => t(VIDEO_STATE_LABELS[lesson.videoState]),
    },
  ];
}

function LessonsDesktopFilters({
  search,
  filters,
  onSearch,
  onFilter,
  onCreate,
}: {
  search: string;
  filters: Record<string, string>;
  onSearch: (value: string) => void;
  onFilter: (key: string, value: string) => void;
  onCreate: () => void;
}) {
  const { t } = useTranslation(["catalog", "common", "errors"]);
  const statusOptions = [
    { value: "all", label: t("catalog:allStatuses") },
    ...Object.entries(LESSON_STATUS_LABELS).map(([value, key]) => ({ value, label: t(key) })),
  ];
  const accessOptions = [
    { value: "all", label: t("catalog:allAccessTypes") },
    { value: "free", label: t("catalog:freeAccess") },
    { value: "paid", label: t("catalog:paidAccess") },
  ];
  const availabilityOptions = [
    { value: "all", label: t("catalog:allAvailability") },
    { value: "available", label: t("catalog:availableNow") },
    { value: "unavailable", label: t("catalog:notAvailableNow") },
  ];

  return (
    <div className="flex flex-wrap items-end gap-3">
      <SearchField
        label={t("catalog:searchLessons")}
        onChange={(event) => onSearch(event.currentTarget.value)}
        value={search}
      />
      <Select
        id="lesson-status-filter"
        label={t("catalog:statusFilter")}
        onValueChange={(value) => onFilter("status", value)}
        options={statusOptions}
        placeholder={t("catalog:allStatuses")}
        value={filters.status ?? "all"}
      />
      <Select
        id="lesson-access-filter"
        label={t("catalog:accessFilter")}
        onValueChange={(value) => onFilter("access", value)}
        options={accessOptions}
        placeholder={t("catalog:allAccessTypes")}
        value={filters.access ?? "all"}
      />
      <Select
        id="lesson-availability-filter"
        label={t("catalog:availabilityFilter")}
        onValueChange={(value) => onFilter("availability", value)}
        options={availabilityOptions}
        placeholder={t("catalog:allAvailability")}
        value={filters.availability ?? "all"}
      />
      <Button iconStart="plus" onClick={onCreate}>
        {t("catalog:createLesson")}
      </Button>
    </div>
  );
}

/** Renders a URL-backed, filterable course lesson list across Mobile and Desktop. */
export function LessonsPanel({ courseId }: { courseId: string }) {
  const { t, i18n } = useTranslation(["catalog", "common", "errors"]);
  const layoutMode = useLayoutMode();
  const navigate = useNavigate();
  const [archiveTarget, setArchiveTarget] = useState<CatalogLesson | undefined>();
  const mutations = useCatalogMutations(courseId);
  const { state, setSearch, setFilters, setPage, setPageSize } = useListUrlState();
  const { lessons } = useCatalogQueries(courseId, state, false);

  const setFilter = (key: string, value: string) => {
    const filters = { ...state.filters };
    if (value === "all") delete filters[key];
    else filters[key] = value;
    setFilters(filters);
  };

  const openCreate = () => void navigate(getNewTeacherLessonPath(courseId));

  if (layoutMode === "mobile") {
    return (
      <LessonsMobileList
        courseId={courseId}
        lessons={lessons}
        onCreate={openCreate}
        onRetry={() => void lessons.refetch()}
        onSearch={setSearch}
        onStatusChange={(value) => setFilter("status", value)}
        search={state.search}
        statusFilter={state.filters.status ?? "all"}
      />
    );
  }

  return (
    <div className="space-y-4">
      <LessonsDesktopFilters
        filters={state.filters}
        onCreate={openCreate}
        onFilter={setFilter}
        onSearch={setSearch}
        search={state.search}
      />
      <DataTable
        columns={makeLessonColumns(t, i18n.resolvedLanguage)}
        emptyContent={
          <EmptyState
            description={t("catalog:lessonsEmptyDescription")}
            icon="book"
            title={t("catalog:lessonsEmptyTitle")}
          />
        }
        errorContent={getLessonErrorContent(
          lessons.isError,
          lessons.error,
          () => void lessons.refetch(),
          t,
        )}
        getRowKey={(lesson) => lesson.id}
        label={t("catalog:lessonsTitle")}
        loading={lessons.isPending}
        loadingContent={<Skeleton height="lg" />}
        rowActions={(lesson) => (
          <LessonRowActions
            lesson={lesson}
            onArchive={() => setArchiveTarget(lesson)}
            onEdit={() => void navigate(getTeacherLessonPath(courseId, lesson.id))}
            onToggleStatus={() =>
              mutations.changeLessonStatusMutation.mutate({
                lessonId: lesson.id,
                status: lesson.status === "published" ? "draft" : "published",
              })
            }
            statusPending={mutations.changeLessonStatusMutation.isPending}
          />
        )}
        rows={lessons.data?.items ?? []}
      />
      <ConfirmDialog
        cancelLabel={t("catalog:cancel")}
        closeLabel={t("catalog:cancel")}
        confirmLabel={t("catalog:archiveLesson")}
        description={t("catalog:archiveLessonDescription")}
        onConfirm={() => {
          if (archiveTarget) {
            mutations.changeLessonStatusMutation.mutate({
              lessonId: archiveTarget.id,
              status: "archived",
            });
          }
          setArchiveTarget(undefined);
        }}
        onOpenChange={(open) => {
          if (!open) setArchiveTarget(undefined);
        }}
        open={Boolean(archiveTarget)}
        title={t("catalog:archiveLesson")}
      />
      <Pagination
        nextLabel={t("catalog:nextPage")}
        onPageChange={setPage}
        onPageSizeChange={setPageSize}
        page={lessons.data?.page ?? state.page}
        pageLabel={t("catalog:paginationLabel")}
        pageSize={state.pageSize}
        pageSizeLabel={t("catalog:pageSize")}
        pageSizeOptions={CATALOG_PAGE_SIZE_OPTIONS}
        pageSizePlaceholder={t("catalog:pageSizePlaceholder")}
        pageStatus={(page, pageCount) => t("common:pagination.status", { page, pageCount })}
        previousLabel={t("catalog:previousPage")}
        total={lessons.data?.total ?? 0}
      />
    </div>
  );
}
