import { useState } from "react";
import { useTranslation } from "react-i18next";
import type { BrowseCourse, BrowseTeacherDetail } from "@noldg/api/contracts/browse";
import {
  Avatar,
  Button,
  EditorialNote,
  EditorialRow,
  EmptyState,
  Heading,
  SectionHeader,
  SegmentTabs,
  StickyBottomBar,
  Text,
} from "@noldg/ui";
import { formatMoney } from "../../../shared/i18n/formatting";
import { getStudentCheckoutPath } from "../../../shared/navigation/routes";
import { isPlayStoreApp } from "../../../shared/platform/play-store";
import { LessonPreviewRow } from "./LessonPreviewRow";
import { TeacherRatingCard } from "./TeacherRatingCard";

function getInitial(name: string): string {
  const cleaned = name.replace(/^(?:أ|د|م)\.\s*/u, "").trim();
  return (cleaned || name).slice(0, 1);
}

function MobileCourseProducts({ course }: { course: BrowseCourse }) {
  const { t } = useTranslation("browse");
  const playStoreMode = isPlayStoreApp();
  return (
    <section>
      <SectionHeader level={3} title={t("mobileCoursesHeading")} />
      {course.products.length > 0 ? (
        course.products.map((product) => {
          const count =
            product.pricing.remainingCount === undefined
              ? t("announcedLessons", { announced: product.pricing.announcedCount })
              : t("productLessons", {
                  announced: product.pricing.announcedCount,
                  remaining: product.pricing.remainingCount,
                });
          return (
            <EditorialRow
              key={product.id}
              subtitle={count}
              title={product.name}
              {...(!playStoreMode && product.pricing.purchasable
                ? { to: getStudentCheckoutPath(product.id) }
                : {})}
              {...(playStoreMode
                ? {}
                : {
                    trailing: (
                      <span className="font-display text-xl font-bold tabular-nums text-foreground">
                        {formatMoney(product.pricing.priceNow)}
                      </span>
                    ),
                  })}
            />
          );
        })
      ) : (
        <div className="py-4">
          <Text size="sm" tone="muted">
            {t("noProductsDescription")}
          </Text>
        </div>
      )}
    </section>
  );
}

function MobileCoursesSection({
  courses,
  coursesEnabled,
  activeCourse,
  arabic,
  locale,
  onSelectCourse,
}: {
  courses: readonly BrowseCourse[];
  coursesEnabled: boolean;
  activeCourse: BrowseCourse | undefined;
  arabic: boolean;
  locale: string;
  onSelectCourse: (id: string) => void;
}) {
  const { t } = useTranslation("browse");
  if (!coursesEnabled) {
    return (
      <EmptyState
        description={t("coursesUnavailableDescription")}
        icon="book"
        title={t("coursesUnavailableTitle")}
      />
    );
  }
  if (courses.length === 0 || !activeCourse) {
    return (
      <EmptyState description={t("noCoursesDescription")} icon="book" title={t("noCoursesTitle")} />
    );
  }
  return (
    <>
      {courses.length > 1 ? (
        <SegmentTabs
          className="-mx-5 px-5"
          items={courses.map((course) => ({
            value: course.id,
            label: arabic ? (course.subject.nameAr ?? course.subject.name) : course.subject.name,
          }))}
          label={t("courseTabsLabel")}
          onValueChange={onSelectCourse}
          value={activeCourse.id}
        />
      ) : null}
      <MobileCourseProducts course={activeCourse} />
      <EditorialNote title={t(isPlayStoreApp() ? "playStoreNoticeTitle" : "mobileBundleNoteTitle")}>
        <p>{t(isPlayStoreApp() ? "playStoreNoticeBody" : "mobileBundleNoteBody")}</p>
      </EditorialNote>
      {activeCourse.lessons.length > 0 ? (
        <section>
          <SectionHeader level={3} title={t("lessonsTitle")} />
          <div>
            {activeCourse.lessons.map((lesson) => (
              <LessonPreviewRow key={lesson.id} lesson={lesson} locale={locale} />
            ))}
          </div>
        </section>
      ) : null}
    </>
  );
}

function buildTeacherMetaLine(
  teacher: BrowseTeacherDetail,
  activeCourse: BrowseCourse | undefined,
  arabic: boolean,
  translate: (key: string, opts: { defaultValue: string }) => string,
): string {
  const subjectLine = teacher.subjects
    .map((subject) =>
      translate(`subjects.${subject.id.replace("subject-", "")}`, {
        defaultValue: arabic ? (subject.nameAr ?? subject.name) : subject.name,
      }),
    )
    .join(" · ");
  return activeCourse?.track.name ? `${subjectLine} · ${activeCourse.track.name}` : subjectLine;
}

/** Mobile & APK Teacher Detail view matching `student_2.html` (`صفحة المدرس`). */
export function TeacherDetailMobileView({
  teacher,
  name,
  bio,
  courses,
  coursesEnabled,
  arabic,
  locale,
}: {
  teacher: BrowseTeacherDetail;
  name: string;
  bio: string;
  courses: readonly BrowseCourse[];
  coursesEnabled: boolean;
  arabic: boolean;
  locale: string;
}) {
  const { t } = useTranslation("browse");
  const [selectedId, setSelectedId] = useState(courses[0]?.id ?? "");
  const activeCourse = courses.find((c) => c.id === selectedId) ?? courses[0];
  const primaryProduct = activeCourse?.products.find((p) => p.pricing.purchasable);
  const metaLine = buildTeacherMetaLine(teacher, activeCourse, arabic, (k, o) => t(k, o));

  return (
    <div className="space-y-4 pb-32">
      <header className="flex items-center gap-3.5 pt-2">
        <Avatar
          initials={getInitial(name)}
          label={t("teacherPhoto", { name })}
          size="lg"
          {...(teacher.photoUrl ? { remoteSrc: teacher.photoUrl } : {})}
        />
        <div className="min-w-0 flex-1">
          <Heading className="text-2xl leading-snug" level={1} size="lg">
            {name}
          </Heading>
          {metaLine ? (
            <Text className="text-xs" size="sm" tone="muted">
              {metaLine}
            </Text>
          ) : null}
        </div>
      </header>

      {bio ? (
        <Text className="leading-relaxed" size="sm" tone="muted">
          {bio}
        </Text>
      ) : null}

      <MobileCoursesSection
        activeCourse={activeCourse}
        arabic={arabic}
        courses={courses}
        coursesEnabled={coursesEnabled}
        locale={locale}
        onSelectCourse={setSelectedId}
      />

      <TeacherRatingCard canRate={teacher.canRate} teacherId={teacher.id} />

      {!isPlayStoreApp() && primaryProduct ? (
        <StickyBottomBar>
          <Button fullWidth size="lg" to={getStudentCheckoutPath(primaryProduct.id)}>
            {t("mobileSubscribeProduct", { product: primaryProduct.name })}
          </Button>
        </StickyBottomBar>
      ) : null}
    </div>
  );
}
