import { useTranslation } from "react-i18next";
import { Avatar, Badge, Chip, Icon, Link, Stars, Text } from "@noldg/ui";
import type { BrowseTeacher } from "@noldg/api/contracts/browse";
import { formatMoney } from "../../../shared/i18n/formatting";
import { getStudentTeacherPath } from "../../../shared/navigation/routes";

interface TeacherCardProps {
  teacher: BrowseTeacher;
  returnSearch: string;
}

/** Presents one editorial hairline teacher row (avatar photo or monogram fallback, subjects, rating, price). */
export function TeacherCard({ teacher, returnSearch }: TeacherCardProps) {
  const { t, i18n } = useTranslation("browse");
  const arabic = i18n.resolvedLanguage?.startsWith("ar") ?? true;
  const name = arabic ? (teacher.nameAr ?? teacher.name) : teacher.name;

  return (
    <article className="flex items-start gap-4 border-b border-border py-4">
      <Avatar
        initials={name.slice(0, 1)}
        label={t("teacherPhoto", { name })}
        size="md"
        {...(teacher.photoUrl ? { remoteSrc: teacher.photoUrl } : {})}
      />
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <Link
            className="font-display text-base font-bold sm:text-lg text-foreground no-underline hover:text-link"
            to={getStudentTeacherPath(teacher.id, returnSearch)}
          >
            {name}
          </Link>
          {teacher.ratingAverage === null ? (
            <Badge className="hidden sm:inline-flex" size="sm" tone="neutral">
              {t("newTeacher")}
            </Badge>
          ) : (
            <div className="hidden items-center gap-1.5 sm:flex">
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
              {t(`subjects.${subject.id.replace("subject-", "")}`, { defaultValue: subject.name })}
            </Chip>
          ))}
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-0.5">
          {teacher.startingPrice !== null ? (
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
      <Icon className="mt-1 shrink-0" color="muted" name="chevronEnd" size="sm" />
    </article>
  );
}
