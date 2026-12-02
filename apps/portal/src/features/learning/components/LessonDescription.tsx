import { useTranslation } from "react-i18next";
import { SectionHeader, Text } from "@noldg/ui";

/** Renders the lesson's plain-text description on editorial paper rules. */
export function LessonDescription({ description }: { description: string }) {
  const { t } = useTranslation("learning");
  return (
    <section className="space-y-3">
      <SectionHeader title={t("lesson.about")} />
      <Text className="leading-relaxed">{description}</Text>
    </section>
  );
}
