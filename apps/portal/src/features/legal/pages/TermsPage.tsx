import { useTranslation } from "react-i18next";
import { Heading, Text } from "@noldg/ui";
import { LegalPageShell } from "../components/LegalPageShell";
import { TERMS_DOCUMENTS } from "../data/legal-copy";

/** Public Terms of Service page accessible without authentication. */
export function TermsPage() {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage?.startsWith("en") ? "en" : "ar";
  const doc = TERMS_DOCUMENTS[lang];

  return (
    <LegalPageShell intro={doc.intro} title={doc.title} updatedAt={doc.updatedAt}>
      {doc.sections.map((section) => (
        <section className="space-y-2" key={section.heading}>
          <Heading level={2} size="md">
            {section.heading}
          </Heading>
          {section.body.map((paragraph) => (
            <Text className="leading-relaxed" key={paragraph} size="sm" tone="muted">
              {paragraph}
            </Text>
          ))}
        </section>
      ))}
    </LegalPageShell>
  );
}
