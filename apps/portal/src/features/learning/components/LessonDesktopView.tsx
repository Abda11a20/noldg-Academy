import { useTranslation } from "react-i18next";
import {
  Badge,
  Breadcrumbs,
  Button,
  EditorialHighlight,
  Heading,
  Icon,
  SurfacePanel,
  Text,
} from "@noldg/ui";
import type { StudentLesson } from "@noldg/api/contracts/learning";
import { capabilities } from "@noldg/api/config/capabilities";
import { formatNumber } from "../../../shared/i18n/formatting";
import {
  getStudentCheckoutPath,
  getStudentLessonPath,
  ROUTE_PATHS,
} from "../../../shared/navigation/routes";
import { isPlayStoreApp } from "../../../shared/platform/play-store";
import { formatCairoDateTime } from "../../../shared/time/time";
import type { useAttachmentDownload } from "../hooks/useAttachmentDownload";
import type { usePlaybackSession } from "../hooks/usePlaybackSession";
import { LessonAttachments } from "./LessonAttachments";
import { LessonDesktopSidebar } from "./LessonDesktopSidebar";
import { LessonNotices } from "./LessonNotices";
import { LessonPlaybackSection } from "./LessonPlaybackSection";

function availabilityTone(availability: StudentLesson["availability"]) {
  if (availability === "available") return "warning" as const;
  if (availability === "upcoming") return "info" as const;
  return "neutral" as const;
}

function DesktopQuizBanner({
  lesson,
  quizUnlocked,
}: {
  lesson: StudentLesson;
  quizUnlocked: boolean;
}) {
  const { t } = useTranslation("learning");
  if (!lesson.quiz.id) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface-muted/50 p-4">
      <div className="flex min-w-0 flex-1 items-center gap-3">
        <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
          <Icon name={quizUnlocked ? "clipboardCheck" : "lock"} size="sm" />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-bold text-foreground">
            {quizUnlocked ? t("lesson.quizReady") : t("lesson.quizCardTitle")}
          </p>
          <p className="text-xs text-foreground-muted">
            {quizUnlocked ? t("lesson.quizReadyBody") : t("lesson.quizLockedBody")}
          </p>
        </div>
      </div>
      {quizUnlocked ? (
        <Button size="sm" to={`${getStudentLessonPath(lesson.id)}/quiz`} variant="primary">
          {t("lesson.openQuiz")}
        </Button>
      ) : null}
    </div>
  );
}

/** Desktop Lesson Player layout matching `تصميمات المنصه/حساب الطالب/نسخه الديسكتوب/photo_2026-12-06_11-13-14.jpg`. */
export function LessonDesktopView({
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
  const watchedPercent = typeof progress === "number" ? progress : lesson.progress.watchedPercent;
  const firstAttachment = lesson.attachments[0];
  const quizUnlocked = Boolean((lesson.quiz.available || serverThresholdReached) && lesson.quiz.id);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-6">
      <header className="space-y-3">
        <Breadcrumbs
          label={t("lesson.breadcrumbs")}
          items={[
            { label: t("myLessons.title"), to: ROUTE_PATHS.studentLessons },
            { label: lesson.course.name, to: ROUTE_PATHS.studentLessons },
            { label: lesson.title },
          ]}
        />
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-1.5">
            <Heading className="text-3xl" level={1} size="xl">
              <EditorialHighlight>{lesson.title}</EditorialHighlight>
            </Heading>
            <div className="flex flex-wrap items-center gap-2 text-xs text-foreground-muted">
              <span>
                {`${t("lesson.context", { teacher: lesson.teacher.name, course: lesson.course.name })} · ${t("lesson.watchedLabel", { percent: formatNumber(watchedPercent) })}`}
              </span>
              <Badge size="sm" tone={availabilityTone(lesson.availability)}>
                {t(`availability.${lesson.availability}`)}
              </Badge>
            </div>
          </div>
          {firstAttachment && capabilities.attachmentDownload ? (
            <Button
              className="rounded-xl shadow-none"
              disabled={attachmentDownload.isPending}
              onClick={() => attachmentDownload.mutate(firstAttachment.id)}
              size="sm"
              variant="secondary"
            >
              <Icon name="download" size="sm" />
              <span>{t("lesson.handoutCta")}</span>
            </Button>
          ) : null}
        </div>
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[1.65fr_1fr]">
        <div className="space-y-5">
          <LessonNotices lesson={lesson} />
          <LessonPlaybackSection
            lesson={lesson}
            playback={playback}
            {...(typeof progress === "number" ? { progress } : {})}
          />

          <SurfacePanel className="space-y-5">
            <div className="space-y-2">
              <Heading level={2} size="md">
                {t("lesson.about")}
              </Heading>
              <Text className="leading-relaxed" size="sm" tone="muted">
                {lesson.description}
              </Text>
              <Text className="text-xs" size="sm" tone="muted">
                {t("lesson.window", {
                  from: formatCairoDateTime(lesson.availableFrom, language),
                  to: formatCairoDateTime(lesson.availableUntil, language),
                })}
              </Text>
            </div>

            <div className="border-t border-border pt-4">
              <LessonAttachments download={attachmentDownload} lesson={lesson} />
            </div>

            <DesktopQuizBanner lesson={lesson} quizUnlocked={quizUnlocked} />

            {!isPlayStoreApp() && lesson.access === "not_owned" && lesson.productId ? (
              <Button to={getStudentCheckoutPath(lesson.productId)} variant="secondary">
                {t("lesson.viewProduct")}
              </Button>
            ) : null}
          </SurfacePanel>
        </div>

        <LessonDesktopSidebar courseLessons={courseLessons} currentLesson={lesson} />
      </div>
    </div>
  );
}
