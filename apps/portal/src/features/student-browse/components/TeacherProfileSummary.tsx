import { useTranslation } from "react-i18next";
import type { BrowseTeacherDetail } from "@noldg/api/contracts/browse";
import {
  Avatar,
  Badge,
  Chip,
  EditorialHighlight,
  Heading,
  Stars,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import { formatCairoDateTime } from "../../../shared/time/time";

interface TeacherProfileSummaryProps {
  teacher: BrowseTeacherDetail;
  name: string;
  bio: string;
  locale: string;
  language: string;
}

function getInitial(name: string): string {
  const cleaned = name.replace(/^(?:أ|د|م)\.\s*/u, "").trim();
  return (cleaned || name).slice(0, 1);
}

/** Renders the elevated desktop teacher profile header, ratings, subjects, bio, and server timestamp. */
export function TeacherProfileSummary({
  teacher,
  name,
  bio,
  locale,
  language,
}: TeacherProfileSummaryProps) {
  const { t } = useTranslation("browse");
  return (
    <SurfacePanel className="space-y-4">
      <header className="flex flex-wrap items-center gap-4">
        <Avatar
          initials={getInitial(name)}
          label={t("teacherPhoto", { name })}
          size="lg"
          {...(teacher.photoUrl ? { remoteSrc: teacher.photoUrl } : {})}
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <Heading className="text-3xl" level={1} size="xl">
            <EditorialHighlight>{name}</EditorialHighlight>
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
        {teacher.serverNow ? (
          <Badge size="sm" tone="neutral">
            {t("serverTime", { time: formatCairoDateTime(teacher.serverNow, locale) })}
          </Badge>
        ) : null}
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
    </SurfacePanel>
  );
}
