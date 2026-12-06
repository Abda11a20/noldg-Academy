import { useEffect, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Button,
  ConfirmDialog,
  Container,
  EditorialHighlight,
  EmptyState,
  ErrorState,
  Heading,
  Skeleton,
  Stack,
  Text,
  useToast,
} from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { PlatformSettings, PlatformSettingsPatch } from "@noldg/api/contracts/settings-audit";
import { getAdminSettings, updateAdminSettings } from "@noldg/api/endpoints/settings-audit";
import { AppError } from "@noldg/api/errors";
import { SuperAdminGuard } from "../../../shared/auth/SuperAdminGuard";
import { getFormattingLocale } from "../../../shared/i18n/formatting";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { formatCairoDateTime } from "../../../shared/time/time";
import { SettingsSections } from "../components/SettingsSections";
import {
  buildSettingsPatch,
  isSettingsDraftDirty,
  mapServerSettingsErrors,
  toSettingsDraft,
  validateSettingsDraft,
  type SettingsDraft,
  type SettingsFieldErrors,
  type SettingsFieldKey,
} from "../settings-form-utils";

const SETTINGS_QUERY_KEY = ["admin", "settings"] as const;

function buildSensitiveConfirmationText(
  patch: PlatformSettingsPatch,
  commissionText: string,
  devicesText: string,
): string | null {
  const notes: string[] = [];
  if (patch.platformCommissionPercent !== undefined) notes.push(commissionText);
  if (patch.maxDevicesPerStudent !== undefined) notes.push(devicesText);
  return notes.length > 0 ? notes.join(" ") : null;
}

function useBeforeUnloadGuard(dirty: boolean) {
  useEffect(() => {
    if (!dirty) return;
    const handler = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    window.addEventListener("beforeunload", handler);
    return () => window.removeEventListener("beforeunload", handler);
  }, [dirty]);
}

function PlatformSettingsForm({
  settings,
  onSaved,
}: {
  settings: PlatformSettings;
  onSaved: (updated: PlatformSettings) => void;
}) {
  const { t, i18n } = useTranslation(["platformSettings", "common"]);
  const { notify } = useToast();
  const locale = getFormattingLocale(i18n.language);
  const baseline = toSettingsDraft(settings);
  const [draft, setDraft] = useState<SettingsDraft>(baseline);
  const [errors, setErrors] = useState<SettingsFieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [pendingPatch, setPendingPatch] = useState<PlatformSettingsPatch | null>(null);

  const dirty = isSettingsDraftDirty(baseline, draft);
  useBeforeUnloadGuard(dirty);

  const mutation = useMutation({
    mutationFn: (patch: PlatformSettingsPatch) => updateAdminSettings(patch),
    onSuccess: (updated) => {
      setDraft(toSettingsDraft(updated));
      setErrors({});
      setFormError(null);
      setPendingPatch(null);
      onSaved(updated);
      notify({ tone: "success", title: t("platformSettings:savedToast") });
    },
    onError: (error) => {
      setPendingPatch(null);
      if (error instanceof AppError && error.code === "SETTINGS_INVALID") {
        setErrors(mapServerSettingsErrors(error.details));
      }
      setFormError(t("platformSettings:saveError"));
    },
  });

  function handleFieldChange(key: SettingsFieldKey, value: string) {
    setDraft((prev) => ({ ...prev, [key]: value }));
    setErrors((prev) => ({ ...prev, [key]: undefined }));
    setFormError(null);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validationErrors = validateSettingsDraft(draft, {
      commissionRange: t("platformSettings:validation.commissionRange"),
      maxDevicesRange: t("platformSettings:validation.maxDevicesRange"),
      orderExpiryRange: t("platformSettings:validation.orderExpiryRange"),
      maxOpenOrdersRange: t("platformSettings:validation.maxOpenOrdersRange"),
      videoRetentionRange: t("platformSettings:validation.videoRetentionRange"),
      quizUnlockRange: t("platformSettings:validation.quizUnlockRange"),
      required: t("platformSettings:validation.required"),
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setFormError(t("platformSettings:saveError"));
      return;
    }

    const patch = buildSettingsPatch(baseline, draft);
    if (Object.keys(patch).length === 0) return;

    const confirmText = buildSensitiveConfirmationText(
      patch,
      t("platformSettings:confirm.commissionEffect"),
      t("platformSettings:confirm.devicesEffect"),
    );
    if (confirmText) {
      setPendingPatch(patch);
      return;
    }
    mutation.mutate(patch);
  }

  const formattedUpdatedAt = formatCairoDateTime(settings.updatedAt, locale);
  const updatedBanner = settings.updatedBy
    ? t("platformSettings:lastUpdated", {
        actor: settings.updatedBy.name,
        date: formattedUpdatedAt,
      })
    : t("platformSettings:lastUpdatedUnknown", { date: formattedUpdatedAt });

  const confirmDescription = pendingPatch
    ? buildSensitiveConfirmationText(
        pendingPatch,
        t("platformSettings:confirm.commissionEffect"),
        t("platformSettings:confirm.devicesEffect"),
      )
    : null;

  return (
    <form noValidate onSubmit={handleSubmit}>
      <Stack spacing="lg">
        <Text tone="muted">{updatedBanner}</Text>

        {dirty ? <Alert tone="warning">{t("platformSettings:unsavedNotice")}</Alert> : null}

        {formError ? <Alert tone="danger">{formError}</Alert> : null}

        <SettingsSections
          disabled={mutation.isPending}
          draft={draft}
          errors={errors}
          onFieldChange={handleFieldChange}
        />

        <div className="flex flex-wrap items-center gap-3">
          <Button disabled={!dirty || mutation.isPending} type="submit" variant="primary">
            {mutation.isPending ? t("platformSettings:saving") : t("platformSettings:save")}
          </Button>
          <Button
            disabled={!dirty || mutation.isPending}
            onClick={() => {
              setDraft(baseline);
              setErrors({});
              setFormError(null);
            }}
            type="button"
            variant="secondary"
          >
            {t("platformSettings:discard")}
          </Button>
        </div>

        <ConfirmDialog
          cancelLabel={t("platformSettings:confirm.cancelButton")}
          closeLabel={t("platformSettings:confirm.cancelButton")}
          confirmLabel={t("platformSettings:confirm.confirmButton")}
          {...(confirmDescription ? { description: confirmDescription } : {})}
          onConfirm={() => {
            if (pendingPatch) mutation.mutate(pendingPatch);
          }}
          onOpenChange={(open) => {
            if (!open) setPendingPatch(null);
          }}
          open={Boolean(pendingPatch)}
          title={t("platformSettings:confirm.title")}
        />
      </Stack>
    </form>
  );
}

function PlatformSettingsContent() {
  const { t } = useTranslation(["platformSettings", "common", "errors"]);
  const isMobile = useLayoutMode() === "mobile";
  const queryClient = useQueryClient();
  const query = useQuery({
    queryKey: SETTINGS_QUERY_KEY,
    queryFn: ({ signal }) => getAdminSettings(signal),
    enabled: capabilities.adminSettings,
  });

  if (!capabilities.adminSettings) {
    return (
      <Container size="lg">
        <Stack spacing="lg">
          <Heading level={1} size="lg">
            {t("platformSettings:title")}
          </Heading>
          <EmptyState
            description={t("platformSettings:unavailable")}
            icon="settings"
            title={t("platformSettings:unavailable")}
          />
        </Stack>
      </Container>
    );
  }

  if (query.error instanceof AppError && query.error.status === 403) {
    return (
      <Container size="md">
        <ErrorState description={t("errors:forbidden")} title={t("errors:forbidden")} />
      </Container>
    );
  }

  return (
    <Container size="lg">
      <Stack spacing="lg">
        <header className="space-y-1.5">
          <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
            {isMobile ? (
              t("platformSettings:title")
            ) : (
              <EditorialHighlight>{t("platformSettings:title")}</EditorialHighlight>
            )}
          </Heading>
          <Text size="sm" tone="muted">
            {t("platformSettings:subtitle")}
          </Text>
        </header>

        {query.isError ? (
          <ErrorState
            action={
              <Button onClick={() => void query.refetch()} variant="secondary">
                {t("common:retry")}
              </Button>
            }
            description={t("platformSettings:errorBody")}
            title={t("platformSettings:errorTitle")}
          />
        ) : query.isLoading ? (
          <Skeleton className="h-64 w-full rounded-md" />
        ) : query.data ? (
          <PlatformSettingsForm
            key={query.data.updatedAt}
            onSaved={(updated) => queryClient.setQueryData(SETTINGS_QUERY_KEY, updated)}
            settings={query.data}
          />
        ) : null}
      </Stack>
    </Container>
  );
}

/** Super-admin typed platform settings screen with range validation and sensitive-change confirmation. */
export function PlatformSettingsPage() {
  return (
    <SuperAdminGuard>
      <PlatformSettingsContent />
    </SuperAdminGuard>
  );
}
