import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  DescriptionList,
  Dialog,
  RadioGroup,
  Stack,
  Text,
} from "@noldg/ui";
import type { AdminDeviceChangeRequest } from "@noldg/api/contracts/account";
import {
  approveAdminDeviceChangeRequest,
  rejectAdminDeviceChangeRequest,
} from "@noldg/api/endpoints/admin-students";
import { AppError } from "@noldg/api/errors";
import { formatCairoDateTime } from "../../../shared/time/time";

export interface DeviceRequestDetailDialogProps {
  request: AdminDeviceChangeRequest | null;
  onClose: () => void;
  onFeedback: (feedback: { tone: "success" | "warning" | "danger"; text: string }) => void;
}

function statusBadgeTone(status: AdminDeviceChangeRequest["status"]) {
  if (status === "approved") return "success" as const;
  if (status === "rejected") return "danger" as const;
  return "warning" as const;
}

function PendingDeviceSelector({
  request,
  locale,
  selectedId,
  onSelect,
}: {
  request: AdminDeviceChangeRequest;
  locale: string;
  selectedId: string;
  onSelect: (id: string) => void;
}) {
  const { t } = useTranslation("adminStudents");
  if (request.status !== "pending") return null;
  if (request.currentDevices.length === 0) {
    return <Alert tone="warning">{t("deviceRequests.noCurrentDevices")}</Alert>;
  }
  const options = request.currentDevices.map((device) => ({
    value: device.id,
    label: `${device.label} (${formatCairoDateTime(device.lastSeenAt, locale)})`,
  }));
  return (
    <RadioGroup
      id="replace-device-choice"
      label={t("deviceRequests.replaceDeviceLabel")}
      onValueChange={onSelect}
      options={options}
      value={selectedId}
    />
  );
}

function ReviewFooter({
  status,
  busy,
  canApprove,
  onApprove,
  onReject,
}: {
  status: AdminDeviceChangeRequest["status"];
  busy: boolean;
  canApprove: boolean;
  onApprove: () => void;
  onReject: () => void;
}) {
  const { t } = useTranslation("adminStudents");
  if (status !== "pending") return null;
  return (
    <>
      <Button disabled={busy} onClick={onReject} variant="danger">
        {t("deviceRequests.rejectAction")}
      </Button>
      <Button disabled={!canApprove || busy} onClick={onApprove} variant="primary">
        {t("deviceRequests.approveAction")}
      </Button>
    </>
  );
}

/** Modal reviewing one device-change request with device replacement selection and reject reason. */
export function DeviceRequestDetailDialog({
  request,
  onClose,
  onFeedback,
}: DeviceRequestDetailDialogProps) {
  const { t, i18n } = useTranslation("adminStudents");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const queryClient = useQueryClient();
  const [replaceDeviceId, setReplaceDeviceId] = useState("");
  const [confirmApproveOpen, setConfirmApproveOpen] = useState(false);
  const [confirmRejectOpen, setConfirmRejectOpen] = useState(false);

  const activeReplaceId = replaceDeviceId || request?.currentDevices[0]?.id || "";

  const handleActionError = (error: unknown) => {
    setConfirmApproveOpen(false);
    setConfirmRejectOpen(false);
    if (error instanceof AppError && error.code === "REQUEST_ALREADY_DECIDED") {
      onFeedback({ tone: "warning", text: t("deviceRequests.alreadyDecided") });
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["admin-device-requests"] });
      return;
    }
    onFeedback({ tone: "danger", text: t("deviceRequests.actionFailed") });
  };

  const approveMutation = useMutation({
    mutationFn: (payload: { id: string; deviceId: string }) =>
      approveAdminDeviceChangeRequest(payload.id, { replaceDeviceId: payload.deviceId }),
    onSuccess: () => {
      setConfirmApproveOpen(false);
      onFeedback({ tone: "success", text: t("deviceRequests.approvedSuccess") });
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["admin-device-requests"] });
    },
    onError: handleActionError,
  });

  const rejectMutation = useMutation({
    mutationFn: (payload: { id: string; reason: string }) =>
      rejectAdminDeviceChangeRequest(payload.id, { reason: payload.reason }),
    onSuccess: () => {
      setConfirmRejectOpen(false);
      onFeedback({ tone: "success", text: t("deviceRequests.rejectedSuccess") });
      onClose();
      void queryClient.invalidateQueries({ queryKey: ["admin-device-requests"] });
    },
    onError: handleActionError,
  });

  if (!request) return null;
  const busy = approveMutation.isPending || rejectMutation.isPending;

  return (
    <>
      <Dialog
        closeLabel={t("deviceRequests.close")}
        footer={
          <ReviewFooter
            busy={busy}
            canApprove={Boolean(activeReplaceId)}
            onApprove={() => setConfirmApproveOpen(true)}
            onReject={() => setConfirmRejectOpen(true)}
            status={request.status}
          />
        }
        onOpenChange={(open) => {
          if (!open) {
            setReplaceDeviceId("");
            onClose();
          }
        }}
        open
        title={t("deviceRequests.reviewAction")}
      >
        <Stack spacing="md">
          <div className="flex items-center justify-between gap-2">
            <Text className="font-semibold">{request.student.name}</Text>
            <Badge size="sm" tone={statusBadgeTone(request.status)}>
              {t(`deviceRequests.tabs.${request.status}`)}
            </Badge>
          </div>
          <DescriptionList
            columns={2}
            items={[
              { term: t("studentDetail.email"), description: request.student.email },
              { term: t("studentDetail.phone"), description: request.student.phone ?? "—" },
              { term: t("deviceRequests.reasonLabel"), description: request.reason },
              {
                term: t("deviceRequests.newDevice", { label: "" }).replace(/:\s*$/, ""),
                description: `${request.newDeviceLabel} — ${formatCairoDateTime(request.requestedAt, locale)}`,
              },
            ]}
          />
          {request.rejectionReason ? (
            <Alert tone="danger">
              {t("deviceRequests.rejectionReason", { reason: request.rejectionReason })}
            </Alert>
          ) : null}
          <PendingDeviceSelector
            locale={locale}
            onSelect={setReplaceDeviceId}
            request={request}
            selectedId={activeReplaceId}
          />
        </Stack>
      </Dialog>

      <ConfirmDialog
        cancelLabel={t("deviceRequests.cancel")}
        closeLabel={t("deviceRequests.close")}
        confirmLabel={t("deviceRequests.approveConfirmAction")}
        description={t("deviceRequests.approveConfirmBody")}
        onConfirm={() => {
          if (activeReplaceId)
            approveMutation.mutate({ id: request.id, deviceId: activeReplaceId });
        }}
        onOpenChange={setConfirmApproveOpen}
        open={confirmApproveOpen}
        title={t("deviceRequests.approveConfirmTitle")}
      />

      <ConfirmDialog
        cancelLabel={t("deviceRequests.cancel")}
        closeLabel={t("deviceRequests.close")}
        confirmLabel={t("deviceRequests.rejectConfirmAction")}
        description={t("deviceRequests.rejectConfirmBody")}
        onConfirm={(reason) => {
          if (reason) rejectMutation.mutate({ id: request.id, reason });
        }}
        onOpenChange={setConfirmRejectOpen}
        open={confirmRejectOpen}
        reason={{
          id: "reject-device-request-reason",
          label: t("deviceRequests.rejectReasonLabel"),
          hint: t("deviceRequests.rejectReasonHint"),
          minimumLength: 3,
        }}
        title={t("deviceRequests.rejectConfirmTitle")}
      />
    </>
  );
}
