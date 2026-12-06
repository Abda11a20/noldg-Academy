import { useState } from "react";
import { useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  ConfirmDialog,
  Container,
  EditorialHighlight,
  ErrorState,
  Heading,
  MetricStrip,
  Skeleton,
  Stack,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AdminStudentDetail } from "@noldg/api/contracts/account";
import { getAdminStudent, updateAdminStudentStatus } from "@noldg/api/endpoints/admin-students";
import { AppError } from "@noldg/api/errors";
import { formatNumber } from "../../../shared/i18n/formatting";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import {
  StudentOrdersSummaryCard,
  StudentProfileSummaryCard,
} from "../components/AdminStudentMobileViews";
import { StudentDevicesCard } from "../components/StudentDevicesCard";

function StudentDetailHeader({
  student,
  isMobile,
  isSuspending,
  actionLabel,
  pending,
  onActionClick,
}: {
  student: AdminStudentDetail;
  isMobile: boolean;
  isSuspending: boolean;
  actionLabel: string;
  pending: boolean;
  onActionClick: () => void;
}) {
  const { t } = useTranslation("adminStudents");
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <div className="flex items-center gap-3.5">
        <Avatar initials={student.name.slice(0, 1)} label={student.name} size="lg" />
        <Stack spacing="sm">
          <div className="flex flex-wrap items-center gap-2.5">
            <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
              {isMobile ? student.name : <EditorialHighlight>{student.name}</EditorialHighlight>}
            </Heading>
            <Badge tone={isSuspending ? "success" : "danger"}>
              {t(`students.statuses.${student.status}`)}
            </Badge>
          </div>
          <Text className="font-latin" size="sm" tone="muted">
            {student.phone}
          </Text>
        </Stack>
      </div>
      <Button
        loading={pending}
        onClick={onActionClick}
        size={isMobile ? "sm" : "md"}
        variant={isSuspending ? "danger" : "primary"}
      >
        {actionLabel}
      </Button>
    </div>
  );
}

function StudentDetailContent({ student }: { student: AdminStudentDetail }) {
  const { t, i18n } = useTranslation("adminStudents");
  const isMobile = useLayoutMode() === "mobile";
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const queryClient = useQueryClient();
  const [statusDialogOpen, setStatusDialogOpen] = useState(false);
  const [statusNotice, setStatusNotice] = useState(false);

  const isSuspending = student.status === "active";
  const nextStatus = isSuspending ? "suspended" : "active";
  const actionLabel = isSuspending
    ? t("studentDetail.suspendAction")
    : t("studentDetail.reactivateAction");

  const statusMutation = useMutation({
    mutationFn: (reason: string) =>
      updateAdminStudentStatus(student.id, { status: nextStatus, reason }),
    onSuccess: () => {
      setStatusDialogOpen(false);
      setStatusNotice(true);
      void queryClient.invalidateQueries({ queryKey: ["admin-students", "detail", student.id] });
      void queryClient.invalidateQueries({ queryKey: ["admin-students", "list"] });
    },
  });

  return (
    <Stack spacing="lg">
      <StudentDetailHeader
        actionLabel={actionLabel}
        isMobile={isMobile}
        isSuspending={isSuspending}
        onActionClick={() => {
          setStatusNotice(false);
          setStatusDialogOpen(true);
        }}
        pending={statusMutation.isPending}
        student={student}
      />

      {isMobile ? (
        <MetricStrip
          items={[
            {
              id: "total",
              value: formatNumber(student.orderCounts.total),
              label: t("studentDetail.ordersTitle"),
            },
            {
              id: "completed",
              value: formatNumber(student.orderCounts.completed),
              label: t("students.statuses.active"),
            },
            {
              id: "devices",
              value: formatNumber(student.devices.length),
              label: t("students.columns.devices"),
            },
          ]}
        />
      ) : null}

      {statusNotice ? <Alert tone="success">{t("studentDetail.statusUpdated")}</Alert> : null}
      {statusMutation.isError ? (
        <Alert tone="danger">{t("studentDetail.statusFailed")}</Alert>
      ) : null}

      <StudentProfileSummaryCard isMobile={isMobile} locale={locale} student={student} />
      <StudentOrdersSummaryCard isMobile={isMobile} student={student} />
      <StudentDevicesCard devices={student.devices} studentId={student.id} />

      <ConfirmDialog
        cancelLabel={t("studentDetail.cancel")}
        closeLabel={t("studentDetail.close")}
        confirmLabel={actionLabel}
        description={
          isSuspending
            ? t("studentDetail.suspendDescription")
            : t("studentDetail.reactivateDescription")
        }
        onConfirm={(reason) => {
          if (reason) statusMutation.mutate(reason);
        }}
        onOpenChange={setStatusDialogOpen}
        open={statusDialogOpen}
        reason={{
          id: "student-status-reason",
          label: t("studentDetail.reasonLabel"),
          hint: t("studentDetail.reasonHint"),
          minimumLength: 3,
        }}
        title={isSuspending ? t("studentDetail.suspendTitle") : t("studentDetail.reactivateTitle")}
      />
    </Stack>
  );
}

function StudentDetailStateView({
  isLoading,
  isError,
  error,
  data,
  onRetry,
}: {
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  data: AdminStudentDetail | undefined;
  onRetry: () => void;
}) {
  const { t } = useTranslation(["adminStudents", "common"]);
  if (!capabilities.adminStudents) {
    return <Alert tone="info">{t("adminStudents:students.unavailable")}</Alert>;
  }
  if (isLoading) {
    return (
      <Stack spacing="md">
        <Skeleton height="lg" />
        <Skeleton height="lg" />
      </Stack>
    );
  }
  const errorStatus = error instanceof AppError ? error.status : undefined;
  if (errorStatus === 403) {
    return (
      <ErrorState
        description={t("adminStudents:students.forbiddenBody")}
        title={t("adminStudents:students.forbiddenTitle")}
      />
    );
  }
  if (errorStatus === 404) {
    return (
      <ErrorState
        description={t("adminStudents:students.notFoundBody")}
        title={t("adminStudents:students.notFoundTitle")}
      />
    );
  }
  if (isError || !data) {
    return (
      <ErrorState
        description={t("adminStudents:students.errorBody")}
        onRetry={onRetry}
        retryLabel={t("common:retry")}
        title={t("adminStudents:students.errorTitle")}
      />
    );
  }
  return <StudentDetailContent student={data} />;
}

/** Separated Desktop SurfacePanel and Mobile (`admin_3.html`) student detail page. */
export function AdminStudentDetailPage() {
  const { studentId = "" } = useParams();
  const { t } = useTranslation("adminStudents");
  const isMobile = useLayoutMode() === "mobile";
  const query = useQuery({
    queryKey: ["admin-students", "detail", studentId],
    queryFn: () => getAdminStudent(studentId),
    enabled: capabilities.adminStudents && Boolean(studentId),
  });

  return (
    <Container size="lg">
      <Stack spacing="lg">
        {!isMobile ? (
          <Breadcrumbs
            items={[
              { label: t("studentDetail.breadcrumbList"), to: ROUTE_PATHS.adminStudents },
              { label: query.data?.name ?? studentId },
            ]}
            label={t("studentDetail.breadcrumbList")}
          />
        ) : null}
        <StudentDetailStateView
          data={query.data}
          error={query.error}
          isError={query.isError}
          isLoading={query.isLoading}
          onRetry={() => void query.refetch()}
        />
      </Stack>
    </Container>
  );
}
