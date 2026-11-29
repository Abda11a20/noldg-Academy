import { useCallback, useMemo, useRef, useState } from "react";
import { useBlocker, useNavigate, useParams } from "react-router";
import { useTranslation } from "react-i18next";
import {
  Button,
  Card,
  CardBody,
  ErrorState,
  Heading,
  QuestionPalette,
  Skeleton,
  type QuestionPaletteItem,
} from "@noldg/ui";
import { AppError } from "@noldg/api/errors";
import { isForbiddenError } from "../../../shared/errors/isForbiddenError";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useAttemptSession } from "../hooks/useAttemptSession";
import type { AttemptSessionNotice } from "../hooks/attempt-session-helpers";
import { getStudentAttemptResultPath } from "../routes";
import { AttemptDialogs } from "../components/AttemptDialogs";
import { AttemptHeaderBar } from "../components/AttemptHeaderBar";
import { AttemptNotices } from "../components/AttemptNotices";
import { AttemptQuestionCard } from "../components/AttemptQuestionCard";

function AttemptLoadFailure({ error }: { error: unknown }) {
  const { t } = useTranslation("studentAssessments");
  const backButton = (
    <Button to={ROUTE_PATHS.studentAssessments} variant="secondary">
      {t("intro.backToList")}
    </Button>
  );
  if (isForbiddenError(error)) {
    return (
      <ErrorState
        action={backButton}
        description={t("attempt.forbiddenDescription")}
        title={t("attempt.forbiddenTitle")}
      />
    );
  }
  if (error instanceof AppError && error.status === 404) {
    return (
      <ErrorState
        action={backButton}
        description={t("attempt.notFoundDescription")}
        title={t("attempt.notFoundTitle")}
      />
    );
  }
  return (
    <ErrorState
      action={backButton}
      description={t("attempt.loadErrorDescription")}
      title={t("attempt.loadErrorTitle")}
    />
  );
}

/** Renders the active student attempt screen with ordered autosave, server timer, palette, and leave guard. */
export function StudentAttemptPage() {
  const { attemptId = "" } = useParams();
  const navigate = useNavigate();
  const { t } = useTranslation("studentAssessments");
  const isFinalizingRef = useRef(false);
  const [paletteOpen, setPaletteOpen] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);

  const handleFinalized = useCallback(
    (finalizedId: string, notice: AttemptSessionNotice) => {
      isFinalizingRef.current = true;
      void navigate(getStudentAttemptResultPath(finalizedId), {
        replace: true,
        state: { notice },
      });
    },
    [navigate],
  );

  const session = useAttemptSession({ attemptId, onFinalized: handleFinalized });

  const blocker = useBlocker(
    ({ currentLocation, nextLocation }) =>
      !isFinalizingRef.current &&
      session.isActive &&
      currentLocation.pathname !== nextLocation.pathname,
  );

  const questions = useMemo(() => session.session?.questions ?? [], [session.session?.questions]);
  const currentQuestion = questions[session.currentIndex];
  const answeredCount = questions.length - session.unansweredIndices.length;

  const paletteItems = useMemo<QuestionPaletteItem[]>(
    () =>
      questions.map((question, index) => ({
        id: question.id,
        index,
        answered:
          session.answers[question.id] !== null && session.answers[question.id] !== undefined,
        current: index === session.currentIndex,
        flagged: session.flaggedIds.has(question.id),
      })),
    [questions, session.answers, session.currentIndex, session.flaggedIds],
  );

  const paletteItemLabel = useCallback(
    (item: QuestionPaletteItem) => {
      const number = item.index + 1;
      if (item.current) return t("attempt.paletteItemCurrent", { number });
      if (item.flagged) return t("attempt.paletteItemFlagged", { number });
      if (item.answered) return t("attempt.paletteItemAnswered", { number });
      return t("attempt.paletteItem", { number });
    },
    [t],
  );

  if (session.phase === "loading") return <Skeleton height="lg" />;
  if (session.phase === "failed" || !session.session || !currentQuestion) {
    return <AttemptLoadFailure error={session.loadError} />;
  }

  return (
    <section className="flex flex-col gap-5">
      <AttemptHeaderBar
        answeredCount={answeredCount}
        hasTimer={session.hasTimer}
        onOpenMobilePalette={() => setPaletteOpen(true)}
        remainingSeconds={session.remainingSeconds}
        saveStatus={session.saveStatus}
        timerAnnouncement={session.timerAnnouncement}
        title={session.session.assessmentTitle}
        totalQuestions={questions.length}
        unansweredCount={session.unansweredIndices.length}
      />

      <AttemptNotices
        {...(session.session.maxTabLeaves === undefined
          ? {}
          : { maxTabLeaves: session.session.maxTabLeaves })}
        notice={session.notice}
        onRetrySave={session.retrySave}
        phase={session.phase}
        tabLeaves={session.tabLeaves}
      />

      <div className="grid grid-cols-1 gap-5 md:grid-cols-[1fr_18rem]">
        <AttemptQuestionCard
          disabled={session.phase === "submitting"}
          flagged={session.flaggedIds.has(currentQuestion.id)}
          onNext={() =>
            session.setCurrentIndex(Math.min(questions.length - 1, session.currentIndex + 1))
          }
          onOpenSubmit={() => setSubmitOpen(true)}
          onPrevious={() => session.setCurrentIndex(Math.max(0, session.currentIndex - 1))}
          onSelect={(optionIndex) => session.selectAnswer(currentQuestion.id, optionIndex)}
          onToggleFlag={() => session.toggleFlag(currentQuestion.id)}
          question={currentQuestion}
          questionIndex={session.currentIndex}
          selectedIndex={session.answers[currentQuestion.id] ?? null}
          totalQuestions={questions.length}
        />

        <aside className="hidden md:block">
          <Card>
            <CardBody className="flex flex-col gap-4">
              <Heading level={2}>{t("attempt.paletteLabel")}</Heading>
              <QuestionPalette
                itemLabel={paletteItemLabel}
                items={paletteItems}
                label={t("attempt.paletteLabel")}
                onSelect={session.setCurrentIndex}
              />
              <Button
                disabled={session.phase === "submitting"}
                loading={session.phase === "submitting"}
                onClick={() => setSubmitOpen(true)}
                variant="primary"
              >
                {session.phase === "submitting" ? t("attempt.submitting") : t("attempt.submit")}
              </Button>
            </CardBody>
          </Card>
        </aside>
      </div>

      <AttemptDialogs
        leaveOpen={blocker.state === "blocked"}
        onCancelLeave={() => blocker.reset?.()}
        onConfirmLeave={() => blocker.proceed?.()}
        onConfirmSubmit={session.submit}
        onPaletteOpenChange={setPaletteOpen}
        onSelectQuestion={session.setCurrentIndex}
        onSubmitOpenChange={setSubmitOpen}
        paletteItemLabel={paletteItemLabel}
        paletteItems={paletteItems}
        paletteOpen={paletteOpen}
        submitOpen={submitOpen}
        unansweredIndices={session.unansweredIndices}
      />
    </section>
  );
}
