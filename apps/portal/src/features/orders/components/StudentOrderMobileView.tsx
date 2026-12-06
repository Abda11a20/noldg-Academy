import { useTranslation } from "react-i18next";
import { capabilities } from "@noldg/api/config/capabilities";
import {
  Badge,
  Button,
  EditorialRow,
  Heading,
  Icon,
  MetricStrip,
  SectionHeader,
  StickyBottomBar,
  Text,
} from "@noldg/ui";
import type { OrderSummary } from "@noldg/api/contracts/orders";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { formatCairoDateTime } from "../../../shared/time/time";
import { buildOrderWhatsappLink } from "../utils/order-whatsapp";
import { OrderTimeline } from "./OrderTimeline";

function statusTone(status: OrderSummary["status"]): "warning" | "primary" | "danger" | "neutral" {
  if (status === "awaiting_payment") return "warning";
  if (status === "completed") return "primary";
  if (status === "rejected") return "danger";
  return "neutral";
}

function formatShortDate(iso: string | undefined, language: string): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(language.startsWith("ar") ? "ar-EG" : "en-EG", {
    day: "numeric",
    month: "long",
    timeZone: "Africa/Cairo",
  }).format(date);
}

function MobileOrderStickyActions({
  whatsapp,
  canCancel,
  onRequestCancel,
}: {
  whatsapp: string | null;
  canCancel: boolean;
  onRequestCancel: () => void;
}) {
  const { t } = useTranslation("orders");
  if (!whatsapp && !canCancel) return null;
  return (
    <StickyBottomBar>
      <div className="flex flex-col gap-2">
        {whatsapp ? (
          <Button
            fullWidth
            onClick={() => window.open(whatsapp, "_blank", "noopener,noreferrer")}
            size="lg"
          >
            <Icon name="messageCircle" size="sm" />
            <span>{t("whatsapp")}</span>
          </Button>
        ) : null}
        {canCancel ? (
          <Button fullWidth onClick={onRequestCancel} size="md" variant="secondary">
            {t("cancel")}
          </Button>
        ) : null}
      </div>
    </StickyBottomBar>
  );
}

/** Mobile & APK Order Detail view matching `student_2.html` (`تفاصيل طلب`). */
export function StudentOrderMobileView({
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
  const canCancel = order.status === "awaiting_payment" && capabilities.orderCancellation;
  const methodLabel = order.paymentMethod ? t(`methods.${order.paymentMethod}`) : order.orderNumber;
  const dateIso = order.expiresAt ?? order.createdAt;
  const dateLabel = order.expiresAt ? t("paymentDeadlineLabel") : t("createdDateLabel");

  const steps = [
    { num: 1, title: t("orderSteps.transferTitle"), body: t("orderSteps.transferBody") },
    { num: 2, title: t("orderSteps.proofTitle"), body: t("orderSteps.proofBody") },
    { num: 3, title: t("orderSteps.waitTitle"), body: t("orderSteps.waitBody") },
  ];

  return (
    <div className="space-y-4 pb-32">
      <header className="space-y-1.5 pt-2">
        <div className="flex items-center gap-2.5">
          <Badge size="sm" tone={statusTone(order.status)}>
            {t(`status.${order.status}`)}
          </Badge>
          <span className="font-mono text-xs text-foreground-muted">{order.orderNumber}</span>
        </div>
        <Heading className="text-2xl leading-snug" level={1} size="lg">
          {order.product.name}
        </Heading>
      </header>

      <MetricStrip
        items={[
          {
            id: "amount",
            value: formatMoney(order.priceSnapshot.amount),
            label: methodLabel,
          },
          {
            id: "date",
            value: formatShortDate(dateIso, i18n.language),
            label: dateLabel,
          },
        ]}
      />

      {order.status === "awaiting_payment" ? (
        <section>
          <SectionHeader level={3} title={t("orderStepsTitle")} />
          {steps.map((step) => (
            <EditorialRow
              key={step.num}
              leading={
                <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border-strong font-display text-sm font-bold text-foreground">
                  {formatNumber(step.num)}
                </span>
              }
              subtitle={step.body}
              title={`${formatNumber(step.num)}. ${step.title}`}
            />
          ))}
        </section>
      ) : null}

      {order.status === "rejected" && order.rejectionReason ? (
        <Text size="sm" tone="danger">
          {t("rejectionReason", { reason: order.rejectionReason })}
        </Text>
      ) : null}

      {order.createdAt ? (
        <section>
          <SectionHeader level={3} title={t("timeline.label")} />
          <OrderTimeline order={order} />
          <Text className="mt-2 text-xs" size="sm" tone="muted">
            {formatCairoDateTime(order.createdAt, i18n.language)}
          </Text>
        </section>
      ) : null}

      <MobileOrderStickyActions
        canCancel={canCancel}
        onRequestCancel={onRequestCancel}
        whatsapp={whatsapp}
      />
    </div>
  );
}
