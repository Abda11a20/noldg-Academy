import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Button,
  EditorialNote,
  EditorialRow,
  Heading,
  Icon,
  SegmentTabs,
  StickyBottomBar,
  Text,
} from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { capabilities } from "@noldg/api/config/capabilities";
import {
  getStudentCheckoutPath,
  getStudentLessonPath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";
import { isPlayStoreApp } from "../../../shared/platform/play-store";
import { formatCairoDateTime } from "../../../shared/time/time";
import type { useAttachmentDownload } from "../hooks/useAttachmentDownload";
import type { usePlaybackSession } from "../hooks/usePlaybackSession";
import { formatAttachmentSize } from "../utils/lesson-grouping";
import { LessonNotices } from "./LessonNotices";
import { LessonPlaybackSection } from "./LessonPlaybackSection";

function MobileAttachmentsTab({
  lesson,
  language,
  download,
}: {
  lesson: StudentLesson;
  language: string;
  download: ReturnType<typeof useAttachmentDownload>;
}) {
  const { t } = useTranslation("learning");
  return (
    <div className="space-y-2">
      {lesson.attachments.length > 0 ? (
        lesson.attachments.map((att) => (
          <EditorialRow
            key={att.id}
            leading={<Icon color="muted" name="file" size="sm" />}
            onClick={() => {
              if (!download.isPending && capabilities.attachmentDownload) {
                download.mutate(att.id);
              }
            }}
            subtitle={formatAttachmentSize(att.size, language)}
            title={att.name}
            trailing={<Icon color="muted" name="download" size="sm" />}
          />
        ))
      ) : (
        <div className="py-4">
          <Text size="sm" tone="muted">
            {t("lesson.noAttachmentsDescription")}
          </Text>
        </div>
      )}
      {download.isError ? (
        <Text role="alert" size="sm" tone="danger">
          {t("lesson.attachmentDownloadError")}
        </Text>
      ) : null}
    </div>
  );
}

function MobileLessonFooter({
  lessonId,
  courseLessons,
  quizUnlocked,
}: {
  lessonId: string;
  courseLessons: readonly StudentLesson[];
  quizUnlocked: boolean;
}) {
  const { t } = useTranslation("learning");
  const currentIdx = courseLessons.findIndex((item) => item.id === lessonId);
  const prevLesson = currentIdx > 0 ? courseLessons[currentIdx - 1] : undefined;
  const nextLesson =
    currentIdx >= 0 && currentIdx < courseLessons.length - 1
      ? courseLessons[currentIdx + 1]
      : undefined;

  const primaryAction = quizUnlocked
    ? { to: `${getStudentLessonPath(lessonId)}/quiz`, label: t("lesson.openQuiz") }
    : nextLesson
      ? { to: getStudentLessonPath(nextLesson.id), label: t("lesson.nextLesson") }
      : { to: ROUTE_PATHS.studentLessons, label: t("lesson.backToLessons") };

  return (
    <StickyBottomBar>
      <div className="flex gap-2.5">
        <Button
          className="flex-1"
          size="lg"
          to={prevLesson ? getStudentLessonPath(prevLesson.id) : ROUTE_PATHS.studentLessons}
          variant="secondary"
        >
          {t("lesson.previousLesson")}
        </Button>
        <Button className="flex-[2]" size="lg" to={primaryAction.to} variant="primary">
          {primaryAction.label}
        </Button>
      </div>
    </StickyBottomBar>
  );
}

/** Mobile & APK Lesson Player view matching `student_3.html` (edge-to-edge video, tabs, account note, sticky footer). */
export function LessonMobileView({
  lesson,
  courseLessons,
  language,
  playback,
  attachmentDownload,
  progress,
  serverThresholdReached,
}: {
  lesson: StudentLesson;
  courseLessons: readonly StudentLesson[];
  language: string;
  playback: ReturnType<typeof usePlaybackSession>;
  attachmentDownload: ReturnType<typeof useAttachmentDownload>;
  progress?: number;
  serverThresholdReached: boolean;
}) {
  const { t } = useTranslation("learning");
  const [activeTab, setActiveTab] = useState("attachments");
  const quizUnlocked = Boolean((lesson.quiz.available || serverThresholdReached) && lesson.quiz.id);

  return (
    <div className="space-y-4 pb-24">
      <LessonPlaybackSection
        edgeToEdge
        lesson={lesson}
        playback={playback}
        {...(typeof progress === "number" ? { progress } : {})}
      />

      <header className="space-y-1 pt-1">
        <Heading className="text-2xl leading-snug" level={1} size="lg">
          {lesson.title}
        </Heading>
        <Text className="text-xs" size="sm" tone="muted">
          {t("lesson.context", { teacher: lesson.teacher.name, course: lesson.course.name })}
        </Text>
      </header>

      <LessonNotices lesson={lesson} />

      <SegmentTabs
        items={[
          { value: "attachments", label: t("lesson.attachments") },
          { value: "about", label: t("lesson.about") },
        ]}
        label={t("lesson.breadcrumbs")}
        onValueChange={setActiveTab}
        value={activeTab}
      />

      {activeTab === "attachments" ? (
        <MobileAttachmentsTab download={attachmentDownload} language={language} lesson={lesson} />
      ) : (
        <div className="space-y-2 py-2">
          <Text className="leading-relaxed" size="sm">
            {lesson.description}
          </Text>
          <Text className="text-xs" size="sm" tone="muted">
            {t("lesson.window", {
              from: formatCairoDateTime(lesson.availableFrom, language),
              to: formatCairoDateTime(lesson.availableUntil, language),
            })}
          </Text>
        </div>
      )}

      <EditorialNote title={t("lesson.accountBoundTitle")}>
        <p>{t("lesson.accountBoundBody")}</p>
      </EditorialNote>

      {!isPlayStoreApp() && lesson.access === "not_owned" && lesson.productId ? (
        <Button fullWidth to={getStudentCheckoutPath(lesson.productId)} variant="secondary">
          {t("lesson.viewProduct")}
        </Button>
      ) : null}

      <MobileLessonFooter
        courseLessons={courseLessons}
        lessonId={lesson.id}
        quizUnlocked={quizUnlocked}
      />
    </div>
  );
}
