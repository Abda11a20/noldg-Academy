import { Countdown, Link, StatusBadge, Text } from "@noldg/ui";
import type { OrderSummary } from "@noldg/api/contracts/orders";
import { formatMoney } from "../../../shared/i18n/formatting";
import { useServerCountdown } from "../../../shared/time/useServerCountdown";
import { OrderAdminMeta } from "./OrderAdminMeta";

interface OrderCardProps {
  order: OrderSummary;
  href: string;
  labels: Readonly<Record<OrderSummary["status"], string>>;
  remainingLabel: string;
  receivedAtMs: number;
  adminView?: boolean;
  adminLabels?: {
    student: (value: string) => string;
    teacher: (value: string) => string;
    sender: (value: string) => string;
    methods: Readonly<Record<"instapay" | "wallet" | "cash", string>>;
  };
}

/** Renders one editorial hairline order ledger row using the server-authoritative amount. */
export function OrderCard({
  order,
  href,
  labels,
  remainingLabel,
  receivedAtMs,
  adminView = false,
  adminLabels,
}: OrderCardProps) {
  const countdownValue = useServerCountdown(
    order.expiresAt ?? "",
    order.serverNow ?? "",
    receivedAtMs,
  );
  const remaining = order.expiresAt && order.serverNow ? countdownValue : null;
  return (
    <article className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4">
      <div className="min-w-0 flex-1 space-y-1">
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <Link
            className="font-display text-lg font-bold text-foreground no-underline hover:text-link"
            to={href}
          >
            {order.orderNumber}
          </Link>
          <span className="font-display text-base font-bold text-foreground">
            {formatMoney(order.priceSnapshot.amount)}
          </span>
        </div>
        <Text size="sm" tone="muted">
          {order.product.name}
        </Text>
        {adminView && adminLabels ? <OrderAdminMeta labels={adminLabels} order={order} /> : null}
        {remaining !== null && order.status === "awaiting_payment" ? (
          <Countdown label={remainingLabel} remainingSeconds={remaining} />
        ) : null}
      </div>
      <StatusBadge labels={labels} status={order.status} />
    </article>
  );
}
