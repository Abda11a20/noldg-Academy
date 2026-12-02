import type { OrderSummary } from "@noldg/api/contracts/orders";
import { Text } from "@noldg/ui";
import { useTranslation } from "react-i18next";
import { formatCairoDateTime } from "../../../shared/time/time";

interface OrderTimelineProps {
  order: OrderSummary;
}

/** Shows the known order and payment timestamps without inventing missing history.
 * @param props Order snapshot returned by the server.
 */
export function OrderTimeline({ order }: OrderTimelineProps): React.ReactElement {
  const { t, i18n } = useTranslation("orders");
  return (
    <ol aria-label={t("timeline.label")} className="divide-y divide-border">
      <li className="py-3">
        <Text size="sm">
          {t("timeline.created", { date: formatCairoDateTime(order.createdAt, i18n.language) })}
        </Text>
      </li>
      {order.payment?.createdAt ? (
        <li className="py-3">
          <Text size="sm">
            {t("timeline.paymentSubmitted", {
              date: formatCairoDateTime(order.payment.createdAt, i18n.language),
            })}
          </Text>
        </li>
      ) : null}
      <li className="py-3">
        <Text size="sm">
          {t("timeline.currentStatus", { status: t(`status.${order.status}`) })}
        </Text>
      </li>
    </ol>
  );
}
