import { useTranslation } from "react-i18next";
import {
  Badge,
  DescriptionList,
  EditorialRow,
  EmptyState,
  ErrorState,
  Heading,
  Icon,
  Link,
  SearchField,
  SegmentTabs,
  SectionHeader,
  Skeleton,
  Stack,
  SurfacePanel,
} from "@noldg/ui";
import type { AdminStudentDetail, AdminStudentSummary } from "@noldg/api/contracts/account";
import { AppError } from "@noldg/api/errors";
import { getAdminStudentPath, ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";

/** Solid circular primary monogram avatar used across admin student lists. */
export function StudentMonogram({ name }: { name: string }) {
  return (
    <span
      aria-hidden="true"
      className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
    >
      {name.slice(0, 1)}
    </span>
  );
}

/** Shared forbidden/recoverable error view for admin student queries. */
export function StudentsErrorView({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  const { t } = useTranslation(["adminStudents", "common"]);
  const isForbidden = error instanceof AppError && error.status === 403;
  return (
    <ErrorState
      description={
        isForbidden
          ? t("adminStudents:students.forbiddenBody")
          : t("adminStudents:students.errorBody")
      }
      {...(isForbidden ? {} : { onRetry, retryLabel: t("common:retry") })}
      title={
        isForbidden
          ? t("adminStudents:students.forbiddenTitle")
          : t("adminStudents:students.errorTitle")
      }
    />
  );
}

/** Mobile & APK students list with SegmentTabs, underline search, and monogram EditorialRows (`admin_3.html`). */
export function MobileStudentsSection({
  q,
  status,
  items,
  isLoading,
  isError,
  error,
  onUpdate,
  onRetry,
}: {
  q: string;
  status: string;
  items: readonly AdminStudentSummary[];
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onUpdate: (updates: Record<string, string | null>) => void;
  onRetry: () => void;
}) {
  const { t } = useTranslation("adminStudents");
  const statusTabs = [
    { value: "all", label: t("students.allStatuses") },
    { value: "active", label: t("students.statuses.active") },
    { value: "suspended", label: t("students.statuses.suspended") },
  ];

  return (
    <div className="space-y-4">
      <SegmentTabs
        items={statusTabs}
        label={t("students.statusLabel")}
        onValueChange={(value) => onUpdate({ status: value === "all" ? null : value, page: null })}
        value={status || "all"}
      />
      <SearchField
        label={t("students.searchLabel")}
        onChange={(event) => onUpdate({ q: event.target.value || null, page: null })}
        placeholder={t("students.searchPlaceholder")}
        value={q}
        variant="underline"
      />
      {isLoading ? (
        <Stack spacing="sm">
          <Skeleton height="lg" />
          <Skeleton height="lg" />
        </Stack>
      ) : isError ? (
        <StudentsErrorView error={error} onRetry={onRetry} />
      ) : items.length === 0 ? (
        <EmptyState
          description={t("students.emptyBody")}
          icon="users"
          title={t("students.emptyTitle")}
        />
      ) : (
        <div>
          {items.map((student) => (
            <EditorialRow
              key={student.id}
              leading={<StudentMonogram name={student.name} />}
              subtitle={`${student.track?.name ?? t("students.noTrack")} · ${student.phone ?? "—"}`}
              title={student.name}
              to={getAdminStudentPath(student.id)}
              trailing={
                <Badge size="sm" tone={student.status === "active" ? "success" : "danger"}>
                  {t(`students.statuses.${student.status}`)}
                </Badge>
              }
            />
          ))}
        </div>
      )}
    </div>
  );
}

/** Separated Desktop SurfacePanel and Mobile hairline student profile summary block. */
export function StudentProfileSummaryCard({
  student,
  locale,
  isMobile,
}: {
  student: AdminStudentDetail;
  locale: string;
  isMobile: boolean;
}) {
  const { t } = useTranslation("adminStudents");
  if (isMobile) {
    return (
      <section>
        <SectionHeader level={3} title={t("studentDetail.profileTitle")} />
        <EditorialRow subtitle={student.phone ?? "—"} title={t("studentDetail.phone")} />
        <EditorialRow
          subtitle={student.parentPhone ?? "—"}
          title={t("studentDetail.parentPhone")}
        />
        <EditorialRow
          subtitle={student.track?.name ?? t("students.noTrack")}
          title={t("studentDetail.track")}
        />
        <EditorialRow
          subtitle={formatCairoDateTime(student.createdAt, locale)}
          title={t("studentDetail.createdAt")}
        />
      </section>
    );
  }
  return (
    <SurfacePanel>
      <Stack spacing="md">
        <Heading level={2} size="md">
          {t("studentDetail.profileTitle")}
        </Heading>
        <DescriptionList
          columns={2}
          items={[
            { term: t("studentDetail.phone"), description: student.phone ?? "—" },
            { term: t("studentDetail.parentPhone"), description: student.parentPhone ?? "—" },
            {
              term: t("studentDetail.track"),
              description: student.track?.name ?? t("students.noTrack"),
            },
            {
              term: t("studentDetail.createdAt"),
              description: formatCairoDateTime(student.createdAt, locale),
            },
            {
              term: t("studentDetail.status"),
              description: t(`students.statuses.${student.status}`),
            },
          ]}
        />
      </Stack>
    </SurfacePanel>
  );
}

/** Separated Desktop SurfacePanel and Mobile hairline student orders summary block. */
export function StudentOrdersSummaryCard({
  student,
  isMobile,
}: {
  student: AdminStudentDetail;
  isMobile: boolean;
}) {
  const { t } = useTranslation("adminStudents");
  const ordersLink = `${ROUTE_PATHS.adminOrders}?q=${encodeURIComponent(student.name)}`;
  if (isMobile) {
    return (
      <section>
        <SectionHeader level={3} title={t("studentDetail.ordersTitle")} />
        <EditorialRow
          subtitle={t("studentDetail.ordersTotal", { count: student.orderCounts.total })}
          title={t("studentDetail.viewStudentOrders")}
          to={ordersLink}
          trailing={<Icon color="muted" direction="auto" name="chevronEnd" size="sm" />}
        />
      </section>
    );
  }
  return (
    <SurfacePanel>
      <Stack spacing="md">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Heading level={2} size="md">
            {t("studentDetail.ordersTitle")}
          </Heading>
          <Link to={ordersLink}>{t("studentDetail.viewStudentOrders")}</Link>
        </div>
        <div className="flex flex-wrap gap-2">
          <Badge tone="neutral">
            {t("studentDetail.ordersTotal", { count: student.orderCounts.total })}
          </Badge>
          <Badge tone="success">
            {t("studentDetail.ordersCompleted", { count: student.orderCounts.completed })}
          </Badge>
          <Badge tone="warning">
            {t("studentDetail.ordersPending", { count: student.orderCounts.pending })}
          </Badge>
          <Badge tone="danger">
            {t("studentDetail.ordersRejected", { count: student.orderCounts.rejected })}
          </Badge>
        </div>
      </Stack>
    </SurfacePanel>
  );
}
