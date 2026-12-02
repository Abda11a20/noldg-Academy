import { Chip, SectionHeader, Text } from "@noldg/ui";
import type { TeacherApplication } from "@noldg/api/contracts/admin";
import { useTranslation } from "react-i18next";

interface TeacherApplicationSummaryProps {
  application: TeacherApplication;
}

/** Renders the applicant bio and selected teaching offerings on editorial paper rules. */
export function TeacherApplicationSummary({ application }: TeacherApplicationSummaryProps) {
  const { t } = useTranslation("auth");
  return (
    <section className="space-y-3">
      <SectionHeader title={t("pending.summary")} />
      <Text className="text-sm leading-relaxed">{application.bio}</Text>
      <div className="flex flex-wrap gap-2">
        {application.offerings.map((offering) => (
          <Chip key={`${offering.trackId}-${offering.subjectId}`}>
            {t("pending.offering", {
              track: offering.track?.name ?? offering.trackId,
              subject: offering.subject?.name ?? offering.subjectId,
            })}
          </Chip>
        ))}
      </div>
    </section>
  );
}
