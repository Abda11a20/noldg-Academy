import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Alert, ErrorState, Skeleton, Stack } from "@noldg/ui";
import { AppError } from "@noldg/api/errors";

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
