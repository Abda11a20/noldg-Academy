import { Button, StatusBadge, Text } from "@noldg/ui";
import type { OrderSummary } from "@noldg/api/contracts/orders";
import { formatMoney } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";
import { useTranslation } from "react-i18next";

interface AdminOrderSnapshotProps {
  order: OrderSummary;
  whatsapp: string | null;
  onCopy: (value: string) => void;
  onApprove: () => void;
  onReject: () => void;
}

/** Presents editorial admin order review snapshot with hairline ledger and approve/reject actions. */
export function AdminOrderSnapshot(props: AdminOrderSnapshotProps): React.ReactElement {
  const { t, i18n } = useTranslation("orders");
  const order = props.order;
  return (
    <div className="max-w-2xl space-y-6">
      <div className="space-y-2">
        <StatusBadge
          labels={{
            awaiting_payment: t("status.awaiting_payment"),
            completed: t("status.completed"),
            rejected: t("status.rejected"),
            expired: t("status.expired"),
            cancelled: t("status.cancelled"),
          }}
          status={order.status}
        />
        <p className="font-display text-2xl font-bold text-foreground sm:text-3xl">
          {order.student?.name ?? t("student")}
        </p>
        <Text size="sm" tone="muted">
          {`${order.product.name} · ${order.teacher.name}`}
        </Text>
      </div>

      <div className="grid grid-cols-1 gap-px border-y border-border-strong bg-border sm:grid-cols-2">
        <div className="bg-background px-4 py-4">
          <p className="font-display text-2xl font-bold text-foreground">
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
            <p className="font-display text-xl font-bold text-foreground">{order.student.phone}</p>
          ) : null}
          {order.createdAt ? (
            <Text className="mt-1" size="sm" tone="muted">
              {formatCairoDateTime(order.createdAt, i18n.language)}
            </Text>
          ) : null}
        </div>
      </div>

      <div className="flex flex-wrap gap-3">
        {order.senderRef ? (
          <Button onClick={() => props.onCopy(order.senderRef ?? "")} variant="secondary">
            {t("copySenderWithValue", { value: order.senderRef })}
          </Button>
        ) : null}
        {props.whatsapp ? (
          <Button
            onClick={() => window.open(props.whatsapp ?? "", "_blank", "noopener,noreferrer")}
            variant="secondary"
          >
            {t("openWhatsapp")}
          </Button>
        ) : null}
      </div>

      <aside className="border-s-[3px] border-accent ps-4 py-1">
        <Text size="sm" tone="muted">
          {t("confirmApproveDescription")}
        </Text>
      </aside>

      {order.status === "awaiting_payment" ? (
        <div className="flex flex-wrap gap-3 border-t border-border-strong pt-5">
          <Button onClick={props.onApprove} size="lg">
            {t("approve")}
          </Button>
          <Button onClick={props.onReject} size="lg" variant="danger">
            {t("reject")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}
