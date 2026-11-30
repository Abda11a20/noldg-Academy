import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Button, ErrorState, Heading, Skeleton, Stack, Text } from "@noldg/ui";
import { AppError } from "@noldg/api/errors";
import { formatCairoDateTime } from "../../../shared/time/time";

export interface DashboardHeaderProps {
  title: string;
  subtitle: string;
  generatedAt?: string | undefined;
  refreshing: boolean;
  onRefresh: () => void;
  showRefresh?: boolean;
}

/** Renders the shared dashboard header with Cairo last-updated timestamp and manual refresh. */
export function DashboardHeader({
  title,
  subtitle,
  generatedAt,
  refreshing,
  onRefresh,
  showRefresh = true,
}: DashboardHeaderProps) {
  const { t, i18n } = useTranslation("dashboards");
  const locale = i18n.language.startsWith("ar") ? "ar-EG" : "en-EG";
  return (
    <div className="flex flex-wrap items-start justify-between gap-4">
      <Stack spacing="sm">
        <Heading level={1}>{title}</Heading>
        <Text tone="muted">{subtitle}</Text>
      </Stack>
      {showRefresh ? (
        <div className="flex flex-wrap items-center gap-3">
          {generatedAt ? (
            <Text size="sm" tone="muted">
              {t("common.lastUpdated", { time: formatCairoDateTime(generatedAt, locale) })}
            </Text>
          ) : null}
          <Button loading={refreshing} onClick={onRefresh} size="sm" variant="secondary">
            {t("common.refresh")}
          </Button>
        </div>
      ) : null}
    </div>
  );
}

export interface DashboardStateGuardProps {
  enabled: boolean;
  unavailableMessage: string;
  unavailableActions?: ReactNode;
  isLoading: boolean;
  isError: boolean;
  error: unknown;
  onRetry: () => void;
  children: ReactNode;
}

/** Handles capability-off, loading skeleton, 403 forbidden, and recoverable error dashboard states. */
export function DashboardStateGuard({
  enabled,
  unavailableMessage,
  unavailableActions,
  isLoading,
  isError,
  error,
  onRetry,
  children,
}: DashboardStateGuardProps) {
  const { t } = useTranslation(["dashboards", "common"]);
  if (!enabled) {
    return (
      <Stack spacing="md">
        <Alert tone="info">{unavailableMessage}</Alert>
        {unavailableActions}
      </Stack>
    );
  }
  if (isLoading) {
    return (
      <Stack spacing="md">
        <Skeleton height="lg" />
        <Skeleton height="lg" />
        <Skeleton height="lg" />
      </Stack>
    );
  }
  if (isError) {
    const isForbidden = error instanceof AppError && error.status === 403;
    return (
      <ErrorState
        description={
          isForbidden ? t("dashboards:common.forbiddenBody") : t("dashboards:common.errorBody")
        }
        {...(isForbidden ? {} : { onRetry, retryLabel: t("common:retry") })}
        title={
          isForbidden ? t("dashboards:common.forbiddenTitle") : t("dashboards:common.errorTitle")
        }
      />
    );
  }
  return <>{children}</>;
}
