import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { Heading, Link, Logo, SurfacePanel, Text } from "@noldg/ui";
import { LanguageSwitcher } from "../../../shared/navigation/LanguageSwitcher";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { ThemeSwitcher } from "../../../shared/navigation/ThemeSwitcher";

interface LegalPageShellProps {
  title: string;
  updatedAt: string;
  intro: string;
  children: ReactNode;
}

/** Public responsive layout shell for Privacy Policy, Terms of Service, and Account Deletion pages. */
export function LegalPageShell({ title, updatedAt, intro, children }: LegalPageShellProps) {
  const { t, i18n } = useTranslation(["auth", "common"]);
  const deleteLabel = i18n.resolvedLanguage?.startsWith("en") ? "Delete Account" : "حذف الحساب";
  return (
    <div className="min-h-screen bg-background text-foreground">
      <header className="border-b border-border bg-surface">
        <div className="mx-auto flex max-w-3xl items-center justify-between gap-3 px-5 py-4">
          <Link className="inline-flex items-center gap-2.5 no-underline" to={ROUTE_PATHS.home}>
            <Logo alt={t("common:logoAlt")} className="h-7" />
          </Link>
          <div className="flex items-center gap-2">
            <ThemeSwitcher compact />
            <LanguageSwitcher />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-3xl space-y-6 px-5 py-8">
        <header className="space-y-2">
          <Text size="sm" tone="muted">
            {updatedAt}
          </Text>
          <Heading className="text-3xl" level={1} size="xl">
            {title}
          </Heading>
          <Text className="leading-relaxed" tone="muted">
            {intro}
          </Text>
        </header>

        <SurfacePanel className="space-y-6">{children}</SurfacePanel>

        <footer className="flex flex-wrap items-center gap-4 border-t border-border pt-4 text-xs text-foreground-muted">
          <Link to={ROUTE_PATHS.privacy}>{t("auth:login.privacy")}</Link>
          <Link to={ROUTE_PATHS.terms}>{t("auth:login.terms")}</Link>
          <Link to={ROUTE_PATHS.deleteAccount}>{deleteLabel}</Link>
          <Link className="ms-auto" to={ROUTE_PATHS.login}>
            {t("auth:welcome.loginCta")}
          </Link>
        </footer>
      </main>
    </div>
  );
}
