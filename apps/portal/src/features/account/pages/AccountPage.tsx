import { useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { Alert, Container, Heading, Stack, Tabs, Text, type TabItem } from "@noldg/ui";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { DevicesTab } from "../components/DevicesTab";
import { ProfileTab } from "../components/ProfileTab";
import { SecurityTab } from "../components/SecurityTab";

/** Cross-role account settings page with Profile, Security, and (for students) Devices tabs. */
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
        <Stack spacing="sm">
          <Heading level={1}>{t("title")}</Heading>
          <Text tone="muted">{t("subtitle")}</Text>
        </Stack>
        {isStudent && !user.trackId && searchParams.get("trackRequired") === "1" ? (
          <Alert tone="info">{t("trackRequired")}</Alert>
        ) : null}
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
