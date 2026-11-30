import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorState,
  Heading,
  Skeleton,
  Stack,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { TeacherGrant } from "@noldg/api/contracts/teacher-students";
import { listTeacherStudentGrants } from "@noldg/api/endpoints/teacher-students";
import { formatCairoDateTime } from "../../../shared/time/time";
import { TEACHER_STUDENTS_QUERY_KEYS } from "../teacher-students-query-keys";
import { GrantAccessDialog } from "./GrantAccessDialog";

function GrantRow({ grant, locale }: { grant: TeacherGrant; locale: "ar-EG" | "en-EG" }) {
  const { t } = useTranslation("teacherStudents");
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 rounded-md border border-border p-3">
      <div className="min-w-0 flex-1">
        <Text className="font-medium">{grant.productName}</Text>
        <Text size="sm" tone="muted">
          {grant.courseTitle}
        </Text>
        <Text size="sm">{grant.reason}</Text>
        <Text size="sm" tone="muted">
          {t("detail.grants.grantedAt", { time: formatCairoDateTime(grant.grantedAt, locale) })}
        </Text>
      </div>
      <Badge size="sm" tone="info">
        {t("detail.grants.badge")}
      </Badge>
    </div>
  );
}

function GrantsListBody({
  isLoading,
  isError,
  grants,
  locale,
  onRetry,
}: {
  isLoading: boolean;
  isError: boolean;
  grants: TeacherGrant[];
  locale: "ar-EG" | "en-EG";
  onRetry: () => void;
}) {
  const { t } = useTranslation("teacherStudents");
  if (isLoading) return <Skeleton height="lg" />;
  if (isError) {
    return (
      <ErrorState
        description={t("detail.grants.errorBody")}
        onRetry={onRetry}
        retryLabel={t("common.retry")}
        title={t("detail.grants.errorTitle")}
      />
    );
  }
  if (grants.length === 0) {
    return (
      <EmptyState
        description={t("detail.grants.emptyBody")}
        icon="info"
        title={t("detail.grants.emptyTitle")}
      />
    );
  }
  return (
    <Stack spacing="sm">
      {grants.map((grant) => (
        <GrantRow grant={grant} key={grant.id} locale={locale} />
      ))}
    </Stack>
  );
}

/** Lists this teacher's free grants for one student and opens the grant dialog. */
export function TeacherGrantsCard({
  studentId,
  studentName,
}: {
  studentId: string;
  studentName: string;
}) {
  const { t, i18n } = useTranslation("teacherStudents");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const enabled = capabilities.teacherGrants;
  const [dialogOpen, setDialogOpen] = useState(false);

  const query = useQuery({
    queryKey: TEACHER_STUDENTS_QUERY_KEYS.grants(studentId),
    queryFn: ({ signal }) => listTeacherStudentGrants(studentId, signal),
    enabled,
  });

  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Heading level={2} size="md">
              {t("detail.grants.title")}
            </Heading>
            {enabled ? (
              <Button onClick={() => setDialogOpen(true)}>{t("detail.grants.grantAction")}</Button>
            ) : null}
          </div>
          {enabled ? (
            <GrantsListBody
              grants={query.data?.items ?? []}
              isError={query.isError}
              isLoading={query.isLoading}
              locale={locale}
              onRetry={() => void query.refetch()}
            />
          ) : (
            <Alert tone="info">{t("detail.grants.unavailable")}</Alert>
          )}
        </Stack>
      </CardBody>
      {enabled ? (
        <GrantAccessDialog
          onOpenChange={setDialogOpen}
          open={dialogOpen}
          studentId={studentId}
          studentName={studentName}
        />
      ) : null}
    </Card>
  );
}
