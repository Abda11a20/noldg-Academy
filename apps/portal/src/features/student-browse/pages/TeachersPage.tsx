import { useMemo } from "react";
import { useTranslation } from "react-i18next";
import { useSearchParams } from "react-router";
import { capabilities } from "@noldg/api/config/capabilities";
import { apiMode } from "@noldg/api/mocks/mode";
import type { BrowseTeacherQuery } from "@noldg/api/contracts/browse";
import {
  Badge,
  EditorialHighlight,
  Heading,
  SearchField,
  SegmentTabs,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import { useListUrlState } from "../../../shared/navigation/useListUrlState";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";
import { BrowseFilters } from "../components/BrowseFilters";
import { StudentTrackSelector } from "../components/StudentTrackSelector";
import { TeacherListResults } from "../components/TeacherListResults";
import { BrowseCapabilityNotice } from "../components/BrowseCapabilityNotice";
import {
  STUDENT_BROWSE_DEFAULT_PAGE_SIZE,
  STUDENT_BROWSE_PAGE_SIZE_OPTIONS,
  STUDENT_BROWSE_RATINGS,
  STUDENT_BROWSE_SUBJECTS,
} from "../constants";
import { useStudentTrack } from "../hooks/useStudentTrack";
import { useBrowseTeachers } from "../hooks/useBrowseTeachers";

function queryFromState(
  page: number,
  pageSize: number,
  search: string,
  sort: string | undefined,
  filters: Record<string, string>,
  trackId: string | undefined,
): BrowseTeacherQuery {
  const allowedPageSize = (STUDENT_BROWSE_PAGE_SIZE_OPTIONS as readonly number[]).includes(pageSize)
    ? pageSize
    : STUDENT_BROWSE_DEFAULT_PAGE_SIZE;
  const minRating = filters.minRating;
  const validMinRating =
    minRating !== undefined && (STUDENT_BROWSE_RATINGS as readonly string[]).includes(minRating);
  return {
    page,
    pageSize: allowedPageSize,
    q: search,
    sort: sort === "rating" || sort === "priceAsc" || sort === "priceDesc" ? sort : "newest",
    ...(trackId ? { trackId } : {}),
    ...(filters.subjectId ? { subjectId: filters.subjectId } : {}),
    ...(validMinRating ? { minRating: Number(minRating) } : {}),
    ...(filters.hasFreeLessons === "true" ? { hasFreeLessons: true } : {}),
  };
}

function browseControlsDisabled(): { trackDisabled: boolean; filtersDisabled: boolean } {
  const liveMode = apiMode === "live";
  return {
    trackDisabled: liveMode && !capabilities.studentTrackFilter,
    filtersDisabled: liveMode && !capabilities.teacherBrowseFilters,
  };
}

function MobileTeachersFilters({
  search,
  subjectId,
  disabled,
  onSearch,
  onSubject,
}: {
  search: string;
  subjectId: string;
  disabled: boolean;
  onSearch: (value: string) => void;
  onSubject: (value: string | undefined) => void;
}) {
  const { t } = useTranslation("browse");
  const subjectTabs = [
    { value: "all", label: t("allSubjectsShort") },
    ...STUDENT_BROWSE_SUBJECTS.map((item) => ({ value: item.id, label: t(item.labelKey) })),
  ];

  return (
    <div className="space-y-3">
      <Heading className="text-3xl" level={1} size="xl">
        {t("mobileTeachersTitle")}
      </Heading>
      <SearchField
        disabled={disabled}
        id="browse-mobile-search"
        label={t("mobileSearchLabel")}
        onChange={(event) => onSearch(event.currentTarget.value)}
        placeholder={t("mobileSearchPlaceholder")}
        value={search}
      />
      <SegmentTabs
        className="-mx-5 px-5"
        items={subjectTabs}
        label={t("subjectFilter")}
        onValueChange={(value) => onSubject(value === "all" ? undefined : value)}
        value={subjectId || "all"}
      />
    </div>
  );
}

function DesktopTeachersHeader({
  serverNow,
  language,
  filtersDisabled,
  listState,
  onSetFilter,
}: {
  serverNow: string | undefined;
  language: string;
  filtersDisabled: boolean;
  listState: ReturnType<typeof useListUrlState>;
  onSetFilter: (key: string, value: string | undefined) => void;
}) {
  const { t } = useTranslation("browse");
  return (
    <>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <Heading className="text-3xl" level={1} size="xl">
          <EditorialHighlight>{t("teachersTitle")}</EditorialHighlight>
        </Heading>
        {serverNow ? (
          <Badge tone="neutral">
            {t("serverTime", { time: formatCairoDateTime(serverNow, language) })}
          </Badge>
        ) : null}
      </header>
      <SurfacePanel>
        <BrowseFilters
          disabled={filtersDisabled}
          search={listState.state.search}
          subjectId={listState.state.filters.subjectId ?? ""}
          minRating={listState.state.filters.minRating ?? ""}
          hasFreeLessons={listState.state.filters.hasFreeLessons === "true"}
          sort={listState.state.sort ?? "newest"}
          onSearch={listState.setSearch}
          onSubject={(value) => onSetFilter("subjectId", value)}
          onRating={(value) => onSetFilter("minRating", value)}
          onFreeLessons={(value) => onSetFilter("hasFreeLessons", value ? "true" : undefined)}
          onSort={(value) => listState.setSort(value)}
        />
      </SurfacePanel>
      {serverNow && !capabilities.teacherRatings ? (
        <Text size="sm" tone="muted">
          {t("ratingsUnavailable")}
        </Text>
      ) : null}
    </>
  );
}

/** Renders the URL-backed student teacher catalog with separated Desktop and Mobile/APK layouts. */
export function TeachersPage() {
  const { i18n } = useTranslation(["browse", "common"]);
  const layoutMode = useLayoutMode();
  const listState = useListUrlState();
  const { trackId, manual, setTrack } = useStudentTrack();
  const query = useMemo(
    () =>
      queryFromState(
        listState.state.page,
        listState.state.pageSize || STUDENT_BROWSE_DEFAULT_PAGE_SIZE,
        listState.state.search,
        listState.state.sort,
        listState.state.filters,
        trackId,
      ),
    [listState.state, trackId],
  );
  const result = useBrowseTeachers(query);
  const [params] = useSearchParams();
  const { trackDisabled, filtersDisabled } = browseControlsDisabled();
  const setFilter = (key: string, value: string | undefined) => {
    const filters = { ...listState.state.filters };
    if (value) filters[key] = value;
    else delete filters[key];
    listState.setFilters(filters);
  };

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-5">
      {layoutMode === "mobile" ? (
        <MobileTeachersFilters
          disabled={filtersDisabled}
          onSearch={listState.setSearch}
          onSubject={(value) => setFilter("subjectId", value)}
          search={listState.state.search}
          subjectId={listState.state.filters.subjectId ?? ""}
        />
      ) : (
        <DesktopTeachersHeader
          filtersDisabled={filtersDisabled}
          language={i18n.language}
          listState={listState}
          onSetFilter={setFilter}
          serverNow={result.data?.serverNow}
        />
      )}

      {manual ? (
        <StudentTrackSelector
          {...(trackId ? { trackId } : {})}
          disabled={trackDisabled}
          onChange={setTrack}
        />
      ) : null}
      <BrowseCapabilityNotice />

      <TeacherListResults
        isPending={result.isPending}
        isError={result.isError}
        error={result.error}
        data={result.data}
        returnSearch={params.toString()}
        onRetry={() => void result.refetch()}
        onPageChange={listState.setPage}
        onPageSizeChange={listState.setPageSize}
      />
    </section>
  );
}
