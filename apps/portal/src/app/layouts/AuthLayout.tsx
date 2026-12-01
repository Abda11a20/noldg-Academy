import { Outlet } from "react-router";
import { useTranslation } from "react-i18next";
import { AppShell, Topbar } from "@noldg/ui/shell";
import { DeferredMobileAccountMenu } from "../../shared/navigation/DeferredMobileAccountMenu";
import { LanguageSwitcher } from "../../shared/navigation/LanguageSwitcher";

/** Renders the lightweight unauthenticated shell without loading role navigation bundles. */
export function AuthLayout() {
  const { t } = useTranslation("common");
  return (
    <AppShell
      mobileNavigation={null}
      sidebar={null}
      topbar={
        <Topbar
          languageSwitchSlot={<LanguageSwitcher />}
          logoAlt={t("logoAlt")}
          mobileNavigationSlot={null}
          userMenuSlot={<DeferredMobileAccountMenu />}
        />
      }
    >
      <Outlet />
    </AppShell>
  );
}
