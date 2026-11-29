import { useCallback, useEffect, useMemo, useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { ATTEMPT_AUTOSAVE_DEBOUNCE_MS, ATTEMPT_BACKOFF_INITIAL_MS } from "../constants";
import {
  isActiveAttemptPhase,
  type AttemptSessionNotice,
  type AttemptSessionSnapshot,
} from "./attempt-session-helpers";
import { AttemptSessionController } from "./attempt-session-controller";
import { useAttemptListeners } from "./useAttemptListeners";
import { useAttemptTimer } from "./useAttemptTimer";

export interface UseAttemptSessionOptions {
  attemptId: string;
  onFinalized: (attemptId: string, notice: AttemptSessionNotice) => void;
  debounceMs?: number;
  initialBackoffMs?: number;
}

const noopFinalize = () => undefined;

/** React adapter around AttemptSessionController providing reactive state, timers, and DOM listeners.
 * @param options Attempt identifier, finalization callback, and optional debounce/backoff overrides.
 */
export function useAttemptSession({
  attemptId,
  onFinalized,
  debounceMs = ATTEMPT_AUTOSAVE_DEBOUNCE_MS,
  initialBackoffMs = ATTEMPT_BACKOFF_INITIAL_MS,
}: UseAttemptSessionOptions) {
  const queryClient = useQueryClient();

  const controller = useMemo(
    () =>
      new AttemptSessionController({
        attemptId,
        queryClient,
        debounceMs,
        initialBackoffMs,
        onFinalized: noopFinalize,
      }),
    [attemptId, debounceMs, initialBackoffMs, queryClient],
  );

  useEffect(() => {
    controller.setOnFinalized(onFinalized);
  }, [controller, onFinalized]);

  const [snapshot, setSnapshot] = useState<AttemptSessionSnapshot>(() => controller.getSnapshot());

  useEffect(() => {
    const unsubscribe = controller.subscribe(setSnapshot);
    controller.load();
    return () => {
      unsubscribe();
      controller.dispose();
    };
  }, [controller]);

  const isActiveCheck = useCallback(
    () => isActiveAttemptPhase(controller.getSnapshot().phase),
    [controller],
  );
  const onOffline = useCallback(() => controller.handleOffline(), [controller]);
  const onOnline = useCallback(() => controller.handleOnline(), [controller]);
  const onTabLeave = useCallback(() => controller.recordTabLeave(), [controller]);
  const onZero = useCallback(() => void controller.submit(true), [controller]);

  useAttemptListeners({ isActive: isActiveCheck, onOffline, onOnline, onTabLeave });
  const timer = useAttemptTimer({
    clock: snapshot.clock,
    active: isActiveAttemptPhase(snapshot.phase),
    onZero,
  });

  const unansweredIndices = useMemo(
    () =>
      (snapshot.session?.questions ?? []).flatMap((question, index) =>
        snapshot.answers[question.id] === null || snapshot.answers[question.id] === undefined
          ? [index]
          : [],
      ),
    [snapshot.answers, snapshot.session?.questions],
  );

  return {
    ...snapshot,
    ...timer,
    unansweredIndices,
    isActive: isActiveAttemptPhase(snapshot.phase),
    setCurrentIndex: useCallback(
      (index: number) => controller.setCurrentIndex(index),
      [controller],
    ),
    selectAnswer: useCallback(
      (questionId: string, selectedIndex: number | null) =>
        controller.selectAnswer(questionId, selectedIndex),
      [controller],
    ),
    toggleFlag: useCallback(
      (questionId: string) => controller.toggleFlag(questionId),
      [controller],
    ),
    submit: useCallback(() => void controller.submit(false), [controller]),
    retrySave: useCallback(() => void controller.flushSave(), [controller]),
  };
}
