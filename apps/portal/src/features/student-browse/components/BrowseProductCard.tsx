import { useTranslation } from "react-i18next";
import type { BrowseProduct } from "@noldg/api/contracts/browse";
import { Button, Text } from "@noldg/ui";
import { formatMoney } from "../../../shared/i18n/formatting";
import { getStudentCheckoutPath } from "../../../shared/navigation/routes";
import { isPlayStoreApp } from "../../../shared/platform/play-store";

interface BrowseProductCardProps {
  product: BrowseProduct;
}

/** Editorial hairline product row with prominent display price and offset-shadow subscribe CTA. */
export function BrowseProductCard({ product }: BrowseProductCardProps) {
  const { t } = useTranslation("browse");
  const playStoreMode = isPlayStoreApp();
  const lessonCount =
    product.pricing.remainingCount === undefined
      ? t("announcedLessons", { announced: product.pricing.announcedCount })
      : t("productLessons", {
          announced: product.pricing.announcedCount,
          remaining: product.pricing.remainingCount,
        });

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border py-4">
      <div className="min-w-0 flex-1 space-y-1">
        <p className="font-display text-xl font-bold text-foreground">{product.name}</p>
        <Text size="sm" tone="muted">
          {lessonCount}
        </Text>
        {playStoreMode ? (
          <Text size="sm" tone="muted">
            {t("playStoreProductNotice")}
          </Text>
        ) : (
          <p className="font-display text-lg font-bold text-foreground">
            {t("studentPrice", { price: formatMoney(product.pricing.priceNow) })}
          </p>
        )}
      </div>
      {playStoreMode ? null : (
        <Button
          disabled={!product.pricing.purchasable}
          to={getStudentCheckoutPath(product.id)}
          variant="primary"
        >
          {t(product.pricing.purchasable ? "subscribe" : "notPurchasable")}
        </Button>
      )}
    </div>
  );
}
