import { useTranslation } from "react-i18next";
import type {
  AssessmentAttemptList,
  AssessmentAttemptSummary,
} from "@noldg/api/contracts/assessments";
import {
  Badge,
  Breadcrumbs,
  Button,
  Checkbox,
  Container,
  DataTable,
  EditorialHighlight,
  EmptyState,
  Heading,
  Icon,
  Pagination,
  Skeleton,
  SurfacePanel,
  Text,
  TextField,
  type IconName,
} from "@noldg/ui";
import { formatNumber } from "../../../shared/i18n/formatting";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";
import { getTeacherCoursePath } from "../../../shared/navigation/routes";
import { getTeacherAssessmentAttemptPath } from "../routes";
import { ASSESSMENT_PAGE_SIZE_OPTIONS } from "../constants";
import { AssessmentResultsMobileView } from "./AssessmentResultsMobileView";

interface AssessmentResultsContentProps {
  courseId: string;
  assessmentId: string;
  data: AssessmentAttemptList;
  language: string;
  search: string;
  suspicious: boolean;
  filters: Record<string, string>;
  onSearchChange: (search: string) => void;
  onFiltersChange: (filters: Record<string, string>) => void;
  onPageChange: (page: number) => void;
  onPageSizeChange: (pageSize: number) => void;
}

function ResultsMetricStrip({ data }: { data: AssessmentAttemptList }) {
  const { t } = useTranslation("assessments");
  const cells: Array<{
    id: string;
    icon: IconName;
    value: string;
    label: string;
    caption?: string;
  }> = [
    { id: "attempts", icon: "users", value: formatNumber(data.total), label: t("attemptsMetric") },
    ...(data.summary
      ? [
          {
            id: "average",
            icon: "award" as IconName,
            value:
              data.summary.averageScore === null
                ? t("notAvailable")
                : formatNumber(data.summary.averageScore),
            label: t("averageScoreMetric"),
          },
          {
            id: "manual",
            icon: "check" as IconName,
            value: formatNumber(data.summary.manualCount),
            label: t("manualSubmissionsMetric"),
          },
          {
            id: "auto",
            icon: "clock" as IconName,
            value: formatNumber(data.summary.autoCount),
            label: t("automaticSubmissionsMetric"),
            caption: t("suspiciousCount", { count: data.summary.suspiciousCount }),
          },
        ]
      : []),
  ];

  return (
    <SurfacePanel
      className="grid grid-cols-1 divide-y divide-border sm:grid-cols-2 lg:grid-cols-4 lg:divide-x lg:divide-y-0"
      padded={false}
    >
      {cells.map((cell) => (
        <div className="flex items-start gap-3.5 px-5 py-4" key={cell.id}>
          <span className="mt-0.5 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface-muted text-foreground">
            <Icon name={cell.icon} size="sm" />
          </span>
          <div className="min-w-0">
            <div className="font-display text-2xl font-bold leading-snug tabular-nums text-foreground">
              {cell.value}
            </div>
            <div className="mt-0.5 text-xs font-medium text-foreground-muted">{cell.label}</div>
            {cell.caption ? (
              <div className="mt-0.5 text-xs text-foreground-muted">{cell.caption}</div>
            ) : null}
          </div>
        </div>
      ))}
    </SurfacePanel>
  );
}

/** Renders result metrics, filters, and server-paged attempt rows across Mobile and Desktop. */
export function AssessmentResultsContent(props: AssessmentResultsContentProps) {
  const { t } = useTranslation("assessments");
  const isMobile = useLayoutMode() === "mobile";

  const updateSuspicious = (checked: boolean | "indeterminate") => {
    const next = { ...props.filters };
    if (checked === true) next.suspicious = "true";
    else delete next.suspicious;
    props.onFiltersChange(next);
  };

  const pagination = props.data.items.length ? (
    <Pagination
      nextLabel={t("nextPage")}
      onPageChange={props.onPageChange}
      onPageSizeChange={props.onPageSizeChange}
      page={props.data.page}
      pageLabel={t("paginationLabel")}
      pageSize={props.data.pageSize}
      pageSizeLabel={t("pageSizeLabel")}
      pageSizeOptions={ASSESSMENT_PAGE_SIZE_OPTIONS}
      pageSizePlaceholder={t("pageSizePlaceholder")}
      pageStatus={(page, pageCount) => t("pageStatus", { page, pageCount })}
      previousLabel={t("previousPage")}
      total={props.data.total}
    />
  ) : null;

  if (isMobile) {
    return (
      <section className="space-y-4">
        <AssessmentResultsMobileView
          assessmentId={props.assessmentId}
          courseId={props.courseId}
          data={props.data}
          language={props.language}
          onSearchChange={props.onSearchChange}
          onSuspiciousChange={updateSuspicious}
          search={props.search}
          suspicious={props.suspicious}
        />
        {pagination}
      </section>
    );
  }

  const columns = [
    {
      id: "student",
      header: t("studentColumn"),
      render: (row: AssessmentAttemptSummary) => (
        <span className="font-semibold text-foreground">{row.student.name}</span>
      ),
    },
    {
      id: "score",
      header: t("scoreColumn"),
      render: (row: AssessmentAttemptSummary) =>
        t("scoreValue", {
          score: row.score === null ? t("notSubmitted") : formatNumber(row.score),
          total: formatNumber(row.total),
        }),
    },
    {
      id: "submitted",
      header: t("submittedColumn"),
      render: (row: AssessmentAttemptSummary) =>
        row.submittedAt ? formatCairoDateTime(row.submittedAt, props.language) : t("notSubmitted"),
    },
    {
      id: "reason",
      header: t("submitReasonColumn"),
      render: (row: AssessmentAttemptSummary) =>
        row.submitReason ? t(`submitReason.${row.submitReason}`) : t("notSubmitted"),
    },
    {
      id: "suspicious",
      header: t("suspiciousColumn"),
      render: (row: AssessmentAttemptSummary) => (
        <Badge size="sm" tone={row.suspicious ? "danger" : "neutral"}>
          {t(row.suspicious ? "yes" : "no")}
        </Badge>
      ),
    },
  ];

  return (
    <Container size="lg">
      <section className="space-y-6">
        <Breadcrumbs
          items={[
            { label: t("course"), to: getTeacherCoursePath(props.courseId) },
            { label: t("resultsTitle") },
          ]}
          label={t("breadcrumbs")}
        />
        <Heading className="text-3xl" level={1} size="xl">
          <EditorialHighlight>{t("resultsTitle")}</EditorialHighlight>
        </Heading>
        <ResultsMetricStrip data={props.data} />
        <SurfacePanel className="flex flex-wrap items-end gap-4 py-4">
          <div className="w-full sm:w-72">
            <TextField
              id="assessment-result-search"
              label={t("studentSearchLabel")}
              onChange={(event) => props.onSearchChange(event.currentTarget.value)}
              value={props.search}
            />
          </div>
          <Checkbox
            checked={props.suspicious}
            id="assessment-suspicious-filter"
            label={t("suspiciousFilter")}
            onCheckedChange={updateSuspicious}
          />
        </SurfacePanel>
        <SurfacePanel className="overflow-hidden" padded={false}>
          <div className="p-5">
            <DataTable
              actionColumnLabel={t("actions")}
              columns={columns}
              emptyContent={
                <EmptyState
                  description={t("noAttemptsDescription")}
                  icon="users"
                  title={t("noAttemptsTitle")}
                />
              }
              getRowKey={(row) => row.id}
              label={t("resultsListLabel")}
              loading={false}
              loadingContent={<Skeleton height="md" />}
              rowActions={(row) => (
                <Button
                  size="sm"
                  to={getTeacherAssessmentAttemptPath(props.courseId, props.assessmentId, row.id)}
                  variant="secondary"
                >
                  {t("viewAttempt")}
                </Button>
              )}
              rows={props.data.items}
            />
          </div>
          {pagination ? (
            <div className="border-t border-border bg-surface-muted/40 px-5 py-3">{pagination}</div>
          ) : null}
        </SurfacePanel>
        <Text size="sm" tone="muted">
          {t("serverScoresNotice")}
        </Text>
      </section>
    </Container>
  );
}
