import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardBody,
  ConfirmDialog,
  Heading,
  Stack,
  Text,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { RegisteredDevice } from "@noldg/api/contracts/account";
import { revokeAdminStudentDevice } from "@noldg/api/endpoints/admin-students";
import { formatCairoDateTime } from "../../../shared/time/time";

export interface StudentDevicesCardProps {
  studentId: string;
  devices: readonly RegisteredDevice[];
}

/** Lists a student's registered devices for admins with a confirmed revoke action. */
export function StudentDevicesCard({ studentId, devices }: StudentDevicesCardProps) {
  const { t, i18n } = useTranslation("adminStudents");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  const queryClient = useQueryClient();
  const [selectedDevice, setSelectedDevice] = useState<RegisteredDevice | null>(null);
  const [revokedNotice, setRevokedNotice] = useState(false);

  const revokeMutation = useMutation({
    mutationFn: (deviceId: string) => revokeAdminStudentDevice(studentId, deviceId),
    onSuccess: () => {
      setSelectedDevice(null);
      setRevokedNotice(true);
      void queryClient.invalidateQueries({ queryKey: ["admin-students", "detail", studentId] });
      void queryClient.invalidateQueries({ queryKey: ["admin-students", "list"] });
    },
  });

  const canRevoke = capabilities.deviceRevoke;

  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("studentDetail.devicesTitle")}
          </Heading>
          {!canRevoke ? <Alert tone="info">{t("studentDetail.revokeUnavailable")}</Alert> : null}
          {revokedNotice ? <Alert tone="success">{t("studentDetail.revokeSuccess")}</Alert> : null}
          {revokeMutation.isError ? (
            <Alert tone="danger">{t("studentDetail.revokeFailed")}</Alert>
          ) : null}

          {devices.length === 0 ? (
            <Text size="sm" tone="muted">
              {t("studentDetail.noDevices")}
            </Text>
          ) : (
            <Stack spacing="sm">
              {devices.map((device) => (
                <div
                  className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-border p-3"
                  key={device.id}
                >
                  <Stack spacing="sm">
                    <div className="flex items-center gap-2">
                      <Text className="font-semibold">{device.label}</Text>
                      {device.current ? (
                        <Badge size="sm" tone="primary">
                          {t("studentDetail.currentDevice")}
                        </Badge>
                      ) : null}
                    </div>
                    <Text size="sm" tone="muted">
                      {t("studentDetail.firstSeen", {
                        date: formatCairoDateTime(device.firstSeenAt, locale),
                      })}
                    </Text>
                    <Text size="sm" tone="muted">
                      {t("studentDetail.lastSeen", {
                        date: formatCairoDateTime(device.lastSeenAt, locale),
                      })}
                    </Text>
                  </Stack>
                  {canRevoke ? (
                    <Button
                      disabled={revokeMutation.isPending}
                      onClick={() => {
                        setRevokedNotice(false);
                        setSelectedDevice(device);
                      }}
                      size="sm"
                      variant="danger"
                    >
                      {t("studentDetail.revokeAction")}
                    </Button>
                  ) : null}
                </div>
              ))}
            </Stack>
          )}

          <ConfirmDialog
            cancelLabel={t("studentDetail.cancel")}
            closeLabel={t("studentDetail.close")}
            confirmLabel={t("studentDetail.revokeConfirm")}
            description={t("studentDetail.revokeDescription", {
              label: selectedDevice?.label ?? "",
            })}
            onConfirm={() => {
              if (selectedDevice) revokeMutation.mutate(selectedDevice.id);
            }}
            onOpenChange={(open) => {
              if (!open) setSelectedDevice(null);
            }}
            open={Boolean(selectedDevice)}
            title={t("studentDetail.revokeTitle")}
          />
        </Stack>
      </CardBody>
    </Card>
  );
}
