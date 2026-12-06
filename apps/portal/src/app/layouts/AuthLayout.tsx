import { Outlet, useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { AppShell, Heading, Icon, Link, Logo, Text, Topbar } from "@noldg/ui/shell";
import { LanguageSwitcher } from "../../shared/navigation/LanguageSwitcher";
import { ROUTE_PATHS } from "../../shared/navigation/routes";
import { ThemeSwitcher } from "../../shared/navigation/ThemeSwitcher";

function DesktopAuthBrandAside() {
  const { t } = useTranslation(["auth", "common"]);
  const bullets = [
    t("auth:desktopAside.bulletOne"),
    t("auth:desktopAside.bulletTwo"),
    t("auth:desktopAside.bulletThree"),
  ];

  return (
    <aside className="hidden md:flex md:flex-col md:justify-between md:bg-primary md:p-10 md:text-primary-foreground lg:p-14">
      <Link
        className="inline-flex items-center gap-3 self-start text-primary-foreground no-underline hover:text-primary-foreground"
        to={ROUTE_PATHS.home}
      >
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-foreground/20 bg-primary-foreground/10">
          <Logo alt={t("common:logoAlt")} className="h-6 w-6" inverted variant="mark" />
        </span>
        <span className="min-w-0 leading-tight">
          <span className="block font-display text-lg font-bold text-primary-foreground">
            {t("common:appName")}
          </span>
          <span className="block text-[10px] font-medium tracking-wider text-primary-foreground/75">
            {t("common:appNameLatin")}
          </span>
        </span>
      </Link>

      <div className="my-auto max-w-md space-y-6 py-10">
        <Heading
          className="font-display text-3xl leading-[1.2] font-bold text-primary-foreground lg:text-4xl"
          level={2}
          size="xl"
        >
          <span>{`${t("auth:desktopAside.headlineLead")} `}</span>
          <span className="text-accent">{t("auth:desktopAside.headlineHighlight")}</span>
          <span>{` ${t("auth:desktopAside.headlineEnd")}`}</span>
        </Heading>
        <Text className="text-sm leading-relaxed text-primary-foreground/80">
          {t("auth:desktopAside.subtitle")}
        </Text>
        <ul className="space-y-3 pt-2">
          {bullets.map((bullet) => (
            <li className="flex items-center gap-3 text-sm text-primary-foreground/90" key={bullet}>
              <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-primary-foreground/15 text-accent">
                <Icon name="check" size="sm" />
              </span>
              <span>{bullet}</span>
            </li>
          ))}
        </ul>
      </div>

      <Text className="text-xs text-primary-foreground/65">{t("auth:welcome.copyright")}</Text>
    </aside>
  );
}

/** Renders the lightweight landing shell on `/` and the Desktop Split-Screen + Mobile clean canvas on auth pages. */
export function AuthLayout() {
  const { t } = useTranslation("common");
  const location = useLocation();

  if (location.pathname === ROUTE_PATHS.home) {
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

  return (
    <div className="min-h-screen bg-background text-foreground md:grid md:grid-cols-[minmax(360px,40%)_1fr]">
      <DesktopAuthBrandAside />
      <div className="flex min-h-screen flex-col">
        <header className="hidden items-center justify-end gap-2 px-8 pt-6 md:flex">
          <ThemeSwitcher />
          <LanguageSwitcher />
        </header>
        <main className="flex flex-1 flex-col justify-center px-5 py-4 md:px-10 md:py-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
