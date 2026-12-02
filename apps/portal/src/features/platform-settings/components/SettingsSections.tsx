import { useTranslation } from "react-i18next";
import { NumberField, SectionHeader, Stack, Textarea, TextField } from "@noldg/ui";
import type { SettingsDraft, SettingsFieldErrors, SettingsFieldKey } from "../settings-form-utils";

export interface SettingsSectionsProps {
  draft: SettingsDraft;
  errors: SettingsFieldErrors;
  disabled: boolean;
  onFieldChange: (key: SettingsFieldKey, value: string) => void;
}

function SupportAndPaymentsSection({
  draft,
  errors,
  disabled,
  onFieldChange,
}: SettingsSectionsProps) {
  const { t } = useTranslation("platformSettings");
  return (
    <section className="space-y-4">
      <SectionHeader
        subtitle={t("sections.supportAndPayments.description")}
        title={t("sections.supportAndPayments.title")}
      />
      <TextField
        disabled={disabled}
        id="settings-support-whatsapp"
        label={t("fields.supportWhatsappNumber")}
        onChange={(event) => onFieldChange("supportWhatsappNumber", event.target.value)}
        value={draft.supportWhatsappNumber}
        {...(errors.supportWhatsappNumber ? { error: errors.supportWhatsappNumber } : {})}
      />
      <Textarea
        disabled={disabled}
        id="settings-transfer-ar"
        label={t("fields.transferInstructionsAr")}
        onChange={(event) => onFieldChange("transferInstructionsAr", event.target.value)}
        rows={3}
        value={draft.transferInstructionsAr}
        {...(errors.transferInstructionsAr ? { error: errors.transferInstructionsAr } : {})}
      />
      <Textarea
        disabled={disabled}
        id="settings-transfer-en"
        label={t("fields.transferInstructionsEn")}
        onChange={(event) => onFieldChange("transferInstructionsEn", event.target.value)}
        rows={3}
        value={draft.transferInstructionsEn}
        {...(errors.transferInstructionsEn ? { error: errors.transferInstructionsEn } : {})}
      />
    </section>
  );
}

/** Renders the four editorial platform settings sections without boxed card chrome. */
export function SettingsSections(props: SettingsSectionsProps) {
  const { draft, errors, disabled, onFieldChange } = props;
  const { t } = useTranslation("platformSettings");

  return (
    <Stack spacing="lg">
      <section className="space-y-4">
        <SectionHeader
          subtitle={t("sections.commission.description")}
          title={t("sections.commission.title")}
        />
        <NumberField
          disabled={disabled}
          hint={t("fields.platformCommissionHint")}
          id="settings-commission"
          label={t("fields.platformCommissionPercent")}
          max={100}
          min={0}
          onChange={(event) => onFieldChange("platformCommissionPercent", event.target.value)}
          value={draft.platformCommissionPercent}
          {...(errors.platformCommissionPercent ? { error: errors.platformCommissionPercent } : {})}
        />
      </section>

      <section className="space-y-4">
        <SectionHeader
          subtitle={t("sections.devicesAndOrders.description")}
          title={t("sections.devicesAndOrders.title")}
        />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <NumberField
            disabled={disabled}
            hint={t("fields.maxDevicesHint")}
            id="settings-max-devices"
            label={t("fields.maxDevicesPerStudent")}
            max={5}
            min={1}
            onChange={(event) => onFieldChange("maxDevicesPerStudent", event.target.value)}
            value={draft.maxDevicesPerStudent}
            {...(errors.maxDevicesPerStudent ? { error: errors.maxDevicesPerStudent } : {})}
          />
          <NumberField
            disabled={disabled}
            hint={t("fields.orderExpiryHint")}
            id="settings-order-expiry"
            label={t("fields.orderExpiryHours")}
            max={168}
            min={1}
            onChange={(event) => onFieldChange("orderExpiryHours", event.target.value)}
            value={draft.orderExpiryHours}
            {...(errors.orderExpiryHours ? { error: errors.orderExpiryHours } : {})}
          />
          <NumberField
            disabled={disabled}
            hint={t("fields.maxOpenOrdersHint")}
            id="settings-max-open-orders"
            label={t("fields.maxOpenOrdersPerStudent")}
            max={10}
            min={1}
            onChange={(event) => onFieldChange("maxOpenOrdersPerStudent", event.target.value)}
            value={draft.maxOpenOrdersPerStudent}
            {...(errors.maxOpenOrdersPerStudent ? { error: errors.maxOpenOrdersPerStudent } : {})}
          />
        </div>
      </section>

      <section className="space-y-4">
        <SectionHeader
          subtitle={t("sections.content.description")}
          title={t("sections.content.title")}
        />
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <NumberField
            disabled={disabled}
            hint={t("fields.videoRetentionHint")}
            id="settings-video-retention"
            label={t("fields.videoRetentionDays")}
            max={365}
            min={1}
            onChange={(event) => onFieldChange("videoRetentionDays", event.target.value)}
            value={draft.videoRetentionDays}
            {...(errors.videoRetentionDays ? { error: errors.videoRetentionDays } : {})}
          />
          <NumberField
            disabled={disabled}
            hint={t("fields.quizUnlockHint")}
            id="settings-quiz-unlock"
            label={t("fields.quizUnlockPercent")}
            max={100}
            min={1}
            onChange={(event) => onFieldChange("quizUnlockPercent", event.target.value)}
            value={draft.quizUnlockPercent}
            {...(errors.quizUnlockPercent ? { error: errors.quizUnlockPercent } : {})}
          />
        </div>
      </section>

      <SupportAndPaymentsSection {...props} />
    </Stack>
  );
}
