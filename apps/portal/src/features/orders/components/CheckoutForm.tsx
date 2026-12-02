import { Button, Text } from "@noldg/ui";
import type { ProductPricing } from "@noldg/api/contracts/catalog";
import { useTranslation } from "react-i18next";
import { formatMoney } from "../../../shared/i18n/formatting";
import {
  CheckoutPaymentDetails,
  type CheckoutMethod,
  type CheckoutPaymentDetailsProps,
} from "./CheckoutPaymentDetails";
import { CheckoutRequestError } from "./CheckoutRequestError";

interface CheckoutFormProps extends CheckoutPaymentDetailsProps {
  pricing: ProductPricing;
  productName: string;
  error: unknown;
  pending: boolean;
  onMethodChange: (value: CheckoutMethod) => void;
  onStepChange: (step: number) => void;
  onConfirm: () => void;
}

/** Renders the editorial review, payment, and confirmation form for checkout without boxed cards. */
export function CheckoutForm(props: CheckoutFormProps): React.ReactElement {
  const { t } = useTranslation("orders");
  return (
    <div className="space-y-6">
      <div className="space-y-2 border-y border-border-strong py-5">
        <p className="font-display text-2xl font-bold text-foreground">{props.productName}</p>
        <p className="font-display text-2xl font-bold text-foreground sm:text-3xl">
          {t("priceNow", { price: formatMoney(props.pricing.currentPrice) })}
        </p>
        <Text size="sm" tone="muted">
          {t("counts", {
            remaining: props.pricing.remainingLessonCount,
            announced: props.pricing.announcedLessonCount,
          })}
        </Text>
      </div>
      <CheckoutPaymentDetails
        copiedValue={props.copiedValue}
        isSenderValid={props.isSenderValid}
        method={props.method}
        onCopy={props.onCopy}
        onMethodChange={props.onMethodChange}
        onSenderBlur={props.onSenderBlur}
        onSenderChange={props.onSenderChange}
        paymentInstructions={props.paymentInstructions}
        senderRef={props.senderRef}
        senderRefTouched={props.senderRefTouched}
        step={props.step}
        supportNumber={props.supportNumber}
      />
      <CheckoutRequestError error={props.error} />
      <div className="flex flex-wrap gap-3 border-t border-border pt-5">
        {props.step > 1 ? (
          <Button onClick={() => props.onStepChange(props.step - 1)} size="lg" variant="secondary">
            {t("back")}
          </Button>
        ) : null}
        {props.step < 3 ? (
          <Button
            disabled={props.step === 2 && !props.isSenderValid}
            onClick={() => props.onStepChange(props.step + 1)}
            size="lg"
          >
            {t("continue")}
          </Button>
        ) : (
          <Button
            disabled={!props.isSenderValid || props.pending}
            loading={props.pending}
            onClick={props.onConfirm}
            size="lg"
          >
            {props.pending ? t("pending") : t("confirm")}
          </Button>
        )}
      </div>
    </div>
  );
}
