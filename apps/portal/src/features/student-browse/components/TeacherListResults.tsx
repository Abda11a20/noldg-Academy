import { useTranslation } from "react-i18next";
import type { BrowseTeacher, BrowseTeacherList } from "@noldg/api/contracts/browse";
import { AppError } from "@noldg/api/errors";
import {
  Avatar,
  Button,
  EditorialRow,
  EmptyState,
  ErrorState,
  Icon,
  Pagination,
  Skeleton,
} from "@noldg/ui";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { getStudentTeacherPath } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { TeacherCard } from "./TeacherCard";
import { STUDENT_BROWSE_PAGE_SIZE_OPTIONS } from "../constants";

function loadErrorDescriptionKey(
  error: unknown,
): "errors:invalidResponse" | "loadErrorDescription" | "errors:requestFailed" {
  if (error instanceof AppError && error.code === "RESPONSE_VALIDATION_FAILED")
    return "errors:invalidResponse";
  if (error instanceof AppError && (error.code === "NETWORK_ERROR" || error.code === "TIMEOUT"))
    return "loadErrorDescription";
  return "errors:requestFailed";
}

function getInitial(name: string): string {
  const cleaned = name.replace(/^(?:أ|د|م)\.\s*/u, "").trim();
  return (cleaned || name).slice(0, 1);
}

function MobileTeacherList({
  items,
  returnSearch,
  page,
  pageSize,
  total,
  onPageChange,
}: {
  items: readonly BrowseTeacher[];
  returnSearch: string;
  page: number;
  pageSize: number;
  total: number;
  onPageChange: (page: number) => void;
}) {
  const { t, i18n } = useTranslation(["browse", "common"]);
  const arabic = i18n.resolvedLanguage?.startsWith("ar") ?? true;

  return (
    <div className="space-y-4">
      <div className="border-t border-border-strong">
        {items.map((teacher) => {
          const name = arabic ? (teacher.nameAr ?? teacher.name) : teacher.name;
          const subjects = teacher.subjects
            .map((subject) =>
              t(`subjects.${subject.id.replace("subject-", "")}`, { defaultValue: subject.name }),
            )
            .join(" · ");
          return (
            <EditorialRow
              key={teacher.id}
              leading={
                <Avatar
                  initials={getInitial(name)}
                  label={t("teacherPhoto", { name })}
                  size="sm"
                  {...(teacher.photoUrl ? { remoteSrc: teacher.photoUrl } : {})}
                />
              }
              subtitle={subjects}
              title={name}
              to={getStudentTeacherPath(teacher.id, returnSearch)}
              trailing={<Icon color="muted" direction="auto" name="chevronEnd" size="sm" />}
            />
          );
        })}
      </div>
      {total > pageSize ? (
        <div className="flex items-center justify-between gap-3 pt-1">
          <Button
            disabled={page <= 1}
            onClick={() => onPageChange(page - 1)}
            size="sm"
            variant="secondary"
          >
            {t("common:pagination.previous")}
          </Button>
          <Button
            disabled={page * pageSize >= total}
            onClick={() => onPageChange(page + 1)}
            size="sm"
            variant="secondary"
          >
            {t("common:pagination.next")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

interface TeacherListResultsProps {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  data: BrowseTeacherList | undefined;
  returnSearch: string;
  onRetry: () => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

/** Renders teacher list loading, error, empty, and separated Mobile/Desktop result views. */
export function TeacherListResults(props: TeacherListResultsProps) {
  const { t } = useTranslation(["browse", "common", "errors"]);
  const layoutMode = useLayoutMode();

  if (props.isPending) {
    return (
      <div className="grid gap-4 sm:grid-cols-2" aria-label={t("loadingTeachers")}>
        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton className="h-32 rounded-2xl" key={index} />
        ))}
      </div>
    );
  }
  if (props.isError) {
    if (isForbiddenError(props.error))
      return <ErrorState title={t("forbiddenTitle")} description={t("forbiddenDescription")} />;
    return (
      <ErrorState
        title={t("loadErrorTitle")}
        description={t(loadErrorDescriptionKey(props.error))}
        retryLabel={t("common:retry")}
        onRetry={props.onRetry}
      />
    );
  }
  if (props.data?.items.length === 0)
    return <EmptyState icon="users" title={t("emptyTitle")} description={t("emptyDescription")} />;
  if (!props.data?.items.length) return null;

  if (layoutMode === "mobile") {
    return (
      <MobileTeacherList
        items={props.data.items}
        onPageChange={props.onPageChange}
        page={props.data.page}
        pageSize={props.data.pageSize}
        returnSearch={props.returnSearch}
        total={props.data.total}
      />
    );
  }

  return (
    <>
      <ul className="grid list-none grid-cols-1 gap-4 p-0 lg:grid-cols-2">
        {props.data.items.map((teacher) => (
          <li key={teacher.id}>
            <TeacherCard teacher={teacher} returnSearch={props.returnSearch} />
          </li>
        ))}
      </ul>
      <Pagination
        page={props.data.page}
        pageSize={props.data.pageSize}
        total={props.data.total}
        pageLabel={t("common:pagination.label")}
        pageSizeLabel={t("common:pagination.pageSize")}
        pageSizePlaceholder={t("common:pagination.pageSize")}
        previousLabel={t("common:pagination.previous")}
        nextLabel={t("common:pagination.next")}
        pageSizeOptions={STUDENT_BROWSE_PAGE_SIZE_OPTIONS}
        pageStatus={(page, count) => t("common:pagination.status", { page, pageCount: count })}
        onPageChange={props.onPageChange}
        onPageSizeChange={props.onPageSizeChange}
      />
    </>
  );
}
