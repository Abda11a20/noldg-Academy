import { useTranslation } from "react-i18next";
import { ConfirmDialog, Dialog, QuestionPalette, type QuestionPaletteItem } from "@noldg/ui";

export interface AttemptDialogsProps {
  paletteOpen: boolean;
  onPaletteOpenChange: (open: boolean) => void;
  paletteItems: readonly QuestionPaletteItem[];
  paletteItemLabel: (item: QuestionPaletteItem) => string;
  onSelectQuestion: (index: number) => void;
  submitOpen: boolean;
  onSubmitOpenChange: (open: boolean) => void;
  unansweredIndices: readonly number[];
  onConfirmSubmit: () => void;
  leaveOpen: boolean;
  onCancelLeave: () => void;
  onConfirmLeave: () => void;
}

/** Coordinates the mobile question palette drawer, submit confirmation, and leave warning dialogs.
 * @param props Controlled dialog states, palette data, unanswered list, and confirmation callbacks.
 */
export function AttemptDialogs({
  paletteOpen,
  onPaletteOpenChange,
  paletteItems,
  paletteItemLabel,
  onSelectQuestion,
  submitOpen,
  onSubmitOpenChange,
  unansweredIndices,
  onConfirmSubmit,
  leaveOpen,
  onCancelLeave,
  onConfirmLeave,
}: AttemptDialogsProps) {
  const { t } = useTranslation("studentAssessments");
  const unansweredList = unansweredIndices.map((index) => String(index + 1)).join(", ");
  const submitDescription =
    unansweredIndices.length > 0
      ? t("attempt.submitDialog.unansweredDescription", { questions: unansweredList })
      : t("attempt.submitDialog.allAnsweredDescription");

  return (
    <>
      <Dialog
        closeLabel={t("attempt.submitDialog.close")}
        onOpenChange={onPaletteOpenChange}
        open={paletteOpen}
        title={t("attempt.paletteDrawerTitle")}
      >
        <QuestionPalette
          itemLabel={paletteItemLabel}
          items={paletteItems}
          label={t("attempt.paletteLabel")}
          onSelect={(index) => {
            onSelectQuestion(index);
            onPaletteOpenChange(false);
          }}
        />
      </Dialog>

      <ConfirmDialog
        cancelLabel={t("attempt.submitDialog.cancel")}
        closeLabel={t("attempt.submitDialog.close")}
        confirmLabel={t("attempt.submitDialog.confirm")}
        description={submitDescription}
        onConfirm={() => {
          onSubmitOpenChange(false);
          onConfirmSubmit();
        }}
        onOpenChange={onSubmitOpenChange}
        open={submitOpen}
        title={t("attempt.submitDialog.title")}
      />

      <ConfirmDialog
        cancelLabel={t("attempt.leaveDialog.cancel")}
        closeLabel={t("attempt.leaveDialog.close")}
        confirmLabel={t("attempt.leaveDialog.confirm")}
        description={t("attempt.leaveDialog.description")}
        onConfirm={onConfirmLeave}
        onOpenChange={(open) => {
          if (!open) onCancelLeave();
        }}
        open={leaveOpen}
        title={t("attempt.leaveDialog.title")}
      />
    </>
  );
}
