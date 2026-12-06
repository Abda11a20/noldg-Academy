import { useParams, useSearchParams } from "react-router";
import { useTranslation } from "react-i18next";
import { capabilities } from "@noldg/api/config/capabilities";
import { Breadcrumbs, SurfacePanel } from "@noldg/ui";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { useStudentTrack } from "../hooks/useStudentTrack";
import { TeacherCourseTabs } from "../components/TeacherCourseTabs";
import { TeacherDetailMobileView } from "../components/TeacherDetailMobileView";
import { TeacherProfileSummary } from "../components/TeacherProfileSummary";
import { TeacherDetailState } from "../components/TeacherDetailState";
import { TeacherRatingCard } from "../components/TeacherRatingCard";
import { useBrowseTeacher } from "../hooks/useBrowseTeacher";

type TeacherDetail = NonNullable<ReturnType<typeof useBrowseTeacher>["data"]>;

function localizedProfile(teacher: TeacherDetail, arabic: boolean) {
  const name = arabic ? (teacher.nameAr ?? teacher.name) : teacher.name;
  const bio = arabic ? (teacher.bioAr ?? teacher.bio) : teacher.bio;
  return { name, bio };
}

function coursesForTrack(teacher: TeacherDetail, trackId: string | undefined) {
  if (!trackId) return teacher.courses;
  return teacher.courses.filter((course) => course.track.id === trackId);
}

/** Renders separated Desktop and Mobile/APK teacher profile and course preview screens. */
export function TeacherDetailPage() {
  const { teacherId = "" } = useParams();
  const [params] = useSearchParams();
  const { t, i18n } = useTranslation(["browse", "common"]);
  const layoutMode = useLayoutMode();
  const { trackId } = useStudentTrack();
  const result = useBrowseTeacher(teacherId);
  const arabic = i18n.resolvedLanguage?.startsWith("ar") ?? true;
  const listPath = `${ROUTE_PATHS.studentTeachers}${params.size ? `?${params.toString()}` : ""}`;

  if (result.isPending || result.isError)
    return (
      <TeacherDetailState
        pending={result.isPending}
        error={result.isError ? result.error : null}
        onRetry={() => void result.refetch()}
      />
    );

  const teacher = result.data;
  const { name, bio } = localizedProfile(teacher, arabic);
  const courses = coursesForTrack(teacher, trackId);

  if (layoutMode === "mobile") {
    return (
      <TeacherDetailMobileView
        arabic={arabic}
        bio={bio}
        courses={courses}
        coursesEnabled={capabilities.teacherBrowseCourses}
        locale={i18n.language}
        name={name}
        teacher={teacher}
      />
    );
  }

  return (
    <section className="mx-auto flex w-full max-w-6xl flex-col gap-6">
      <Breadcrumbs
        label={t("breadcrumbLabel")}
        items={[
          { label: t("common:navigation.studentHome"), to: ROUTE_PATHS.student },
          { label: t("teachersTitle"), to: listPath },
          { label: name },
        ]}
      />
      <TeacherProfileSummary
        teacher={teacher}
        name={name}
        bio={bio}
        locale={i18n.language}
        language={i18n.language}
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_1fr]">
        <SurfacePanel>
          <TeacherCourseTabs
            courses={courses}
            enabled={capabilities.teacherBrowseCourses}
            arabic={arabic}
            locale={i18n.language}
          />
        </SurfacePanel>
        <div className="space-y-5">
          <SurfacePanel>
            <TeacherRatingCard canRate={teacher.canRate} teacherId={teacher.id} />
          </SurfacePanel>
        </div>
      </div>
    </section>
  );
}
