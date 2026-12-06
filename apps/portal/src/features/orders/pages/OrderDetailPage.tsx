import { useParams } from "react-router";
import { useTranslation } from "react-i18next";
import { EditorialHighlight, ErrorState, Heading } from "@noldg/ui";
import { AppError } from "@noldg/api/errors";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { useCancelOrder, useOrder, useOrderSettings } from "../hooks/useOrders";
import { StudentOrderSnapshot } from "../components/StudentOrderSnapshot";

function orderErrorKey(error: unknown): "403" | "loadError" {
  return error instanceof AppError && error.status === 403 ? "403" : "loadError";
}

/** Displays one student's order snapshot and cancellation action while awaiting payment. */
export function OrderDetailPage() {
  const { orderId = "" } = useParams();
  const { t } = useTranslation("orders");
  const isDesktop = useLayoutMode() === "desktop";
  const query = useOrder(orderId);
  const settings = useOrderSettings();
  const cancel = useCancelOrder();
  if (query.isPending)
    return (
      <div aria-busy="true">{isDesktop ? <Heading level={1}>{t("details")}</Heading> : null}</div>
    );
  if (query.isError || !query.data)
    return (
      <ErrorState
        title={t("loadError")}
        description={t(orderErrorKey(query.error))}
        retryLabel={t("retry")}
        onRetry={() => void query.refetch()}
      />
    );
  return (
    <section className="mx-auto max-w-4xl space-y-5">
      {isDesktop ? (
        <Heading className="text-3xl" level={1} size="xl">
          <EditorialHighlight>{t("details")}</EditorialHighlight>
        </Heading>
      ) : null}
      <StudentOrderSnapshot
        order={query.data}
        supportNumber={settings.data?.supportWhatsappNumber ?? null}
        onCancel={() => cancel.mutateAsync(query.data.id).then(() => undefined)}
      />
    </section>
  );
}
