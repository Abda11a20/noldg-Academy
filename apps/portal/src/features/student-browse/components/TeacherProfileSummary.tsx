import { useTranslation } from "react-i18next";
import type { BrowseTeacherDetail } from "@noldg/api/contracts/browse";
import { Avatar, Badge, Chip, Heading, Stars, Text } from "@noldg/ui";
import { formatCairoDateTime } from "../../../shared/time/time";

interface TeacherProfileSummaryProps {
  teacher: BrowseTeacherDetail;
  name: string;
  bio: string;
  locale: string;
  language: string;
}

/** Renders the editorial teacher profile header, ratings, subjects, bio, and server timestamp. */
export function TeacherProfileSummary({
  teacher,
  name,
  bio,
  locale,
  language,
}: TeacherProfileSummaryProps) {
  const { t } = useTranslation("browse");
  return (
    <div className="space-y-4 border-b border-border-strong pb-6">
      <header className="flex flex-wrap items-center gap-4">
        <Avatar
          initials={name.slice(0, 1)}
          label={t("teacherPhoto", { name })}
          size="lg"
          {...(teacher.photoUrl ? { remoteSrc: teacher.photoUrl } : {})}
        />
        <div className="space-y-1">
          <Heading className="text-3xl sm:text-4xl" level={1} size="xl">
            {name}
          </Heading>
          {teacher.ratingAverage !== null ? (
            <div className="flex items-center gap-2">
              <Stars
                label={t("ratingLabel", { value: teacher.ratingAverage })}
                value={teacher.ratingAverage}
              />
              <Text size="sm" tone="muted">
                {t("ratingCount", { count: teacher.ratingCount })}
              </Text>
            </div>
          ) : (
            <Badge size="sm" tone="neutral">
              {t("newTeacher")}
            </Badge>
          )}
        </div>
      </header>
      <div className="flex flex-wrap gap-2">
        {teacher.subjects.map((subject) => (
          <Chip key={subject.id}>
            {t(`subjects.${subject.id.replace("subject-", "")}`, {
              defaultValue: language.startsWith("ar")
                ? (subject.nameAr ?? subject.name)
                : subject.name,
            })}
          </Chip>
        ))}
      </div>
      <Text className="max-w-3xl leading-relaxed" tone="muted">
        {bio}
      </Text>
      {teacher.serverNow ? (
        <Badge size="sm" tone="neutral">
          {t("serverTime", { time: formatCairoDateTime(teacher.serverNow, locale) })}
        </Badge>
      ) : null}
    </div>
  );
}
