import { useTranslation } from "react-i18next";
import { Card, CardBody, Heading, NumberField, Stack, Text, Textarea, TextField } from "@noldg/ui";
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
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("sections.supportAndPayments.title")}
          </Heading>
          <Text tone="muted">{t("sections.supportAndPayments.description")}</Text>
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
        </Stack>
      </CardBody>
    </Card>
  );
}

/** Renders the four grouped platform settings form sections (Commission, Devices & Orders, Content, Support & Payments). */
export function SettingsSections(props: SettingsSectionsProps) {
  const { draft, errors, disabled, onFieldChange } = props;
  const { t } = useTranslation("platformSettings");

  return (
    <Stack spacing="lg">
      <Card>
        <CardBody>
          <Stack spacing="md">
            <Heading level={2} size="md">
              {t("sections.commission.title")}
            </Heading>
            <Text tone="muted">{t("sections.commission.description")}</Text>
            <NumberField
              disabled={disabled}
              hint={t("fields.platformCommissionHint")}
              id="settings-commission"
              label={t("fields.platformCommissionPercent")}
              max={100}
              min={0}
              onChange={(event) => onFieldChange("platformCommissionPercent", event.target.value)}
              value={draft.platformCommissionPercent}
              {...(errors.platformCommissionPercent
                ? { error: errors.platformCommissionPercent }
                : {})}
            />
          </Stack>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <Stack spacing="md">
            <Heading level={2} size="md">
              {t("sections.devicesAndOrders.title")}
            </Heading>
            <Text tone="muted">{t("sections.devicesAndOrders.description")}</Text>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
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
                {...(errors.maxOpenOrdersPerStudent
                  ? { error: errors.maxOpenOrdersPerStudent }
                  : {})}
              />
            </div>
          </Stack>
        </CardBody>
      </Card>

      <Card>
        <CardBody>
          <Stack spacing="md">
            <Heading level={2} size="md">
              {t("sections.content.title")}
            </Heading>
            <Text tone="muted">{t("sections.content.description")}</Text>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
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
          </Stack>
        </CardBody>
      </Card>

      <SupportAndPaymentsSection {...props} />
    </Stack>
  );
}
