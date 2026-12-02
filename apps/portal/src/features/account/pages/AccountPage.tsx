import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Avatar, Button, Container, Heading, Icon, Link, Stack, Tabs, Text, type TabItem } from "@noldg/ui";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLogout } from "../../auth";
import { LanguageSwitcher } from "../../../shared/navigation/LanguageSwitcher";
import { ThemeSwitcher } from "../../../shared/navigation/ThemeSwitcher";
import { DevicesTab } from "../components/DevicesTab";
import { ProfileTab } from "../components/ProfileTab";
import { SecurityTab } from "../components/SecurityTab";

function StudentAccountShortcuts() {
  const { t } = useTranslation("common");
  return (
    <nav
      aria-label={t("navigation.account")}
      className="divide-y divide-border border-y border-border-strong"
    >
      <Link
        className="flex items-center justify-between gap-3 py-3.5 font-medium text-foreground no-underline hover:text-link"
        to={ROUTE_PATHS.studentResults}
      >
        <span>{t("navigation.studentResults")}</span>
        <Icon color="muted" name="chevronEnd" size="sm" />
      </Link>
      <Link
        className="flex items-center justify-between gap-3 py-3.5 font-medium text-foreground no-underline hover:text-link"
        to={ROUTE_PATHS.studentPurchases}
      >
        <span>{t("navigation.studentPurchases")}</span>
        <Icon color="muted" name="chevronEnd" size="sm" />
      </Link>
    </nav>
  );
}

function AccountPreferences() {
  const { t } = useTranslation("common");
  const { t: tAuth } = useTranslation("auth");
  const { signOut, loggingOut } = useLogout();
  return (
    <div className="flex flex-col gap-4 md:hidden">
      <div className="divide-y divide-border border-y border-border-strong">
        <div className="flex items-center justify-between gap-3 py-3">
          <span className="font-medium text-foreground">{t("preferences.appearance")}</span>
          <ThemeSwitcher />
        </div>
        <div className="flex items-center justify-between gap-3 py-3">
          <span className="font-medium text-foreground">{t("preferences.language")}</span>
          <LanguageSwitcher />
        </div>
      </div>
      <Button fullWidth loading={loggingOut} onClick={() => void signOut()} variant="secondary">
        {tAuth("logout")}
      </Button>
    </div>
  );
}

/** Editorial cross-role account hub with identity header, student quick links, and Profile/Security/Devices tabs. */
export function AccountPage() {
  const { t } = useTranslation("account");
  const { user } = useAuthSnapshot();
  const [searchParams, setSearchParams] = useSearchParams();
  if (!user) return null;

  const isStudent = user.role === "student";
  const tabItems: TabItem[] = [
    {
      value: "profile",
      label: t("tabs.profile"),
      content: <ProfileTab key={user.id} user={user} />,
    },
    { value: "security", label: t("tabs.security"), content: <SecurityTab /> },
    ...(isStudent ? [{ value: "devices", label: t("tabs.devices"), content: <DevicesTab /> }] : []),
  ];

  const requestedTab = searchParams.get("tab") ?? "profile";
  const activeTab = tabItems.some((item) => item.value === requestedTab) ? requestedTab : "profile";

  const handleTabChange = (nextTab: string) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "profile") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  return (
    <Container size="md">
      <Stack spacing="lg">
        <header className="flex flex-wrap items-center gap-4 border-b border-border-strong pb-5">
          <Avatar
            initials={user.name.slice(0, 1)}
            label={user.name}
            size="lg"
            {...(user.avatarUrl ? { remoteSrc: user.avatarUrl } : {})}
          />
          <div className="min-w-0 flex-1 space-y-1">
            <Heading className="text-3xl sm:text-4xl" level={1} size="xl">
              {t("title")}
            </Heading>
            <Text size="sm" tone="muted">
              {t("subtitle")}
            </Text>
          </div>
        </header>
        {isStudent ? <StudentAccountShortcuts /> : null}
        <AccountPreferences />
        <Tabs
          items={tabItems}
          label={t("tabsLabel")}
          onValueChange={handleTabChange}
          value={activeTab}
        />
      </Stack>
    </Container>
  );
}
