import { useState } from "react";
import { useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Button, Heading, Text } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import { getMyLessons } from "@noldg/api/endpoints/learning";
import { AppError } from "@noldg/api/errors";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { useAttachmentDownload } from "../hooks/useAttachmentDownload";
import { usePlaybackSession } from "../hooks/usePlaybackSession";
import { useStudentLesson } from "../hooks/useLearningQueries";
import { LessonDesktopView } from "../components/LessonDesktopView";
import { LessonMobileView } from "../components/LessonMobileView";

type LessonErrorKey = "lesson.notFound" | "lesson.unavailable" | "lesson.loadError";

function getLessonErrorKey(error: unknown): LessonErrorKey {
  if (!(error instanceof AppError)) return "lesson.loadError";
  if (error.status === 404) return "lesson.notFound";
  if (error.status === 501) return "lesson.unavailable";
  return "lesson.loadError";
}

function useLessonPlayerState(lessonId: string) {
  const query = useStudentLesson(lessonId);
  const attachmentDownload = useAttachmentDownload(lessonId);
  const [progressState, setProgressState] = useState<{ lessonId: string; value: number } | null>(
    null,
  );
  const [completedLessonId, setCompletedLessonId] = useState<string | null>(null);
  const playback = usePlaybackSession(lessonId, (value) => {
    setProgressState({ lessonId, value: value.watchedPercent });
    if (value.thresholdReached) setCompletedLessonId(lessonId);
  });
  const courseId = query.data?.course.id;
  const siblingQuery = useQuery({
    queryKey: ["student", "course-lessons", courseId],
    queryFn: ({ signal }) => getMyLessons({ page: 1, pageSize: 50, courseId }, signal),
    enabled: Boolean(courseId) && capabilities.myLessonsList,
    retry: false,
  });
  const progress = progressState?.lessonId === lessonId ? progressState.value : undefined;
  return {
    query,
    attachmentDownload,
    playback,
    courseLessons: siblingQuery.data?.items ?? [],
    progress,
    serverThresholdReached: completedLessonId === lessonId,
  };
}

/** Renders separated Desktop and Mobile/APK lesson player pages with protected playback and attachments. */
export function LessonPage() {
  const { lessonId = "" } = useParams();
  const { t, i18n } = useTranslation(["learning", "common"]);
  const layoutMode = useLayoutMode();
  const state = useLessonPlayerState(lessonId);

  if (state.query.isPending) return <Text role="status">{t("myLessons.loading")}</Text>;
  if (state.query.isError) {
    return (
      <section className="flex flex-col gap-4" role="alert">
        <Heading level={1}>{t(getLessonErrorKey(state.query.error))}</Heading>
        <Button to={ROUTE_PATHS.studentLessons} variant="secondary">
          {t("lesson.backToLessons")}
        </Button>
      </section>
    );
  }

  const sharedProps = {
    attachmentDownload: state.attachmentDownload,
    courseLessons: state.courseLessons,
    language: i18n.language,
    lesson: state.query.data,
    playback: state.playback,
    serverThresholdReached: state.serverThresholdReached,
    ...(typeof state.progress === "number" ? { progress: state.progress } : {}),
  };

  return layoutMode === "mobile" ? (
    <LessonMobileView {...sharedProps} />
  ) : (
    <LessonDesktopView {...sharedProps} />
  );
}
