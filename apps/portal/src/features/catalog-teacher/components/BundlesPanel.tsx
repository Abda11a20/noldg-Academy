import { useTranslation } from "react-i18next";
import { capabilities } from "@noldg/api/config/capabilities";
import {
  Alert,
  Badge,
  Button,
  ConfirmDialog,
  EditorialNote,
  EditorialRow,
  EmptyState,
  ErrorState,
  Heading,
  Skeleton,
  StickyBottomBar,
} from "@noldg/ui";
import { formatMoney, formatNumber } from "../../../shared/i18n/formatting";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { BundleEditorDialog } from "./BundleEditorDialog";
import { BundleListTable } from "./BundleListTable";
import { useBundlePanelState } from "../hooks/useBundlePanelState";

function closeEditor(
  open: boolean,
  setOpen: (open: boolean) => void,
  clearEditing: () => void,
): void {
  setOpen(open);
  if (!open) clearEditing();
}

function MobileBundlesList({ state }: { state: ReturnType<typeof useBundlePanelState> }) {
  const { t } = useTranslation(["catalog", "errors"]);
  if (state.products.isPending) return <Skeleton height="lg" />;
  if (state.products.isError) {
    const title = isForbiddenError(state.products.error)
      ? t("errors:forbidden")
      : t("errors:requestFailed");
    return (
      <ErrorState
        description={title}
        onRetry={() => void state.products.refetch()}
        retryLabel={t("catalog:retry")}
        title={title}
      />
    );
  }

  return (
    <div className="space-y-4 pb-24">
      {state.pricedRows.length === 0 ? (
        <EmptyState
          description={t("catalog:bundlesEmptyDescription")}
          icon="book"
          title={t("catalog:bundlesEmptyTitle")}
        />
      ) : (
        <div>
          {state.pricedRows.map(({ product, pricing }) => (
            <EditorialRow
              key={product.id}
              onClick={() => state.openEdit(product)}
              subtitle={`${formatNumber(product.lessonIds?.length ?? 0)} / ${formatNumber(product.announcedLessonCount ?? 0)} ${t("catalog:courseCounts")} · ${formatMoney(pricing.currentPrice)}`}
              title={product.name}
              trailing={
                <Badge size="sm" tone={product.status === "active" ? "primary" : "neutral"}>
                  {t(`catalog:${product.status}`)}
                </Badge>
              }
            />
          ))}
        </div>
      )}
      <EditorialNote title={t("catalog:studentPriceNow")}>
        {t("catalog:studentPricePreviewHint")}
      </EditorialNote>
      <StickyBottomBar>
        <Button fullWidth iconStart="plus" onClick={state.openCreate} size="lg">
          {t("catalog:createBundle")}
        </Button>
      </StickyBottomBar>
    </div>
  );
}

/** Composes the bundle list, editor, and archive confirmation across Mobile and Desktop. */
export function BundlesPanel({ courseId }: { courseId: string }) {
  const { t } = useTranslation(["catalog"]);
  const layoutMode = useLayoutMode();
  const state = useBundlePanelState(courseId);

  return (
    <section className="space-y-4">
      {layoutMode !== "mobile" ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Heading level={2}>{t("catalog:bundlesTitle")}</Heading>
          <Button iconStart="plus" onClick={state.openCreate}>
            {t("catalog:createBundle")}
          </Button>
        </div>
      ) : null}
      {!capabilities.bundleLessons ? (
        <Alert tone="info">{t("catalog:lessonSelectionUnavailable")}</Alert>
      ) : null}
      {layoutMode === "mobile" ? (
        <MobileBundlesList state={state} />
      ) : (
        <BundleListTable
          error={state.products.error}
          isError={state.products.isError}
          loading={state.products.isPending}
          onArchive={state.setArchiveTarget}
          onEdit={state.openEdit}
          onRetry={() => void state.products.refetch()}
          rows={state.pricedRows}
        />
      )}
      <BundleEditorDialog
        allLessons={state.allLessons}
        editing={state.editing}
        form={state.form}
        lessons={state.lessons}
        lessonsLoading={state.lessonsLoading}
        onFormChange={state.setForm}
        onOpenChange={(open) =>
          closeEditor(open, state.setDialogOpen, () => state.setEditing(undefined))
        }
        onSave={state.save}
        onSearchChange={state.setLessonSearch}
        onToggleLesson={state.toggleLesson}
        open={state.dialogOpen}
        pending={state.isPending}
        search={state.lessonSearch}
        valid={state.isValid}
      />
      <ConfirmDialog
        cancelLabel={t("catalog:cancel")}
        closeLabel={t("catalog:cancel")}
        confirmLabel={t("catalog:archiveBundle")}
        description={t("catalog:archiveBundleDescription")}
        onConfirm={state.archive}
        onOpenChange={(open) => {
          if (!open) state.setArchiveTarget(undefined);
        }}
        open={Boolean(state.archiveTarget)}
        title={t("catalog:archiveBundle")}
      />
    </section>
  );
}
