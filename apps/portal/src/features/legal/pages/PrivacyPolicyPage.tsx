import { useTranslation } from "react-i18next";
import { Heading, Link, Text } from "@noldg/ui";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { LegalPageShell } from "../components/LegalPageShell";
import { PRIVACY_DOCUMENTS } from "../data/legal-copy";

/** Public Privacy Policy page required by Google Play Store and accessible without login. */
export function PrivacyPolicyPage() {
  const { i18n } = useTranslation();
  const lang = i18n.resolvedLanguage?.startsWith("en") ? "en" : "ar";
  const doc = PRIVACY_DOCUMENTS[lang];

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
      <div className="border-t border-border pt-4">
        <Link className="text-sm font-semibold text-link" to={ROUTE_PATHS.deleteAccount}>
          {lang === "en" ? "Delete Account" : "حذف الحساب"}
        </Link>
      </div>
    </LegalPageShell>
  );
}
