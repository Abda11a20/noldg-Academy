import { Button, CopyButton, Heading, Link, Text } from "@noldg/ui";
import type { OrderSummary } from "@noldg/api/contracts/orders";
import { useTranslation } from "react-i18next";
import { formatCairoDateTime } from "../../../shared/time/time";
import { getStudentPurchasesPath } from "../../../shared/navigation/routes";
import { useCopyValue } from "../hooks/useCopyValue";
import { buildOrderWhatsappLink } from "../utils/order-whatsapp";

interface CheckoutReceiptProps {
  order: OrderSummary;
  fallbackSenderNumber: string;
  supportNumber: string | null;
}

/** Shows the created order receipt on editorial paper rules with copy and WhatsApp actions. */
export function CheckoutReceipt(props: CheckoutReceiptProps): React.ReactElement {
  const { t, i18n } = useTranslation("orders");
  const { copiedValue, copy } = useCopyValue();
  const order = props.order;
  const whatsapp = buildOrderWhatsappLink(
    props.supportNumber,
    order,
    t,
    props.fallbackSenderNumber,
  );
  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <Heading className="text-3xl sm:text-4xl" level={1} size="xl">
        {t("orderCreated")}
      </Heading>
      <div className="space-y-4 border-y border-border-strong py-6">
        <p className="font-display text-2xl font-bold text-foreground sm:text-3xl">
          {t("orderNumber", { number: order.orderNumber })}
        </p>
        {order.expiresAt ? (
          <Text tone="muted">
            {t("expiry", { date: formatCairoDateTime(order.expiresAt, i18n.language) })}
          </Text>
        ) : null}
        <CopyButton
          copied={copiedValue === order.orderNumber}
          copiedLabel={t("copied")}
          label={t("copy")}
          onCopy={(value) => void copy(value)}
          value={order.orderNumber}
        />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        {whatsapp ? (
          <Button onClick={() => window.open(whatsapp, "_blank", "noopener,noreferrer")} size="lg">
            {t("whatsapp")}
          </Button>
        ) : null}
        <Link
          className="border-b border-link pb-0.5 text-sm font-medium no-underline"
          to={getStudentPurchasesPath()}
        >
          {t("purchases")}
        </Link>
      </div>
    </section>
  );
}
