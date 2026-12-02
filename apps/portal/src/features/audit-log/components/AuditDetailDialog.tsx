import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { DetailBlock, Dialog, ErrorState, Skeleton, Stack, Text } from "@noldg/ui";
import { getAuditLogDetail } from "@noldg/api/endpoints/settings-audit";
import { getFormattingLocale } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";
import { formatAuditAction, formatAuditEntityType } from "../audit-labels";

function copyPlainText(text: string, onDone: () => void) {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    void navigator.clipboard.writeText(text).then(onDone, () => undefined);
  }
}

/** Displays one audit entry's before/after snapshots as escaped monospace JSON (never HTML). */
export function AuditDetailDialog({
  auditId,
  onClose,
}: {
  auditId: string | null;
  onClose: () => void;
}) {
  const { t, i18n } = useTranslation("auditLog");
  const locale = getFormattingLocale(i18n.language);
  const [copiedSlot, setCopiedSlot] = useState<"before" | "after" | null>(null);

  const query = useQuery({
    queryKey: ["admin", "audit-detail", auditId],
    queryFn: ({ signal }) => getAuditLogDetail(auditId!, signal),
    enabled: Boolean(auditId),
  });

  return (
    <Dialog
      closeLabel={t("detail.close")}
      onOpenChange={(open) => {
        if (!open) {
          setCopiedSlot(null);
          onClose();
        }
      }}
      open={Boolean(auditId)}
      title={t("detail.title")}
    >
      {query.isLoading ? (
        <Stack spacing="md">
          <Text tone="muted">{t("detail.loading")}</Text>
          <Skeleton className="h-32 w-full" />
        </Stack>
      ) : query.isError ? (
        <ErrorState description={t("errorBody")} title={t("errorTitle")} />
      ) : query.data ? (
        <Stack spacing="md">
          <Text tone="muted">
            {`${query.data.actor.name} · ${formatAuditAction(i18n, query.data.action)} · ${formatAuditEntityType(i18n, query.data.entityType)} (${query.data.entityId}) · ${formatCairoDateTime(query.data.createdAt, locale)}`}
          </Text>
          <DetailBlock
            copied={copiedSlot === "before"}
            copiedLabel={t("detail.copied")}
            copyLabel={t("detail.copy")}
            emptyLabel={t("detail.emptyValue")}
            label={t("detail.before")}
            onCopy={(value) => copyPlainText(value, () => setCopiedSlot("before"))}
            value={query.data.details.before}
          />
          <DetailBlock
            copied={copiedSlot === "after"}
            copiedLabel={t("detail.copied")}
            copyLabel={t("detail.copy")}
            emptyLabel={t("detail.emptyValue")}
            label={t("detail.after")}
            onCopy={(value) => copyPlainText(value, () => setCopiedSlot("after"))}
            value={query.data.details.after}
          />
        </Stack>
      ) : null}
    </Dialog>
  );
}
