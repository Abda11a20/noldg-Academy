import { useState } from "react";
import { useParams } from "react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Breadcrumbs,
  Button,
  Card,
  CardBody,
  ConfirmDialog,
  Container,
  DescriptionList,
  ErrorState,
  Heading,
  Link,
  Skeleton,
  Stack,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AdminStudentDetail } from "@noldg/api/contracts/account";
import { getAdminStudent, updateAdminStudentStatus } from "@noldg/api/endpoints/admin-students";
import { AppError } from "@noldg/api/errors";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { formatCairoDateTime } from "../../../shared/time/time";
import { StudentDevicesCard } from "../components/StudentDevicesCard";

function StudentProfileSummaryCard({
  student,
  locale,
}: {
  student: AdminStudentDetail;
  locale: string;
}) {
  const { t } = useTranslation("adminStudents");
  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("studentDetail.profileTitle")}
          </Heading>
          <DescriptionList
            columns={2}
            items={[
              { term: t("studentDetail.email"), description: student.email },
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
      </CardBody>
    </Card>
  );
}

function StudentOrdersSummaryCard({ student }: { student: AdminStudentDetail }) {
  const { t } = useTranslation("adminStudents");
  const ordersLink = `${ROUTE_PATHS.adminOrders}?q=${encodeURIComponent(student.name)}`;
  return (
    <Card>
      <CardBody>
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
      </CardBody>
    </Card>
  );
}

function StudentDetailContent({ student }: { student: AdminStudentDetail }) {
  const { t, i18n } = useTranslation("adminStudents");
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
      <div className="flex flex-wrap items-start justify-between gap-4">
        <Stack spacing="sm">
          <div className="flex items-center gap-3">
            <Heading level={1}>{student.name}</Heading>
            <Badge tone={isSuspending ? "success" : "danger"}>
              {t(`students.statuses.${student.status}`)}
            </Badge>
          </div>
          <Text tone="muted">{student.email}</Text>
        </Stack>
        <Button
          loading={statusMutation.isPending}
          onClick={() => {
            setStatusNotice(false);
            setStatusDialogOpen(true);
          }}
          variant={isSuspending ? "danger" : "primary"}
        >
          {actionLabel}
        </Button>
      </div>

      {statusNotice ? <Alert tone="success">{t("studentDetail.statusUpdated")}</Alert> : null}
      {statusMutation.isError ? (
        <Alert tone="danger">{t("studentDetail.statusFailed")}</Alert>
      ) : null}

      <StudentProfileSummaryCard locale={locale} student={student} />
      <StudentOrdersSummaryCard student={student} />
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

/** Admin student detail page showing profile, status controls, orders summary, and devices. */
export function AdminStudentDetailPage() {
  const { studentId = "" } = useParams();
  const { t } = useTranslation("adminStudents");
  const query = useQuery({
    queryKey: ["admin-students", "detail", studentId],
    queryFn: () => getAdminStudent(studentId),
    enabled: capabilities.adminStudents && Boolean(studentId),
  });

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <Breadcrumbs
          items={[
            { label: t("studentDetail.breadcrumbList"), to: ROUTE_PATHS.adminStudents },
            { label: query.data?.name ?? studentId },
          ]}
          label={t("studentDetail.breadcrumbList")}
        />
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
