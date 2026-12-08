import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  Avatar,
  Container,
  EditorialHighlight,
  Heading,
  Icon,
  Link,
  Stack,
  SurfacePanel,
  Tabs,
  Text,
  type TabItem,
} from "@noldg/ui";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { isPlayStoreApp } from "../../../shared/platform/play-store";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { AccountMobileHub } from "../components/AccountMobileHub";
import { DevicesTab } from "../components/DevicesTab";
import { ProfileTab } from "../components/ProfileTab";
import { SecurityTab } from "../components/SecurityTab";

function AccountShortcuts({ role }: { role: string }) {
  const { t } = useTranslation("common");
  const playStoreMode = isPlayStoreApp();
  const items =
    role === "student"
      ? [
          { to: ROUTE_PATHS.studentResults, label: t("navigation.studentResults") },
          ...(playStoreMode
            ? []
            : [{ to: ROUTE_PATHS.studentPurchases, label: t("navigation.studentPurchases") }]),
        ]
      : role === "teacher"
        ? [
            { to: ROUTE_PATHS.teacherStudents, label: t("navigation.teacherStudents") },
            { to: ROUTE_PATHS.teacherEarnings, label: t("navigation.teacherEarnings") },
          ]
        : [];

  if (items.length === 0) return null;

  return (
    <SurfacePanel className="overflow-hidden" padded={false}>
      <nav aria-label={t("navigation.account")} className="divide-y divide-border">
        {items.map((item) => (
          <Link
            className="flex items-center justify-between gap-3 px-5 py-3.5 font-medium text-foreground no-underline hover:bg-surface-muted/60"
            key={item.to}
            to={item.to}
          >
            <span>{item.label}</span>
            <Icon color="muted" direction="auto" name="chevronEnd" size="sm" />
          </Link>
        ))}
      </nav>
    </SurfacePanel>
  );
}

/** Cross-role account hub with dedicated Mobile App Hub across all roles and elevated Desktop SurfacePanel tabs. */
export function AccountPage() {
  const { t } = useTranslation("account");
  const { user } = useAuthSnapshot();
  const layoutMode = useLayoutMode();
  const [searchParams, setSearchParams] = useSearchParams();
  if (!user) return null;

  const isStudent = user.role === "student";
  const rawTab = searchParams.get("tab");

  if (layoutMode === "mobile") {
    return (
      <AccountMobileHub
        onOpenSection={(nextSection) => {
          const next = new URLSearchParams(searchParams);
          if (nextSection) next.set("tab", nextSection);
          else next.delete("tab");
          setSearchParams(next, { replace: true });
        }}
        requestedTab={rawTab}
        user={user}
      />
    );
  }

  const tabItems: TabItem[] = [
    {
      value: "profile",
      label: t("tabs.profile"),
      content: <ProfileTab key={user.id} user={user} />,
    },
    { value: "security", label: t("tabs.security"), content: <SecurityTab /> },
    ...(isStudent ? [{ value: "devices", label: t("tabs.devices"), content: <DevicesTab /> }] : []),
  ];

  const requestedTab = rawTab ?? "profile";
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
        <SurfacePanel>
          <header className="flex flex-wrap items-center gap-4">
            <Avatar
              initials={user.name.slice(0, 1)}
              label={user.name}
              size="lg"
              {...(user.avatarUrl ? { remoteSrc: user.avatarUrl } : {})}
            />
            <div className="min-w-0 flex-1 space-y-1">
              <Heading className="text-3xl" level={1} size="xl">
                <EditorialHighlight>{t("title")}</EditorialHighlight>
              </Heading>
              <Text size="sm" tone="muted">
                {t("subtitle")}
              </Text>
            </div>
          </header>
        </SurfacePanel>
        <AccountShortcuts role={user.role} />
        <SurfacePanel>
          <Tabs
            items={tabItems}
            label={t("tabsLabel")}
            onValueChange={handleTabChange}
            value={activeTab}
          />
        </SurfacePanel>
        <div className="flex flex-wrap items-center gap-4 px-1 text-xs text-foreground-muted">
          <Link to={ROUTE_PATHS.privacy}>{t("hub.privacyTitle")}</Link>
          <Link to={ROUTE_PATHS.terms}>{t("hub.termsTitle")}</Link>
        </div>
      </Stack>
    </Container>
  );
}
