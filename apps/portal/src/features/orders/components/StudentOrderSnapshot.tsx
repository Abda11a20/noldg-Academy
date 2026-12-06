import { useState } from "react";
import { capabilities } from "@noldg/api/config/capabilities";
import { Badge, Button, ConfirmDialog, SectionHeader, SurfacePanel, Text } from "@noldg/ui";
import type { OrderSummary } from "@noldg/api/contracts/orders";
import { useTranslation } from "react-i18next";
import { formatMoney } from "../../../shared/i18n/formatting";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";
import { buildOrderWhatsappLink } from "../utils/order-whatsapp";
import { OrderTimeline } from "./OrderTimeline";
import { StudentOrderMobileView } from "./StudentOrderMobileView";

interface StudentOrderSnapshotProps {
  order: OrderSummary;
  supportNumber: string | null;
  onCancel: () => Promise<void>;
}

function canCancelOrder(order: OrderSummary): boolean {
  return order.status === "awaiting_payment" && capabilities.orderCancellation;
}

function hasSnapshotCounts(order: OrderSummary): boolean {
  return (
    order.priceSnapshot.announcedCount !== undefined &&
    order.priceSnapshot.remainingCount !== undefined
  );
}

function statusTone(status: OrderSummary["status"]): "warning" | "primary" | "danger" | "neutral" {
  if (status === "awaiting_payment") return "warning";
  if (status === "completed") return "primary";
  if (status === "rejected") return "danger";
  return "neutral";
}

function DesktopOrderPanel({
  order,
  supportNumber,
  onRequestCancel,
}: {
  order: OrderSummary;
  supportNumber: string | null;
  onRequestCancel: () => void;
}) {
  const { t, i18n } = useTranslation("orders");
  const whatsapp = buildOrderWhatsappLink(supportNumber, order, t);

  return (
    <SurfacePanel className="max-w-3xl space-y-6">
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-3">
          <Badge tone={statusTone(order.status)}>{t(`status.${order.status}`)}</Badge>
          <span className="font-mono text-sm text-foreground-muted">{order.orderNumber}</span>
        </div>
        <p className="font-display text-2xl font-bold text-foreground sm:text-3xl">
          {order.product.name}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2">
        <div className="bg-background px-4 py-4">
          <p className="font-display text-2xl font-bold text-foreground">
            {t("priceNow", { price: formatMoney(order.priceSnapshot.amount) })}
          </p>
          <Text className="mt-1" size="sm" tone="muted">
            {t("fullPrice", { price: formatMoney(order.priceSnapshot.fullPrice) })}
          </Text>
        </div>
        <div className="bg-background px-4 py-4">
          {order.paymentMethod ? (
            <p className="font-display text-xl font-bold text-foreground">
              {t(`methods.${order.paymentMethod}`)}
            </p>
          ) : null}
          {order.createdAt ? (
            <Text className="mt-1" size="sm" tone="muted">
              {formatCairoDateTime(order.createdAt, i18n.language)}
            </Text>
          ) : null}
        </div>
      </div>

      <div className="divide-y divide-border">
        {hasSnapshotCounts(order) ? (
          <div className="py-3">
            <Text size="sm">
              {t("counts", {
                announced: order.priceSnapshot.announcedCount,
                remaining: order.priceSnapshot.remainingCount,
              })}
            </Text>
          </div>
        ) : null}
        {order.senderRef ? (
          <div className="py-3">
            <Text size="sm">{t("senderRefWithValue", { value: order.senderRef })}</Text>
          </div>
        ) : null}
        {order.status === "rejected" && order.rejectionReason ? (
          <div className="py-3">
            <Text size="sm" tone="danger">
              {t("rejectionReason", { reason: order.rejectionReason })}
            </Text>
          </div>
        ) : null}
      </div>

      <div className="space-y-2">
        <SectionHeader title={t("timeline.label")} />
        <OrderTimeline order={order} />
      </div>

      <div className="flex flex-wrap gap-3 border-t border-border pt-5">
        {whatsapp ? (
          <Button onClick={() => window.open(whatsapp, "_blank", "noopener,noreferrer")} size="lg">
            {t("whatsapp")}
          </Button>
        ) : null}
        {canCancelOrder(order) ? (
          <Button onClick={onRequestCancel} size="lg" variant="danger">
            {t("cancel")}
          </Button>
        ) : null}
      </div>
    </SurfacePanel>
  );
}

/** Presents separated Mobile & Desktop order detail snapshots with cancel confirmation. */
export function StudentOrderSnapshot(props: StudentOrderSnapshotProps): React.ReactElement {
  const { t } = useTranslation("orders");
  const layoutMode = useLayoutMode();
  const [confirmOpen, setConfirmOpen] = useState(false);

  return (
    <>
      {layoutMode === "mobile" ? (
        <StudentOrderMobileView
          onRequestCancel={() => setConfirmOpen(true)}
          order={props.order}
          supportNumber={props.supportNumber}
        />
      ) : (
        <DesktopOrderPanel
          onRequestCancel={() => setConfirmOpen(true)}
          order={props.order}
          supportNumber={props.supportNumber}
        />
      )}
      <ConfirmDialog
        cancelLabel={t("back")}
        closeLabel={t("back")}
        confirmLabel={t("confirmCancel")}
        description={t("cancelConfirmDescription")}
        onConfirm={() => {
          void props
            .onCancel()
            .then(() => setConfirmOpen(false))
            .catch(() => undefined);
        }}
        onOpenChange={setConfirmOpen}
        open={confirmOpen}
        title={t("cancelConfirmTitle")}
      />
    </>
  );
}
