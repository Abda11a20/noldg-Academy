import { Outlet } from "react-router";
import { useTranslation } from "react-i18next";
import { AppShell, Topbar } from "@noldg/ui/shell";
import { LanguageSwitcher } from "../../shared/navigation/LanguageSwitcher";
import { ThemeSwitcher } from "../../shared/navigation/ThemeSwitcher";

/** Renders the lightweight unauthenticated shell (borderless clean canvas on mobile, utility topbar on desktop). */
export function AuthLayout() {
  const { t } = useTranslation("common");
  return (
    <AppShell
      mobileNavigation={null}
      sidebar={null}
      topbar={
        <Topbar
          hideMobileTopbar
          languageSwitchSlot={<LanguageSwitcher />}
          logoAlt={t("logoAlt")}
          mobileNavigationSlot={null}
          themeSwitchSlot={<ThemeSwitcher />}
        />
      }
    >
      <Outlet />
    </AppShell>
  );
}
