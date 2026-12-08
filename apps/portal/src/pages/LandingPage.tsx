import { Navigate } from "react-router";
import { useTranslation } from "react-i18next";
import {
  Button,
  EditorialHighlight,
  Heading,
  Link,
  Logo,
  SectionHeader,
  Text,
} from "@noldg/ui/shell";
import { useAuthSnapshot } from "../shared/auth/auth-store";
import { authDestinationForUser } from "../features/auth";
import { ROUTE_PATHS } from "../shared/navigation/routes";

const VALUE_PILLARS = [
  {
    numeralKey: "welcome.pillars.oneNumeral",
    titleKey: "welcome.pillars.oneTitle",
    bodyKey: "welcome.pillars.oneBody",
  },
  {
    numeralKey: "welcome.pillars.twoNumeral",
    titleKey: "welcome.pillars.twoTitle",
    bodyKey: "welcome.pillars.twoBody",
  },
  {
    numeralKey: "welcome.pillars.threeNumeral",
    titleKey: "welcome.pillars.threeTitle",
    bodyKey: "welcome.pillars.threeBody",
  },
] as const;

const TRACK_ROWS = [
  {
    numeralKey: "welcome.tracks.oneNumeral",
    titleKey: "welcome.tracks.oneTitle",
    metaKey: "welcome.tracks.oneMeta",
  },
  {
    numeralKey: "welcome.tracks.twoNumeral",
    titleKey: "welcome.tracks.twoTitle",
    metaKey: "welcome.tracks.twoMeta",
  },
  {
    numeralKey: "welcome.tracks.threeNumeral",
    titleKey: "welcome.tracks.threeTitle",
    metaKey: "welcome.tracks.threeMeta",
  },
  {
    numeralKey: "welcome.tracks.fourNumeral",
    titleKey: "welcome.tracks.fourTitle",
    metaKey: "welcome.tracks.fourMeta",
  },
] as const;

/** Lightweight editorial web landing page (bypassed directly to /login inside the Android APK). */
export function LandingPage() {
  const { t, i18n } = useTranslation("auth");
  const auth = useAuthSnapshot();
  const deleteAccountLabel = i18n.resolvedLanguage?.startsWith("en")
    ? "Delete Account"
    : "حذف الحساب";

  if (auth.status === "authenticated" && auth.user) {
    return <Navigate replace to={authDestinationForUser(auth.user)} />;
  }

  return (
    <div className="mx-auto flex w-full max-w-5xl flex-col gap-12 py-4 sm:py-10">
      <section className="flex flex-col gap-6 border-b border-border-strong pb-10">
        <p className="text-sm text-foreground-muted">{t("welcome.kicker")}</p>
        <Heading className="text-4xl leading-tight sm:text-6xl" level={1} size="xl">
          {t("welcome.headlineLead")}
          <br />
          <EditorialHighlight>{t("welcome.headlineHighlight")}</EditorialHighlight>
        </Heading>
        <Text className="max-w-2xl text-base sm:text-lg" tone="muted">
          {t("welcome.subtitle")}
        </Text>
        <div className="flex flex-wrap items-center gap-4 pt-2">
          <Button size="lg" to={ROUTE_PATHS.login}>
            {t("welcome.loginCta")}
          </Button>
          <Button size="lg" to={ROUTE_PATHS.register} variant="secondary">
            {t("welcome.registerCta")}
          </Button>
        </div>
      </section>

      <section className="grid gap-px border-y border-border-strong bg-border sm:grid-cols-3">
        {VALUE_PILLARS.map((pillar) => (
          <div className="bg-background px-5 py-6" key={pillar.numeralKey}>
            <p className="font-display text-4xl font-bold leading-none text-foreground">
              {t(pillar.numeralKey)}
            </p>
            <Heading className="mt-3" level={2} size="sm">
              {t(pillar.titleKey)}
            </Heading>
            <Text className="mt-1.5 text-sm" tone="muted">
              {t(pillar.bodyKey)}
            </Text>
          </div>
        ))}
      </section>

      <section className="space-y-4">
        <SectionHeader subtitle={t("welcome.tracksSubtitle")} title={t("welcome.tracksTitle")} />
        <div className="grid gap-x-12 sm:grid-cols-2">
          {TRACK_ROWS.map((row) => (
            <div
              className="flex items-baseline gap-4 border-b border-border py-4"
              key={row.numeralKey}
            >
              <span className="font-display text-sm font-bold text-foreground-muted">
                {t(row.numeralKey)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-display text-xl font-bold text-foreground">{t(row.titleKey)}</p>
                <p className="text-sm text-foreground-muted">{t(row.metaKey)}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-sm bg-primary px-6 py-8 text-primary-foreground sm:px-10 sm:py-10">
        <div className="flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-center">
          <div className="space-y-2">
            <Heading className="text-primary-foreground" level={2} size="lg">
              {t("welcome.teacherBandTitle")}
            </Heading>
            <p className="max-w-xl text-sm text-primary-foreground/85 sm:text-base">
              {t("welcome.teacherBandBody")}
            </p>
          </div>
          <Button
            className="border-primary-foreground text-primary-foreground hover:bg-primary-foreground/10"
            to={ROUTE_PATHS.teacherRegister}
            variant="secondary"
          >
            {t("welcome.teacherBandCta")}
          </Button>
        </div>
      </section>

      <footer className="flex flex-wrap items-center gap-6 border-t border-border-strong pt-6 text-sm text-foreground-muted">
        <Logo alt={t("brandAlt")} className="h-6" />
        <Link to={ROUTE_PATHS.login}>{t("welcome.loginCta")}</Link>
        <Link to={ROUTE_PATHS.studentRegister}>{t("register.student")}</Link>
        <Link to={ROUTE_PATHS.teacherRegister}>{t("register.teacher")}</Link>
        <Link to={ROUTE_PATHS.privacy}>{t("login.privacy")}</Link>
        <Link to={ROUTE_PATHS.terms}>{t("login.terms")}</Link>
        <Link to={ROUTE_PATHS.deleteAccount}>{deleteAccountLabel}</Link>
        <span className="ms-auto">{t("welcome.copyright")}</span>
      </footer>
    </div>
  );
}
