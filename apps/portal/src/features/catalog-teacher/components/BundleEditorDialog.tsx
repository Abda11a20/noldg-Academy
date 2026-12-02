import { useTranslation } from "react-i18next";
import { capabilities } from "@noldg/api/config/capabilities";
import { Alert, Button, Dialog, Heading, MoneyField, TextField } from "@noldg/ui";
import {
  MAX_CATALOG_PRICE_EGP,
  MIN_CATALOG_PRICE_EGP,
  MINIMUM_ANNOUNCED_LESSON_COUNT,
  type CatalogLesson,
  type CatalogProduct,
} from "@noldg/api/contracts/catalog";
import type { BundleFormValues } from "../hooks/useBundlePanelState";
import { BundleLessonPicker } from "./BundleLessonPicker";

interface BundleEditorDialogProps {
  open: boolean;
  editing: CatalogProduct | undefined;
  form: BundleFormValues;
  lessons: CatalogLesson[];
  allLessons?: CatalogLesson[];
  lessonsLoading?: boolean;
  search: string;
  pending: boolean;
  valid: boolean;
  onOpenChange: (open: boolean) => void;
  onFormChange: (form: BundleFormValues) => void;
  onSearchChange: (search: string) => void;
  onToggleLesson: (lessonId: string, checked: boolean | "indeterminate") => void;
  onSave: () => void;
}

/** Renders the controlled create or edit package dialog. @param props Dialog values and events. */
export function BundleEditorDialog(props: BundleEditorDialogProps) {
  const { t } = useTranslation(["catalog"]);
  const updateForm = (field: keyof BundleFormValues, value: string) => {
    props.onFormChange({ ...props.form, [field]: value });
  };
  return (
    <Dialog
      closeLabel={t("catalog:closeDialog")}
      onOpenChange={props.onOpenChange}
      open={props.open}
      title={props.editing ? t("catalog:editBundle") : t("catalog:createBundle")}
    >
      <div className="space-y-4">
        <Heading level={2}>{t("catalog:bundlesTitle")}</Heading>
        {!capabilities.bundleLessons ? (
          <Alert tone="info">{t("catalog:lessonSelectionUnavailable")}</Alert>
        ) : null}
        <TextField
          id="bundle-name"
          label={t("catalog:bundleName")}
          value={props.form.name}
          onChange={(event) => updateForm("name", event.currentTarget.value)}
          required
        />
        <MoneyField
          id="bundle-price"
          label={t("catalog:bundlePrice")}
          max={MAX_CATALOG_PRICE_EGP}
          min={MIN_CATALOG_PRICE_EGP}
          value={props.form.price}
          onChange={(event) => updateForm("price", event.currentTarget.value)}
          required
        />
        <TextField
          id="bundle-count"
          inputMode="numeric"
          label={t("catalog:announcedLessonCount")}
          min={MINIMUM_ANNOUNCED_LESSON_COUNT}
          value={props.form.announcedLessonCount}
          onChange={(event) => updateForm("announcedLessonCount", event.currentTarget.value)}
          required
        />
        {capabilities.bundleLessons ? (
          <BundleLessonPicker
            allLessons={props.allLessons ?? props.lessons}
            announcedCount={Number(props.form.announcedLessonCount)}
            lessons={props.lessons}
            loading={props.lessonsLoading ?? false}
            onSearchChange={props.onSearchChange}
            onToggleLesson={props.onToggleLesson}
            search={props.search}
            selectedIds={props.form.lessonIds}
          />
        ) : null}
        <p className="text-sm text-foreground-muted">{t("catalog:studentPricePreviewHint")}</p>
        <div className="flex justify-end gap-3">
          <Button
            disabled={props.pending}
            onClick={() => props.onOpenChange(false)}
            variant="secondary"
          >
            {t("catalog:cancel")}
          </Button>
          <Button
            disabled={props.pending || !props.form.name.trim() || !props.valid}
            loading={props.pending}
            onClick={props.onSave}
          >
            {t("catalog:saveBundle")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
