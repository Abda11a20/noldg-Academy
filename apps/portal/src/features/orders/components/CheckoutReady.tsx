import { useTranslation } from "react-i18next";
import { Button, EditorialHighlight, Heading, Stepper, SurfacePanel } from "@noldg/ui";
import type { OrderSettings } from "@noldg/api/contracts/orders";
import type { ProductPricing } from "@noldg/api/contracts/catalog";
import { useNavigate } from "react-router";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { CheckoutForm } from "./CheckoutForm";
import { CheckoutMobileView } from "./CheckoutMobileView";
import { CheckoutReceipt } from "./CheckoutReceipt";
import { useCheckoutFlow } from "../hooks/useCheckoutFlow";
import { useCopyValue } from "../hooks/useCopyValue";

interface CheckoutReadyProps {
  productId: string;
  productName: string;
  pricing: ProductPricing;
  settings: OrderSettings;
}

/** Renders separated Mobile (single-screen editorial) and Desktop (stepper card) checkout flows. */
export function CheckoutReady(props: CheckoutReadyProps): React.ReactElement {
  const { t, i18n } = useTranslation("orders");
  const navigate = useNavigate();
  const layoutMode = useLayoutMode();
  const flow = useCheckoutFlow(props.productId);
  const { copiedValue, copy } = useCopyValue();

  if (flow.createdOrder)
    return (
      <CheckoutReceipt
        order={flow.createdOrder}
        fallbackSenderNumber={flow.senderRef}
        supportNumber={props.settings.supportWhatsappNumber}
      />
    );

  const paymentInstructions =
    typeof props.settings.paymentInstructions === "string"
      ? props.settings.paymentInstructions
      : (props.settings.paymentInstructions[i18n.language === "ar" ? "ar" : "en"] ?? "");

  if (layoutMode === "mobile") {
    return (
      <CheckoutMobileView
        copiedValue={copiedValue}
        error={flow.create.error}
        isSenderValid={flow.isSenderValid}
        method={flow.method}
        onConfirm={() => void flow.submit()}
        onCopy={(value) => void copy(value)}
        onMethodChange={flow.setMethod}
        onSenderBlur={() => flow.setSenderRefTouched(true)}
        onSenderChange={flow.setSenderRef}
        paymentInstructions={paymentInstructions}
        pending={flow.create.isPending}
        pricing={props.pricing}
        productName={props.productName}
        senderRef={flow.senderRef}
        senderRefTouched={flow.senderRefTouched}
        supportNumber={props.settings.supportWhatsappNumber}
      />
    );
  }

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Heading className="text-3xl" level={1} size="xl">
          <EditorialHighlight>{t("checkoutTitle")}</EditorialHighlight>
        </Heading>
        <Button onClick={() => navigate(-1)} size="sm" variant="ghost">
          {t("back")}
        </Button>
      </div>
      <SurfacePanel className="space-y-6">
        <Stepper
          steps={t("steps", { returnObjects: true }) as string[]}
          currentStep={flow.step}
          label={t("stepsLabel")}
        />
        <CheckoutForm
          pricing={props.pricing}
          productName={props.productName}
          paymentInstructions={paymentInstructions}
          supportNumber={props.settings.supportWhatsappNumber}
          step={flow.step}
          method={flow.method}
          senderRef={flow.senderRef}
          senderRefTouched={flow.senderRefTouched}
          isSenderValid={flow.isSenderValid}
          error={flow.create.error}
          pending={flow.create.isPending}
          copiedValue={copiedValue}
          onMethodChange={flow.setMethod}
          onSenderChange={flow.setSenderRef}
          onSenderBlur={() => flow.setSenderRefTouched(true)}
          onCopy={(value) => void copy(value)}
          onStepChange={flow.changeStep}
          onConfirm={() => void flow.submit()}
        />
      </SurfacePanel>
    </section>
  );
}
