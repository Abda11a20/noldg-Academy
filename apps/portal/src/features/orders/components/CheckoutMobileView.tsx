import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  CopyButton,
  EditorialNote,
  EditorialRow,
  Heading,
  SectionHeader,
  StickyBottomBar,
  Text,
  TextField,
} from "@noldg/ui";
import type { ProductPricing } from "@noldg/api/contracts/catalog";
import { formatMoney } from "../../../shared/i18n/formatting";
import type { CheckoutMethod } from "./CheckoutPaymentDetails";
import { CheckoutRequestError } from "./CheckoutRequestError";

interface CheckoutMobileViewProps {
  productName: string;
  pricing: ProductPricing;
  paymentInstructions: string;
  supportNumber: string | null;
  method: CheckoutMethod;
  senderRef: string;
  senderRefTouched: boolean;
  isSenderValid: boolean;
  error: unknown;
  pending: boolean;
  copiedValue: string | null;
  onMethodChange: (value: CheckoutMethod) => void;
  onSenderChange: (value: string) => void;
  onSenderBlur: () => void;
  onCopy: (value: string) => void;
  onConfirm: () => void;
}

/** Single-screen mobile & APK editorial manual checkout matching `student_2.html` (`تأكيد الطلب`). */
export function CheckoutMobileView(props: CheckoutMobileViewProps) {
  const { t } = useTranslation("orders");
  const methods: ReadonlyArray<{ value: CheckoutMethod; label: string; desc: string }> = [
    { value: "instapay", label: t("methods.instapay"), desc: t("methodDescriptions.instapay") },
    { value: "wallet", label: t("methods.wallet"), desc: t("methodDescriptions.wallet") },
  ];

  const handleConfirm = () => {
    props.onSenderBlur();
    if (props.isSenderValid) props.onConfirm();
  };

  return (
    <div className="space-y-4 pb-24">
      <header className="space-y-1 pt-1">
        <Heading className="text-2xl leading-snug" level={1} size="lg">
          {props.productName}
        </Heading>
        <Text className="text-xs" size="sm" tone="muted">
          {t("counts", {
            remaining: props.pricing.remainingLessonCount,
            announced: props.pricing.announcedLessonCount,
          })}
        </Text>
      </header>

      <div className="flex items-baseline justify-between border-y border-border-strong py-3.5">
        <span className="text-sm text-foreground">{t("totalLabel")}</span>
        <span className="font-display text-3xl font-bold tabular-nums text-foreground">
          {formatMoney(props.pricing.currentPrice)}
        </span>
      </div>

      <section>
        <SectionHeader level={3} title={t("paymentMethod")} />
        {methods.map((item) => {
          const active = props.method === item.value;
          return (
            <EditorialRow
              key={item.value}
              onClick={() => props.onMethodChange(item.value)}
              subtitle={item.desc}
              title={item.label}
              trailing={
                active ? (
                  <Badge className="bg-primary text-primary-foreground" size="sm" tone="neutral">
                    {t("selectedTag")}
                  </Badge>
                ) : null
              }
            />
          );
        })}
      </section>

      {props.paymentInstructions ? (
        <div className="flex items-center justify-between gap-3 border-b border-border py-2.5">
          <Text className="min-w-0 flex-1 text-xs" size="sm" tone="muted">
            {props.paymentInstructions}
          </Text>
          <CopyButton
            copied={props.copiedValue === props.paymentInstructions}
            copiedLabel={t("copied")}
            label={t("copy")}
            onCopy={props.onCopy}
            value={props.paymentInstructions}
          />
        </div>
      ) : null}

      <TextField
        autoComplete="tel"
        hint={t("senderRefHint")}
        id="sender-ref"
        inputMode="tel"
        label={t("senderRef")}
        onBlur={props.onSenderBlur}
        onChange={(event) => props.onSenderChange(event.currentTarget.value)}
        required
        value={props.senderRef}
        {...(props.senderRefTouched && !props.isSenderValid
          ? { error: t("invalidSenderRef") }
          : {})}
      />

      <EditorialNote title={t("manualReviewTitle")}>
        <p>{t("manualReviewBody")}</p>
      </EditorialNote>

      <CheckoutRequestError error={props.error} />

      <StickyBottomBar>
        <Button
          disabled={props.pending}
          fullWidth
          loading={props.pending}
          onClick={handleConfirm}
          size="lg"
        >
          {props.pending ? t("pending") : t("confirm")}
        </Button>
      </StickyBottomBar>
    </div>
  );
}
