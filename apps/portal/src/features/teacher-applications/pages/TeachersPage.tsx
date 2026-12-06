import { useSearchParams } from "react-router";
import { Container, EditorialHighlight, Heading, Tabs, Text } from "@noldg/ui";
import { useTranslation } from "react-i18next";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { ApplicationsPanel } from "../components/ApplicationsPanel";
import { TeacherAccountsPanel } from "../components/TeacherAccountsPanel";

const VALID_TABS = new Set(["applications", "active", "suspended"]);

/** Composes separated Desktop and Mobile teacher applications, active teachers, and suspended teachers tabs. */
export function TeachersPage() {
  const { t } = useTranslation("admin");
  const isMobile = useLayoutMode() === "mobile";
  const [searchParams, setSearchParams] = useSearchParams();
  const rawTab = searchParams.get("tab") ?? "applications";
  const activeTab = VALID_TABS.has(rawTab) ? rawTab : "applications";

  const handleTabChange = (nextTab: string) => {
    const next = new URLSearchParams(searchParams);
    if (nextTab === "applications") next.delete("tab");
    else next.set("tab", nextTab);
    setSearchParams(next, { replace: true });
  };

  return (
    <Container size="lg">
      <div className="space-y-6">
        <header className="space-y-1.5">
          <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
            {isMobile ? (
              t("teachers.title")
            ) : (
              <EditorialHighlight>{t("teachers.title")}</EditorialHighlight>
            )}
          </Heading>
          <Text size="sm" tone="muted">
            {t("teachers.description")}
          </Text>
        </header>
        <Tabs
          items={[
            {
              value: "applications",
              label: t("teachers.tabs.applications"),
              content: <ApplicationsPanel />,
            },
            {
              value: "active",
              label: t("teachers.tabs.active"),
              content: <TeacherAccountsPanel status="active" />,
            },
            {
              value: "suspended",
              label: t("teachers.tabs.suspended"),
              content: <TeacherAccountsPanel status="suspended" />,
            },
          ]}
          label={t("teachers.title")}
          onValueChange={handleTabChange}
          value={activeTab}
        />
      </div>
    </Container>
  );
}
