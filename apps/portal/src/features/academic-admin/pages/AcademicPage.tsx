import { useTranslation } from "react-i18next";
import { Container, EditorialHighlight, Heading, Tabs, Text } from "@noldg/ui";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { TracksPanel } from "../components/TracksPanel";
import { SubjectsPanel } from "../components/SubjectsPanel";
import { TrackSubjectsPanel } from "../components/TrackSubjectsPanel";

/** Composes separated Desktop and Mobile academic tracks, subjects, and track-subject management tabs. */
export function AcademicPage() {
  const { t } = useTranslation("admin");
  const isMobile = useLayoutMode() === "mobile";
  return (
    <Container size="lg">
      <div className="space-y-6">
        <header className="space-y-1.5">
          <Heading className={isMobile ? "text-2xl" : "text-3xl"} level={1} size="xl">
            {isMobile ? (
              t("academic.title")
            ) : (
              <EditorialHighlight>{t("academic.title")}</EditorialHighlight>
            )}
          </Heading>
          <Text size="sm" tone="muted">
            {t("academic.description")}
          </Text>
        </header>
        <Tabs
          items={[
            { value: "tracks", label: t("academic.tabs.tracks"), content: <TracksPanel /> },
            { value: "subjects", label: t("academic.tabs.subjects"), content: <SubjectsPanel /> },
            {
              value: "mapping",
              label: t("academic.tabs.mapping"),
              content: <TrackSubjectsPanel />,
            },
          ]}
          label={t("academic.title")}
        />
      </div>
    </Container>
  );
}
