import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Badge, DetailBlock, Dialog, ErrorState, Skeleton, Stack, Text } from "@noldg/ui";
import type { AuditLogDetail } from "@noldg/api/contracts/settings-audit";
import { getAuditLogDetail } from "@noldg/api/endpoints/settings-audit";
import { getFormattingLocale } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";
import {
  buildAuditChangeRows,
  formatAuditAction,
  formatAuditEntityType,
  type AuditChangeRow,
} from "../audit-labels";

function copyPlainText(text: string, onDone: () => void) {
  if (typeof navigator !== "undefined" && navigator.clipboard) {
    void navigator.clipboard.writeText(text).then(onDone, () => undefined);
  }
}

function AuditSummaryCard({
  detail,
  changes,
  locale,
}: {
  detail: AuditLogDetail;
  changes: readonly AuditChangeRow[];
  locale: string;
}) {
  const { t, i18n } = useTranslation("auditLog");
  const entityTypeLabel = formatAuditEntityType(i18n, detail.entityType);
  const targetDisplay = detail.entityLabel
    ? `${entityTypeLabel} — ${detail.entityLabel}`
    : `${entityTypeLabel} (${detail.entityId})`;

  return (
    <div className="rounded-md border border-border bg-surface-subtle p-4">
      <Stack spacing="sm">
        <Text className="font-semibold">{t("detail.summaryTitle")}</Text>
        <dl className="grid grid-cols-1 gap-2 text-sm sm:grid-cols-2">
          <div>
            <dt className="text-foreground-muted">{t("detail.actor")}</dt>
            <dd className="font-medium text-foreground">{detail.actor.name}</dd>
          </div>
          <div>
            <dt className="text-foreground-muted">{t("detail.action")}</dt>
            <dd className="mt-0.5">
              <Badge tone="info">{formatAuditAction(i18n, detail.action)}</Badge>
            </dd>
          </div>
          <div>
            <dt className="text-foreground-muted">{t("detail.target")}</dt>
            <dd className="font-medium text-foreground">{targetDisplay}</dd>
          </div>
          <div>
            <dt className="text-foreground-muted">{t("detail.date")}</dt>
            <dd className="font-latin font-medium text-foreground">
              {formatCairoDateTime(detail.createdAt, locale)}
            </dd>
          </div>
        </dl>

        {changes.length > 0 ? (
          <div className="mt-2 border-t border-border pt-3">
            <Text className="mb-2 text-sm font-semibold">{t("detail.changesTitle")}</Text>
            <ul className="space-y-1.5 text-sm">
              {changes.map((row) => (
                <li className="flex flex-wrap items-center gap-2" key={row.key}>
                  <span className="font-medium text-foreground-muted">{`${row.label}:`}</span>
                  {row.beforeText && row.afterText ? (
                    <>
                      <span className="rounded bg-surface px-1.5 py-0.5 text-foreground-muted line-through">
                        {row.beforeText}
                      </span>
                      <span aria-hidden="true">{t("detail.arrow")}</span>
                      <span className="rounded bg-surface px-1.5 py-0.5 font-semibold text-foreground">
                        {row.afterText}
                      </span>
                    </>
                  ) : (
                    <span className="rounded bg-surface px-1.5 py-0.5 font-semibold text-foreground">
                      {row.afterText ?? row.beforeText}
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
      </Stack>
    </div>
  );
}

/** Displays one audit entry's human-readable summary plus escaped before/after JSON snapshots. */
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

  const changes = query.data
    ? buildAuditChangeRows(i18n, query.data.details.before, query.data.details.after)
    : [];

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
          <AuditSummaryCard changes={changes} detail={query.data} locale={locale} />
          <Text className="text-xs font-medium" tone="muted">
            {t("detail.technicalJson")}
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
