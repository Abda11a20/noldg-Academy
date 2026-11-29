import { useEffect, useRef, type ReactNode } from "react";
import { useNavigate, useParams } from "react-router";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert, Button, ErrorState, Heading, Skeleton, Text } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import { getStudentLesson } from "@noldg/api/endpoints/learning";
import { AppError } from "@noldg/api/errors";
import { getStudentLessonPath } from "../../../shared/navigation/routes";
import { useStartAttempt } from "../hooks/useStudentAssessmentQueries";
import { getStudentAttemptPath } from "../routes";

function isQuizLockedError(error: unknown): boolean {
  return error instanceof AppError && error.code === "QUIZ_NOT_UNLOCKED";
}

function QuizStartError({
  error,
  backButton,
  onRetry,
}: {
  error: unknown;
  backButton: ReactNode;
  onRetry: () => void;
}) {
  const { t } = useTranslation("studentAssessments");
  const { t: tCommon } = useTranslation("common");
  if (isQuizLockedError(error)) {
    return (
      <section className="flex flex-col gap-4">
        <Heading level={1}>{t("quiz.title")}</Heading>
        <Alert action={backButton} title={t("quiz.lockedTitle")} tone="warning">
          {t("quiz.lockedDescription")}
        </Alert>
      </section>
    );
  }
  return (
    <ErrorState
      action={backButton}
      description={t("quiz.loadErrorDescription")}
      onRetry={onRetry}
      retryLabel={tCommon("retry")}
      title={t("quiz.loadErrorTitle")}
    />
  );
}

function QuizNoticeSection({
  heading,
  title,
  description,
  backButton,
}: {
  heading: string;
  title: string;
  description: string;
  backButton: ReactNode;
}) {
  return (
    <section className="flex flex-col gap-4">
      <Heading level={1}>{heading}</Heading>
      <Alert action={backButton} title={title} tone="info">
        {description}
      </Alert>
    </section>
  );
}

function useAutoLaunchQuiz(quizId: string | null) {
  const navigate = useNavigate();
  const startedQuizIdRef = useRef<string | null>(null);
  const startMutation = useStartAttempt();
  const { mutate } = startMutation;

  useEffect(() => {
    if (!quizId || startedQuizIdRef.current === quizId) return;
    startedQuizIdRef.current = quizId;
    mutate(quizId, {
      onSuccess: (attempt) => {
        void navigate(getStudentAttemptPath(attempt.id), { replace: true });
      },
    });
  }, [mutate, navigate, quizId]);

  const retry = () => {
    if (!quizId) return;
    startedQuizIdRef.current = null;
    mutate(quizId, {
      onSuccess: (attempt) => {
        void navigate(getStudentAttemptPath(attempt.id), { replace: true });
      },
    });
  };

  return { startMutation, retry };
}

function useLessonQuizMeta(lessonId: string) {
  const query = useQuery({
    queryKey: ["student-assessments", "lesson-quiz-meta", lessonId],
    queryFn: ({ signal }) => getStudentLesson(lessonId, signal),
    enabled: capabilities.quizUnlockState && Boolean(lessonId),
  });
  const quizId = capabilities.quizUnlockState ? (query.data?.quiz.id ?? null) : null;
  return { query, quizId, isMissingQuiz: !query.isPending && !quizId };
}

/** Launches a lesson quiz through the shared server-owned attempt flow without a countdown timer. */
export function StudentLessonQuizPage() {
  const { lessonId = "" } = useParams();
  const { t } = useTranslation("studentAssessments");
  const { t: tCommon } = useTranslation("common");
  const { query: lessonQuery, quizId, isMissingQuiz } = useLessonQuizMeta(lessonId);
  const { startMutation, retry } = useAutoLaunchQuiz(quizId);

  const backButton = (
    <Button to={getStudentLessonPath(lessonId)} variant="secondary">
      {t("quiz.backToLesson")}
    </Button>
  );

  if (!capabilities.quizUnlockState) {
    return (
      <QuizNoticeSection
        backButton={backButton}
        description={t("quiz.unavailableDescription")}
        heading={t("quiz.title")}
        title={t("quiz.unavailableTitle")}
      />
    );
  }
  if (lessonQuery.isError) {
    return (
      <ErrorState
        action={backButton}
        description={t("quiz.loadErrorDescription")}
        onRetry={() => void lessonQuery.refetch()}
        retryLabel={tCommon("retry")}
        title={t("quiz.loadErrorTitle")}
      />
    );
  }
  if (isMissingQuiz) {
    return (
      <QuizNoticeSection
        backButton={backButton}
        description={t("quiz.noQuizDescription")}
        heading={t("quiz.title")}
        title={t("quiz.noQuizTitle")}
      />
    );
  }
  if (startMutation.isError) {
    return <QuizStartError backButton={backButton} error={startMutation.error} onRetry={retry} />;
  }

  return (
    <section className="flex flex-col gap-4">
      <Heading level={1}>{t("quiz.title")}</Heading>
      <Text tone="muted">{t("quiz.starting")}</Text>
      <Skeleton height="lg" />
    </section>
  );
}
