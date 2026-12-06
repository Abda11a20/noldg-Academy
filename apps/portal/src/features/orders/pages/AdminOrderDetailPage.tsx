import { useState } from "react";
import { useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { AppError } from "@noldg/api/errors";
import {
  Button,
  Container,
  EditorialHighlight,
  ErrorState,
  Heading,
  Skeleton,
  useToast,
} from "@noldg/ui";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { useCopyValue } from "../hooks/useCopyValue";
import { useApproveOrder, useOrder, useRejectOrder } from "../hooks/useOrders";
import { AdminOrderSnapshot } from "../components/AdminOrderSnapshot";
import { AdminOrderReviewDialog } from "../components/AdminOrderReviewDialog";
import { buildOrderWhatsappLink } from "../utils/order-whatsapp";

/** Shows payment evidence to an account manager and requires explicit review confirmation. */
export function AdminOrderDetailPage(): React.ReactElement {
  const { orderId = "" } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation("orders");
  const { notify } = useToast();
  const layoutMode = useLayoutMode();
  const isMobile = layoutMode === "mobile";
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const query = useOrder(orderId, true);
  const approve = useApproveOrder();
  const reject = useRejectOrder();
  const { copy } = useCopyValue();

  if (query.isPending) {
    return (
      <Container size="lg">
        <div aria-busy="true" className="space-y-4">
          <Heading level={1}>{t("details")}</Heading>
          <Skeleton className="h-48" />
        </div>
      </Container>
    );
  }

  if (query.isError || !query.data) {
    const description =
      query.error instanceof AppError && query.error.status === 403 ? t("403") : t("loadError");
    return (
      <Container size="lg">
        <ErrorState
          description={description}
          onRetry={() => void query.refetch()}
          retryLabel={t("retry")}
          title={t("loadError")}
        />
      </Container>
    );
  }

  const order = query.data;
  const whatsapp = buildOrderWhatsappLink(order.student?.phone, order, t);
  const confirmDecision = (reason?: string): void => {
    const request =
      action === "approve"
        ? approve.mutateAsync(order.id)
        : reject.mutateAsync({ id: order.id, reason: reason ?? "" });
    void request
      .then(() => {
        notify({ title: t("decisionSaved"), tone: "success" });
        setAction(null);
        navigate(-1);
      })
      .catch(() => undefined);
  };

  return (
    <Container size="lg">
      <section className="space-y-5">
        {!isMobile ? (
          <header className="flex flex-wrap items-center justify-between gap-3">
            <Heading className="text-3xl" level={1} size="xl">
              <EditorialHighlight>
                {t("detailsWithOrder", { orderNumber: order.orderNumber })}
              </EditorialHighlight>
            </Heading>
            <Button onClick={() => navigate(-1)} size="sm" variant="secondary">
              {t("back")}
            </Button>
          </header>
        ) : null}

        <AdminOrderSnapshot
          onApprove={() => setAction("approve")}
          onCopy={(value) => void copy(value)}
          onReject={() => setAction("reject")}
          order={order}
          whatsapp={whatsapp}
        />

        <AdminOrderReviewDialog
          action={action}
          onConfirm={confirmDecision}
          onOpenChange={(open) => {
            if (!open) setAction(null);
          }}
        />
      </section>
    </Container>
  );
}
