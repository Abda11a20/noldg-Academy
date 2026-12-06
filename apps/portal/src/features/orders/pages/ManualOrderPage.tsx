import { useRef, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { capabilities } from "@noldg/api/config/capabilities";
import {
  Button,
  ConfirmDialog,
  Container,
  EditorialHighlight,
  EditorialNote,
  ErrorState,
  Heading,
  StickyBottomBar,
  SurfacePanel,
  Text,
  TextField,
} from "@noldg/ui";
import { AppError } from "@noldg/api/errors";
import { formatMoney } from "../../../shared/i18n/formatting";
import { getAdminOrderPath } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { createConfirmationKey, useCreateManualOrder, usePricingPreview } from "../hooks/useOrders";

function ManualOrderFields({
  studentId,
  productId,
  senderRef,
  canSubmit,
  isPending,
  isMobile,
  pricingName,
  pricingAmount,
  pricingError,
  onStudentChange,
  onProductChange,
  onSenderChange,
  onSubmitClick,
}: {
  studentId: string;
  productId: string;
  senderRef: string;
  canSubmit: boolean;
  isPending: boolean;
  isMobile: boolean;
  pricingName: string | undefined;
  pricingAmount: number | undefined;
  pricingError: boolean;
  onStudentChange: (value: string) => void;
  onProductChange: (value: string) => void;
  onSenderChange: (value: string) => void;
  onSubmitClick: () => void;
}) {
  const { t } = useTranslation("orders");
  return (
    <div className="space-y-4">
      <TextField
        id="manual-student-id"
        label={t("studentId")}
        onChange={(event) => onStudentChange(event.currentTarget.value)}
        required
        value={studentId}
      />
      <TextField
        id="manual-product-id"
        label={t("productId")}
        onChange={(event) => onProductChange(event.currentTarget.value)}
        required
        value={productId}
      />
      {pricingName && pricingAmount !== undefined ? (
        <EditorialNote title={pricingName}>
          {t("priceNow", { price: formatMoney(pricingAmount) })}
        </EditorialNote>
      ) : null}
      {pricingError ? <Text tone="danger">{t("loadError")}</Text> : null}
      <TextField
        id="manual-sender-ref"
        label={t("manualNote")}
        onChange={(event) => onSenderChange(event.currentTarget.value)}
        value={senderRef}
      />
      {!isMobile ? (
        <div className="pt-2">
          <Button disabled={!canSubmit} loading={isPending} onClick={onSubmitClick}>
            {t("createManual")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

function ManualOrderError({ error }: { error: unknown }) {
  const { t } = useTranslation("orders");
  const description =
    error instanceof AppError
      ? t(`errors.${error.code}`, { defaultValue: t("errors.REQUEST_FAILED") })
      : t("errors.REQUEST_FAILED");
  return <ErrorState description={description} title={t("loadError")} />;
}

function ManualOrderHeader({ isMobile, onBack }: { isMobile: boolean; onBack: () => void }) {
  const { t } = useTranslation("orders");
  return (
    <header className="flex flex-wrap items-center justify-between gap-3">
      <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
        {isMobile ? t("manualTitle") : <EditorialHighlight>{t("manualTitle")}</EditorialHighlight>}
      </Heading>
      {!isMobile ? (
        <Button onClick={onBack} size="sm" variant="secondary">
          {t("back")}
        </Button>
      ) : null}
    </header>
  );
}

function buildManualOrderInput(studentId: string, productId: string, senderRef: string) {
  return {
    studentId,
    productId,
    paymentMethod: "cash" as const,
    ...(senderRef ? { senderRef } : {}),
  };
}

function canSubmitManualOrder(
  studentId: string,
  productId: string,
  isPending: boolean,
  isPurchasable: boolean | undefined,
): boolean {
  return Boolean(studentId && productId && !isPending && isPurchasable);
}

function ManualOrderMobileBar({
  visible,
  disabled,
  loading,
  onClick,
}: {
  visible: boolean;
  disabled: boolean;
  loading: boolean;
  onClick: () => void;
}) {
  const { t } = useTranslation("orders");
  if (!visible) return null;
  return (
    <StickyBottomBar>
      <Button disabled={disabled} fullWidth loading={loading} onClick={onClick} size="lg">
        {t("createManual")}
      </Button>
    </StickyBottomBar>
  );
}

/** Provides the separated Desktop and Mobile manual cash order form; degrades cleanly when unavailable. */
export function ManualOrderPage() {
  const { t } = useTranslation("orders");
  const navigate = useNavigate();
  const isMobile = useLayoutMode() === "mobile";
  const [studentId, setStudentId] = useState("");
  const [productId, setProductId] = useState("");
  const [senderRef, setSenderRef] = useState("");
  const [confirmOpen, setConfirmOpen] = useState(false);
  const idempotencyKey = useRef("");
  const create = useCreateManualOrder();
  const pricing = usePricingPreview(productId);

  if (!capabilities.manualOrder) {
    return (
      <Container size="md">
        <ErrorState description={t("checkoutUnavailable")} title={t("manualTitle")} />
      </Container>
    );
  }

  const submit = async () => {
    const result = await create.mutateAsync({
      input: buildManualOrderInput(studentId, productId, senderRef),
      key: idempotencyKey.current,
    });
    await navigate(getAdminOrderPath(result.id));
  };

  const openConfirmation = (): void => {
    idempotencyKey.current = createConfirmationKey();
    setConfirmOpen(true);
  };

  const confirmOrder = (): void => {
    setConfirmOpen(false);
    void submit().catch(() => undefined);
  };

  const handleDialogChange = (open: boolean) => {
    setConfirmOpen(open);
    if (!open) idempotencyKey.current = "";
  };

  const canSubmit = canSubmitManualOrder(
    studentId,
    productId,
    create.isPending,
    pricing.data?.pricing.isPurchasable,
  );

  const fields = (
    <ManualOrderFields
      canSubmit={canSubmit}
      isMobile={isMobile}
      isPending={create.isPending}
      onProductChange={setProductId}
      onSenderChange={setSenderRef}
      onStudentChange={setStudentId}
      onSubmitClick={openConfirmation}
      pricingAmount={pricing.data?.pricing.currentPrice}
      pricingError={pricing.isError}
      pricingName={pricing.data?.product.name}
      productId={productId}
      senderRef={senderRef}
      studentId={studentId}
    />
  );

  return (
    <Container size="md">
      <section className={isMobile ? "space-y-5 pb-24" : "space-y-6"}>
        <ManualOrderHeader isMobile={isMobile} onBack={() => navigate(-1)} />
        {create.isError ? <ManualOrderError error={create.error} /> : null}
        {isMobile ? fields : <SurfacePanel>{fields}</SurfacePanel>}
        <ManualOrderMobileBar
          disabled={!canSubmit}
          loading={create.isPending}
          onClick={openConfirmation}
          visible={isMobile}
        />
        <ConfirmDialog
          cancelLabel={t("back")}
          closeLabel={t("back")}
          confirmLabel={t("createManual")}
          description={t("manualConfirmDescription")}
          onConfirm={confirmOrder}
          onOpenChange={handleDialogChange}
          open={confirmOpen}
          title={t("manualConfirmTitle")}
        />
      </section>
    </Container>
  );
}
