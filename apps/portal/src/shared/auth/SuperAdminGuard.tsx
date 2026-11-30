import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Container, ErrorState, Link } from "@noldg/ui";
import { useAuthSnapshot } from "./auth-store";
import { ROUTE_PATHS } from "../navigation/routes";

export interface SuperAdminGuardProps {
  children: ReactNode;
}

/** Blocks non-super-admin users with a clean localized 403 permission state before any super-admin queries run. */
export function SuperAdminGuard({ children }: SuperAdminGuardProps) {
  const { user } = useAuthSnapshot();
  const { t } = useTranslation(["errors", "common"]);

  if (user?.role !== "super_admin") {
    return (
      <Container size="md">
        <ErrorState
          action={<Link to={ROUTE_PATHS.admin}>{t("common:goHome")}</Link>}
          description={t("errors:forbidden")}
          title={t("errors:forbidden")}
        />
      </Container>
    );
  }

  return <>{children}</>;
}
