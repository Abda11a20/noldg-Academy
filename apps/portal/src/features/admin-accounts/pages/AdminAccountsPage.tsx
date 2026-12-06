import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Button,
  ConfirmDialog,
  Container,
  EditorialHighlight,
  EmptyState,
  ErrorState,
  Heading,
  Stack,
  Text,
  useToast,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import { listAdminAccounts, updateAdminAccountStatus } from "@noldg/api/endpoints/settings-audit";
import { AppError } from "@noldg/api/errors";
import { SuperAdminGuard } from "../../../shared/auth/SuperAdminGuard";
import { getFormattingLocale } from "../../../shared/i18n/formatting";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import {
  AdminAccountsTable,
  MobileAdminAccountsList,
  type AdminStatusTarget,
} from "../components/AdminAccountsViews";
import { CreateAdminDialog } from "../components/CreateAdminDialog";

const ADMINS_QUERY_KEY = ["admin", "accounts"] as const;

function AdminStatusConfirmDialog({
  target,
  onClose,
  onConfirm,
}: {
  target: AdminStatusTarget | null;
  onClose: () => void;
  onConfirm: (payload: AdminStatusTarget & { reason: string }) => void;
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

function AdminAccountsContent() {
  const { t, i18n } = useTranslation(["adminAccounts", "common", "errors"]);
  const isMobile = useLayoutMode() === "mobile";
  const { notify } = useToast();
  const queryClient = useQueryClient();
  const locale = getFormattingLocale(i18n.language);
  const [createOpen, setCreateOpen] = useState(false);
  const [statusTarget, setStatusTarget] = useState<AdminStatusTarget | null>(null);

  const query = useQuery({
    queryKey: ADMINS_QUERY_KEY,
    queryFn: ({ signal }) => listAdminAccounts(1, 50, signal),
    enabled: capabilities.adminAccounts,
  });

  const statusMutation = useMutation({
    mutationFn: ({ account, nextStatus, reason }: AdminStatusTarget & { reason: string }) =>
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
        <ErrorState description={t("errors:forbidden")} title={t("errors:forbidden")} />
      </Container>
    );
  }

  const rows = query.data ? query.data.items : [];

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <Stack spacing="sm">
            <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
              {isMobile ? (
                t("adminAccounts:title")
              ) : (
                <EditorialHighlight>{t("adminAccounts:title")}</EditorialHighlight>
              )}
            </Heading>
            <Text size="sm" tone="muted">
              {t("adminAccounts:subtitle")}
            </Text>
          </Stack>
          <Button
            onClick={() => setCreateOpen(true)}
            size={isMobile ? "sm" : "md"}
            variant="primary"
          >
            {t("adminAccounts:createButton")}
          </Button>
        </div>

        {isMobile ? (
          <MobileAdminAccountsList
            isError={query.isError}
            isLoading={query.isLoading}
            onRetry={() => void query.refetch()}
            onSelectStatus={setStatusTarget}
            rows={rows}
          />
        ) : (
          <AdminAccountsTable
            isError={query.isError}
            isLoading={query.isLoading}
            locale={locale}
            onRetry={() => void query.refetch()}
            onSelectStatus={setStatusTarget}
            rows={rows}
          />
        )}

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

/** Super-admin accounts management page: Desktop SurfacePanel table & Mobile (`superadmin_1.html`) list. */
export function AdminAccountsPage() {
  return (
    <SuperAdminGuard>
      <AdminAccountsContent />
    </SuperAdminGuard>
  );
}
