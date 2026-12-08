import { useTranslation } from "react-i18next";
import { Avatar, Badge, Chip, Icon, Link, Stars, SurfacePanel, Text } from "@noldg/ui";
import type { BrowseTeacher } from "@noldg/api/contracts/browse";
import { formatMoney } from "../../../shared/i18n/formatting";
import { getStudentTeacherPath } from "../../../shared/navigation/routes";
import { isPlayStoreApp } from "../../../shared/platform/play-store";

interface TeacherCardProps {
  teacher: BrowseTeacher;
  returnSearch: string;
}

function getInitial(name: string): string {
  const cleaned = name.replace(/^(?:أ|د|م)\.\s*/u, "").trim();
  return (cleaned || name).slice(0, 1);
}

/** Elevated desktop teacher card with avatar/monogram fallback, subjects, rating, and starting price. */
export function TeacherCard({ teacher, returnSearch }: TeacherCardProps) {
  const { t, i18n } = useTranslation("browse");
  const arabic = i18n.resolvedLanguage?.startsWith("ar") ?? true;
  const name = arabic ? (teacher.nameAr ?? teacher.name) : teacher.name;

  return (
    <SurfacePanel className="h-full transition-colors hover:border-border-strong" padded={false}>
      <article className="flex h-full items-start gap-4 p-4">
        <Avatar
          initials={getInitial(name)}
          label={t("teacherPhoto", { name })}
          size="md"
          {...(teacher.photoUrl ? { remoteSrc: teacher.photoUrl } : {})}
        />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <Link
              className="font-display text-lg font-bold text-foreground no-underline hover:text-link"
              to={getStudentTeacherPath(teacher.id, returnSearch)}
            >
              {name}
            </Link>
            {teacher.ratingAverage === null ? (
              <Badge size="sm" tone="neutral">
                {t("newTeacher")}
              </Badge>
            ) : (
              <div className="flex items-center gap-1.5">
                <Stars
                  label={t("ratingLabel", { value: teacher.ratingAverage })}
                  value={teacher.ratingAverage}
                />
                <Text size="sm" tone="muted">
                  {t("ratingCount", { count: teacher.ratingCount })}
                </Text>
              </div>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {teacher.subjects.map((subject) => (
              <Chip key={subject.id}>
                {t(`subjects.${subject.id.replace("subject-", "")}`, {
                  defaultValue: subject.name,
                })}
              </Chip>
            ))}
          </div>
          <div className="flex flex-wrap items-center gap-2 pt-0.5">
            {!isPlayStoreApp() && teacher.startingPrice !== null ? (
              <Badge size="sm" tone="primary">
                {t("startingPrice", { price: formatMoney(teacher.startingPrice) })}
              </Badge>
            ) : null}
            {teacher.hasFreeLessons ? (
              <Badge size="sm" tone="success">
                {t("freeLessons")}
              </Badge>
            ) : null}
          </div>
        </div>
        <Icon
          className="mt-1 shrink-0"
          color="muted"
          direction="auto"
          name="chevronEnd"
          size="sm"
        />
      </article>
    </SurfacePanel>
  );
}
