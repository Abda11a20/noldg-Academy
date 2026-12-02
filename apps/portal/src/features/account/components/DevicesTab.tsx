import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Button,
  EmptyState,
  ErrorState,
  SectionHeader,
  Skeleton,
  Stack,
  Text,
  Textarea,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { MyDeviceChangeRequest } from "@noldg/api/contracts/account";
import {
  getMyDeviceChangeStatus,
  getMyDevices,
  submitDeviceChangeRequest,
} from "@noldg/api/endpoints/account";
import { formatCairoDateTime } from "../../../shared/time/time";

function statusTone(status: MyDeviceChangeRequest["status"]): "warning" | "success" | "danger" {
  if (status === "approved") return "success";
  if (status === "rejected") return "danger";
  return "warning";
}

function DeviceChangeRequestSection() {
  const { t } = useTranslation("account");
  const queryClient = useQueryClient();
  const [reason, setReason] = useState("");
  const [submittedNotice, setSubmittedNotice] = useState(false);

  const statusQuery = useQuery({
    queryKey: ["account", "device-change-request"],
    queryFn: () => getMyDeviceChangeStatus(),
    enabled: capabilities.deviceChangeRequest,
  });

  const submitMutation = useMutation({
    mutationFn: (text: string) => submitDeviceChangeRequest(text.trim() || undefined),
    onSuccess: (created) => {
      setReason("");
      setSubmittedNotice(true);
      queryClient.setQueryData(["account", "device-change-request"], created);
    },
  });

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitMutation.isPending) return;
    setSubmittedNotice(false);
    submitMutation.mutate(reason);
  };

  const latest = statusQuery.data;

  return (
    <Stack spacing="md">
      <SectionHeader
        subtitle={t("devices.changeSectionBody")}
        title={t("devices.changeSectionTitle")}
      />

      {!capabilities.deviceChangeRequest ? (
        <Alert tone="info">{t("devices.changeUnavailable")}</Alert>
      ) : (
        <Stack spacing="md">
          {submittedNotice ? <Alert tone="success">{t("devices.requestSubmitted")}</Alert> : null}
          {submitMutation.isError ? (
            <Alert tone="danger">{t("devices.requestFailed")}</Alert>
          ) : null}

          {latest ? (
            <div className="border-y border-border py-3.5">
              <Stack spacing="sm">
                <div className="flex items-center justify-between gap-2">
                  <Text className="font-medium" size="sm">
                    {t("devices.statusLabel")}
                  </Text>
                  <Badge size="sm" tone={statusTone(latest.status)}>
                    {t(`devices.statuses.${latest.status}`)}
                  </Badge>
                </div>
                {latest.rejectionReason ? (
                  <Text size="sm" tone="danger">
                    {t("devices.rejectionReason", { reason: latest.rejectionReason })}
                  </Text>
                ) : null}
              </Stack>
            </div>
          ) : null}

          {latest?.status !== "pending" ? (
            <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
              <Textarea
                disabled={submitMutation.isPending}
                id="account-device-change-reason"
                label={t("devices.reasonLabel")}
                onChange={(event) => setReason(event.target.value)}
                placeholder={t("devices.reasonPlaceholder")}
                value={reason}
              />
              <div className="flex justify-end">
                <Button loading={submitMutation.isPending} type="submit" variant="secondary">
                  {t("devices.submitRequest")}
                </Button>
              </div>
            </form>
          ) : null}
        </Stack>
      )}
    </Stack>
  );
}

/** Renders the student's registered devices and the F2 device-change request workflow. */
export function DevicesTab() {
  const { t, i18n } = useTranslation(["account", "common"]);
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const devicesQuery = useQuery({
    queryKey: ["account", "devices"],
    queryFn: () => getMyDevices(),
    enabled: capabilities.devicesMe,
  });

  const items = devicesQuery.data?.items ?? [];

  return (
    <Stack className="pt-2" spacing="lg">
      <Stack spacing="md">
        <SectionHeader
          subtitle={t("account:devices.subtitle")}
          title={t("account:devices.title")}
        />

        {!capabilities.devicesMe ? (
          <Alert tone="info">{t("account:devices.unavailable")}</Alert>
        ) : devicesQuery.isLoading ? (
          <Stack spacing="sm">
            <Skeleton height="lg" />
            <Skeleton height="lg" />
          </Stack>
        ) : devicesQuery.isError ? (
          <ErrorState
            description={t("account:devices.errorBody")}
            onRetry={() => void devicesQuery.refetch()}
            retryLabel={t("common:retry")}
            title={t("account:devices.errorTitle")}
          />
        ) : items.length === 0 ? (
          <EmptyState
            description={t("account:devices.emptyBody")}
            icon="settings"
            title={t("account:devices.emptyTitle")}
          />
        ) : (
          <div className="divide-y divide-border">
            {items.map((device) => (
              <div className="space-y-1 py-4" key={device.id}>
                <div className="flex items-center justify-between gap-2">
                  <Text className="font-display font-bold">{device.label}</Text>
                  {device.current ? (
                    <Badge size="sm" tone="primary">
                      {t("account:devices.currentBadge")}
                    </Badge>
                  ) : null}
                </div>
                <Text size="sm" tone="muted">
                  {t("account:devices.firstSeen", {
                    date: formatCairoDateTime(device.firstSeenAt, locale),
                  })}
                </Text>
                <Text size="sm" tone="muted">
                  {t("account:devices.lastSeen", {
                    date: formatCairoDateTime(device.lastSeenAt, locale),
                  })}
                </Text>
              </div>
            ))}
          </div>
        )}
      </Stack>
      <DeviceChangeRequestSection />
    </Stack>
  );
}
