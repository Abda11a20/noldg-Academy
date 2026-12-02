import { useTranslation } from "react-i18next";
import type { BrowseCourse } from "@noldg/api/contracts/browse";
import { EmptyState, SectionHeader } from "@noldg/ui";
import { BrowseProductCard } from "./BrowseProductCard";
import { LessonPreviewRow } from "./LessonPreviewRow";

interface TeacherCoursePanelProps {
  course: BrowseCourse;
  locale: string;
}

/** Renders one course's editorial lesson preview ledger and server-priced products. */
export function TeacherCoursePanel({ course, locale }: TeacherCoursePanelProps) {
  const { t } = useTranslation("browse");
  return (
    <div className="flex flex-col gap-8">
      <section aria-label={t("productsTitle")} className="space-y-1">
        <SectionHeader title={t("productsTitle")} />
        {course.products.length > 0 ? (
          <div>
            {course.products.map((product) => (
              <BrowseProductCard key={product.id} product={product} />
            ))}
          </div>
        ) : (
          <EmptyState
            description={t("noProductsDescription")}
            icon="book"
            title={t("noProductsTitle")}
          />
        )}
      </section>
      <section aria-label={t("lessonsTitle")} className="space-y-1">
        <SectionHeader title={t("lessonsTitle")} />
        {course.lessons.length > 0 ? (
          <div>
            {course.lessons.map((lesson) => (
              <LessonPreviewRow key={lesson.id} lesson={lesson} locale={locale} />
            ))}
          </div>
        ) : (
          <EmptyState
            description={t("noLessonsDescription")}
            icon="book"
            title={t("noLessonsTitle")}
          />
        )}
      </section>
    </div>
  );
}
