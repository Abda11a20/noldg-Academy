import { useTranslation } from "react-i18next";
import {
  Button,
  EditorialNote,
  EditorialRow,
  Icon,
  SectionHeader,
  StatusBadge,
  StickyBottomBar,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import type { OrderSummary } from "@noldg/api/contracts/orders";
import { formatMoney } from "../../../shared/i18n/formatting";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";

interface AdminOrderSnapshotProps {
  order: OrderSummary;
  whatsapp: string | null;
  onCopy: (value: string) => void;
  onApprove: () => void;
  onReject: () => void;
}

function OrderTransferRows({
  order,
  whatsapp,
  onCopy,
}: Pick<AdminOrderSnapshotProps, "order" | "whatsapp" | "onCopy">) {
  const { t, i18n } = useTranslation("orders");
  return (
    <div>
      {order.senderRef ? (
        <EditorialRow
          subtitle={order.senderRef}
          title={t("sender")}
          trailing={
            <Button onClick={() => onCopy(order.senderRef ?? "")} size="sm" variant="secondary">
              {t("copy")}
            </Button>
          }
        />
      ) : null}
      {whatsapp ? (
        <EditorialRow
          leading={<Icon color="primary" name="messageCircle" size="sm" />}
          onClick={() => window.open(whatsapp, "_blank", "noopener,noreferrer")}
          subtitle={order.student?.phone ?? ""}
          title={t("openWhatsapp")}
          trailing={<Icon color="muted" direction="auto" name="chevronEnd" size="sm" />}
        />
      ) : null}
      {order.expiresAt ? (
        <EditorialRow
          subtitle={formatCairoDateTime(order.expiresAt, i18n.language)}
          title={t("paymentDeadlineLabel")}
        />
      ) : null}
      {order.payment?.notes ? (
        <EditorialRow subtitle={order.payment.notes} title={t("paymentNotes")} />
      ) : null}
      {order.rejectionReason ? (
        <EditorialRow subtitle={order.rejectionReason} title={t("rejectReason")} />
      ) : null}
    </div>
  );
}

function OrderPriceGrid({ order, locale }: { order: OrderSummary; locale: string }) {
  const { t } = useTranslation("orders");
  return (
    <div className="grid grid-cols-1 gap-px border-y border-border-strong bg-border sm:grid-cols-2">
      <div className="bg-background px-4 py-4">
        <p className="font-display text-2xl font-bold tabular-nums text-foreground">
          {t("priceNow", { price: formatMoney(order.priceSnapshot.amount) })}
        </p>
        {order.paymentMethod ? (
          <Text className="mt-1" size="sm" tone="muted">
            {t(`methods.${order.paymentMethod}`)}
          </Text>
        ) : null}
      </div>
      <div className="bg-background px-4 py-4">
        {order.student?.phone ? (
          <p className="font-display text-xl font-bold tabular-nums text-foreground">
            {order.student.phone}
          </p>
        ) : null}
        <Text className="mt-1" size="sm" tone="muted">
          {formatCairoDateTime(order.createdAt, locale)}
        </Text>
      </div>
    </div>
  );
}

function MobileOrderSnapshot(
  props: AdminOrderSnapshotProps & {
    statusLabels: Readonly<Record<OrderSummary["status"], string>>;
    locale: string;
  },
) {
  const { t } = useTranslation("orders");
  const { order, statusLabels, locale } = props;
  const awaiting = order.status === "awaiting_payment";

  return (
    <div className={awaiting ? "space-y-5 pb-24" : "space-y-5 pb-6"}>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2">
          <StatusBadge labels={statusLabels} status={order.status} />
          <span className="font-mono text-xs text-foreground-muted">{order.orderNumber}</span>
        </div>
        <p className="font-display text-2xl font-bold text-foreground">
          {order.student?.name ?? t("student")}
        </p>
        <Text size="sm" tone="muted">
          {`${order.product.name} · ${order.teacher.name ?? t("notProvided")}`}
        </Text>
      </div>

      <OrderPriceGrid locale={locale} order={order} />

      <section>
        <SectionHeader level={3} title={t("detailsSectionTitle")} />
        <OrderTransferRows onCopy={props.onCopy} order={order} whatsapp={props.whatsapp} />
      </section>

      <EditorialNote title={t("priceFrozenTitle")}>{t("confirmApproveDescription")}</EditorialNote>

      {awaiting ? (
        <StickyBottomBar>
          <div className="flex items-center gap-2.5">
            <Button className="flex-1" onClick={props.onApprove} size="lg">
              {t("approve")}
            </Button>
            <Button onClick={props.onReject} size="lg" variant="danger">
              {t("reject")}
            </Button>
          </div>
        </StickyBottomBar>
      ) : null}
    </div>
  );
}

function DesktopOrderSnapshot(
  props: AdminOrderSnapshotProps & {
    statusLabels: Readonly<Record<OrderSummary["status"], string>>;
    locale: string;
  },
) {
  const { t } = useTranslation("orders");
  const { order, statusLabels, locale } = props;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.55fr_1fr]">
      <SurfacePanel className="space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="font-display text-2xl font-bold text-foreground">
              {order.student?.name ?? t("student")}
            </p>
            <Text size="sm" tone="muted">
              {`${order.product.name} · ${order.teacher.name ?? t("notProvided")}`}
            </Text>
          </div>
          <StatusBadge labels={statusLabels} status={order.status} />
        </div>

        <OrderPriceGrid locale={locale} order={order} />

        <section>
          <SectionHeader level={3} title={t("detailsSectionTitle")} />
          <OrderTransferRows onCopy={props.onCopy} order={order} whatsapp={props.whatsapp} />
        </section>
      </SurfacePanel>

      <SurfacePanel className="h-fit space-y-5">
        <h2 className="font-display text-lg font-bold text-foreground">{t("decisionCardTitle")}</h2>
        <EditorialNote title={t("priceFrozenTitle")}>
          {t("confirmApproveDescription")}
        </EditorialNote>
        {order.status === "awaiting_payment" ? (
          <div className="flex flex-col gap-2.5 pt-1">
            <Button fullWidth onClick={props.onApprove} size="lg">
              {t("approve")}
            </Button>
            <Button fullWidth onClick={props.onReject} size="lg" variant="danger">
              {t("reject")}
            </Button>
          </div>
        ) : null}
      </SurfacePanel>
    </div>
  );
}

/** Presents separated Mobile (`admin_1.html` with StickyBottomBar) and Desktop (2-col SurfacePanel) admin order review. */
export function AdminOrderSnapshot(props: AdminOrderSnapshotProps): React.ReactElement {
  const { t, i18n } = useTranslation("orders");
  const layoutMode = useLayoutMode();
  const statusLabels = {
    awaiting_payment: t("status.awaiting_payment"),
    completed: t("status.completed"),
    rejected: t("status.rejected"),
    expired: t("status.expired"),
    cancelled: t("status.cancelled"),
  } as const;

  if (layoutMode === "mobile") {
    return <MobileOrderSnapshot {...props} locale={i18n.language} statusLabels={statusLabels} />;
  }
  return <DesktopOrderSnapshot {...props} locale={i18n.language} statusLabels={statusLabels} />;
}
