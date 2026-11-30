import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  ConfirmDialog,
  Container,
  DataTable,
  EmptyState,
  ErrorState,
  Heading,
  Skeleton,
  Stack,
  Text,
  useToast,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AdminAccount } from "@noldg/api/contracts/settings-audit";
import { listAdminAccounts, updateAdminAccountStatus } from "@noldg/api/endpoints/settings-audit";
import { AppError } from "@noldg/api/errors";
import { SuperAdminGuard } from "../../../shared/auth/SuperAdminGuard";
import { getFormattingLocale } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";
import { CreateAdminDialog } from "../components/CreateAdminDialog";

const ADMINS_QUERY_KEY = ["admin", "accounts"] as const;

interface StatusTarget {
  account: AdminAccount;
  nextStatus: "active" | "suspended";
}

function AdminStatusConfirmDialog({
  target,
  onClose,
  onConfirm,
}: {
  target: StatusTarget | null;
  onClose: () => void;
  onConfirm: (payload: StatusTarget & { reason: string }) => void;
}) {
  const { t } = useTranslation("adminAccounts");
  const isSuspending = target?.nextStatus === "suspended";
  return (
    <ConfirmDialog
      cancelLabel={t("statusDialog.cancel")}
      closeLabel={t("statusDialog.cancel")}
      confirmLabel={
        isSuspending ? t("statusDialog.confirmSuspend") : t("statusDialog.confirmReactivate")
      }
      description={
        target
          ? t(
              isSuspending
                ? "statusDialog.suspendDescription"
                : "statusDialog.reactivateDescription",
              { name: target.account.name },
            )
          : ""
      }
      onConfirm={(reason) => {
        if (target && reason) onConfirm({ ...target, reason });
      }}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      open={Boolean(target)}
      reason={{
        id: "admin-status-reason",
        label: t("statusDialog.reasonLabel"),
        hint: t("statusDialog.reasonHint"),
        minimumLength: 3,
      }}
      title={isSuspending ? t("statusDialog.suspendTitle") : t("statusDialog.reactivateTitle")}
    />
  );
}

function AdminAccountsTable({
  rows,
  isLoading,
  isError,
  locale,
  onRetry,
  onSelectStatus,
}: {
  rows: readonly AdminAccount[];
  isLoading: boolean;
  isError: boolean;
  locale: string;
  onRetry: () => void;
  onSelectStatus: (target: StatusTarget) => void;
}) {
  const { t } = useTranslation(["adminAccounts", "common"]);
  return (
    <DataTable
      actionColumnLabel={t("adminAccounts:table.actions")}
      columns={[
        { id: "name", header: t("adminAccounts:table.name"), render: (row) => row.name },
        {
          id: "email",
          header: t("adminAccounts:table.email"),
          render: (row) => <span className="font-latin">{row.email}</span>,
        },
        {
          id: "phone",
          header: t("adminAccounts:table.phone"),
          render: (row) => <span className="font-latin">{row.phone}</span>,
        },
        {
          id: "role",
          header: t("adminAccounts:table.role"),
          render: (row) => t(`adminAccounts:roles.${row.role}`),
        },
        {
          id: "status",
          header: t("adminAccounts:table.status"),
          render: (row) => (
            <Badge tone={row.status === "active" ? "success" : "danger"}>
              {t(`adminAccounts:status.${row.status}`)}
            </Badge>
          ),
        },
        {
          id: "created",
          header: t("adminAccounts:table.createdAt"),
          render: (row) => (
            <span className="font-latin">{formatCairoDateTime(row.createdAt, locale)}</span>
          ),
        },
      ]}
      emptyContent={
        <EmptyState
          description={t("adminAccounts:empty")}
          icon="users"
          title={t("adminAccounts:empty")}
        />
      }
      errorContent={
        isError ? (
          <ErrorState
            action={
              <Button onClick={onRetry} variant="secondary">
                {t("common:retry")}
              </Button>
            }
            description={t("adminAccounts:errorBody")}
            title={t("adminAccounts:errorTitle")}
          />
        ) : undefined
      }
      getRowKey={(row) => row.id}
      label={t("adminAccounts:table.label")}
      loading={isLoading}
      loadingContent={<Skeleton className="h-48 w-full" />}
      rowActions={(row) =>
        row.role === "super_admin" ? null : row.status === "active" ? (
          <Button
            onClick={() => onSelectStatus({ account: row, nextStatus: "suspended" })}
            size="sm"
            variant="secondary"
          >
            {t("adminAccounts:table.suspend")}
          </Button>
        ) : (
          <Button
            onClick={() => onSelectStatus({ account: row, nextStatus: "active" })}
            size="sm"
            variant="secondary"
          >
            {t("adminAccounts:table.reactivate")}
          </Button>
        )
      }
      rows={rows}
    />
  );
}

function AdminAccountsContent() {
  const { t, i18n } = useTranslation(["adminAccounts", "common"]);
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const locale = getFormattingLocale(i18n.language);
  const [createOpen, setCreateOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<StatusTarget | null>(null);

  const query = useQuery({
    queryKey: ADMINS_QUERY_KEY,
    queryFn: ({ signal }) => listAdminAccounts(1, 50, signal),
    enabled: capabilities.adminAccounts,
  });

  const statusMutation = useMutation({
    mutationFn: ({ account, nextStatus, reason }: StatusTarget & { reason: string }) =>
      updateAdminAccountStatus(account.id, { status: nextStatus, reason }),
    onSuccess: () => {
      setStatusTarget(null);
      void queryClient.invalidateQueries({ queryKey: ADMINS_QUERY_KEY });
      notify({ tone: "success", title: t("adminAccounts:statusDialog.updatedToast") });
    },
    onError: () => {
      notify({ tone: "danger", title: t("adminAccounts:statusDialog.updateError") });
    },
  });

  if (!capabilities.adminAccounts) {
    return (
      <Container size="lg">
        <Stack spacing="lg">
          <Heading level={1} size="lg">
            {t("adminAccounts:title")}
          </Heading>
          <EmptyState
            description={t("adminAccounts:unavailable")}
            icon="users"
            title={t("adminAccounts:unavailable")}
          />
        </Stack>
      </Container>
    );
  }

  if (query.error instanceof AppError && query.error.status === 403) {
    return (
      <Container size="md">
        <ErrorState
          description={t("common:superAdminOnlyBody")}
          title={t("common:superAdminOnlyTitle")}
        />
      </Container>
    );
  }

  const rows = query.data ? query.data.items : [];

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Stack spacing="sm">
            <Heading level={1} size="lg">
              {t("adminAccounts:title")}
            </Heading>
            <Text tone="muted">{t("adminAccounts:subtitle")}</Text>
          </Stack>
          <Button onClick={() => setCreateOpen(true)} variant="primary">
            {t("adminAccounts:createButton")}
          </Button>
        </div>

        <AdminAccountsTable
          isError={query.isError}
          isLoading={query.isLoading}
          locale={locale}
          onRetry={() => void query.refetch()}
          onSelectStatus={setStatusTarget}
          rows={rows}
        />

        <CreateAdminDialog
          onCreated={() => void queryClient.invalidateQueries({ queryKey: ADMINS_QUERY_KEY })}
          onOpenChange={setCreateOpen}
          open={createOpen}
        />

        <AdminStatusConfirmDialog
          onClose={() => setStatusTarget(null)}
          onConfirm={(payload) => statusMutation.mutate(payload)}
          target={statusTarget}
        />
      </Stack>
    </Container>
  );
}

/** Super-admin accounts management page: list, create with one-time password, and suspend/reactivate (no delete). */
export function AdminAccountsPage() {
  return (
    <SuperAdminGuard>
      <AdminAccountsContent />
    </SuperAdminGuard>
  );
}
