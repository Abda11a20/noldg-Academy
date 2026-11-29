import type { StudentAttemptDetail } from "@noldg/api/contracts/attempts";
import { getStudentAttempt, submitStudentAttempt } from "@noldg/api/endpoints/attempts";
import { ATTEMPT_MAX_RETRY_ATTEMPTS } from "../constants";
import { studentAssessmentQueryKeys } from "../query-keys";
import { executeAutosaveBatch, type AutosaveOutcome } from "./attempt-save-runner";
import {
  answersMapFromList,
  computeBackoffMs,
  detectReplacedAnswer,
  dirtyAnswersBatch,
  getAttemptErrorCode,
  isActiveAttemptPhase,
  terminalCodeToNotice,
  type AttemptSessionNotice,
  type AttemptSessionSnapshot,
  type ControllerConfig,
} from "./attempt-session-helpers";

function isBrowserOffline(): boolean {
  return typeof navigator !== "undefined" && navigator.onLine === false;
}

/** Pure in-memory state machine owning ordered autosave, retry backoff, conflict reconciliation, and submission. */
export class AttemptSessionController {
  private readonly config: ControllerConfig;
  private readonly listeners = new Set<(snapshot: AttemptSessionSnapshot) => void>();
  private readonly dirtyIds = new Set<string>();
  private snapshot: AttemptSessionSnapshot;
  private onFinalized: ControllerConfig["onFinalized"];
  private lastSequence = 0;
  private pendingTabLeave = false;
  private inFlightSave = false;
  private submitting = false;
  private retryCount = 0;
  private disposed = false;
  private debounceTimer: number | undefined;
  private retryTimer: number | undefined;
  private loadController: AbortController | null = null;

  constructor(config: ControllerConfig) {
    this.config = config;
    this.onFinalized = config.onFinalized;
    this.snapshot = {
      phase: "loading",
      saveStatus: "saved",
      notice: null,
      loadError: null,
      session: null,
      answers: {},
      flaggedIds: new Set(),
      currentIndex: 0,
      tabLeaves: 0,
      clock: null,
    };
  }

  setOnFinalized(callback: ControllerConfig["onFinalized"]): void {
    this.onFinalized = callback;
  }

  getSnapshot(): AttemptSessionSnapshot {
    return this.snapshot;
  }

  subscribe(listener: (snapshot: AttemptSessionSnapshot) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private emit(patch: Partial<AttemptSessionSnapshot>): void {
    if (this.disposed) return;
    this.snapshot = { ...this.snapshot, ...patch };
    for (const listener of this.listeners) listener(this.snapshot);
  }

  private clearTimers(): void {
    window.clearTimeout(this.debounceTimer);
    window.clearTimeout(this.retryTimer);
    this.debounceTimer = undefined;
    this.retryTimer = undefined;
  }

  dispose(): void {
    this.disposed = true;
    this.loadController?.abort();
    this.clearTimers();
    this.listeners.clear();
  }

  load(): void {
    this.loadController?.abort();
    const controller = new AbortController();
    this.loadController = controller;
    void getStudentAttempt(this.config.attemptId, controller.signal)
      .then((detail) => {
        if (this.disposed || controller.signal.aborted) return;
        if (detail.status !== "in_progress") {
          this.finalizeAndPurge("submitted", null);
          return;
        }
        this.hydrate(detail);
        this.emit({ phase: "in_progress", saveStatus: "saved", loadError: null });
      })
      .catch((error: unknown) => {
        if (this.disposed || controller.signal.aborted) return;
        this.emit({ phase: "failed", loadError: error });
      });
  }

  private hydrate(detail: StudentAttemptDetail): void {
    this.lastSequence = detail.lastSequence;
    const answers = answersMapFromList(detail.answers ?? []);
    const clock =
      detail.type !== "quiz" && detail.deadlineAt
        ? { deadlineAt: detail.deadlineAt, serverNow: detail.serverNow, receivedAtMs: Date.now() }
        : null;
    this.emit({
      answers,
      tabLeaves: detail.tabLeaves,
      clock,
      session: {
        assessmentId: detail.assessmentId,
        assessmentTitle: detail.assessmentTitle,
        type: detail.type,
        questions: detail.questions ?? [],
        ...(detail.maxTabLeaves === undefined ? {} : { maxTabLeaves: detail.maxTabLeaves }),
      },
    });
  }

  private finalizeAndPurge(nextPhase: "submitted" | "closed", notice: AttemptSessionNotice): void {
    this.clearTimers();
    this.dirtyIds.clear();
    this.pendingTabLeave = false;
    this.config.queryClient.removeQueries({
      queryKey: studentAssessmentQueryKeys.attempt(this.config.attemptId),
    });
    this.emit({ phase: nextPhase, ...(notice ? { notice } : {}) });
    if (!this.disposed) this.onFinalized(this.config.attemptId, notice);
  }

  selectAnswer(questionId: string, selectedIndex: number | null): void {
    if (!isActiveAttemptPhase(this.snapshot.phase)) return;
    this.dirtyIds.add(questionId);
    this.emit({ answers: { ...this.snapshot.answers, [questionId]: selectedIndex } });
    this.scheduleSave();
  }

  toggleFlag(questionId: string): void {
    const next = new Set(this.snapshot.flaggedIds);
    if (next.has(questionId)) next.delete(questionId);
    else next.add(questionId);
    this.emit({ flaggedIds: next });
  }

  setCurrentIndex(index: number): void {
    this.emit({ currentIndex: index });
  }

  recordTabLeave(): void {
    if (!isActiveAttemptPhase(this.snapshot.phase)) return;
    this.pendingTabLeave = true;
    this.emit({ tabLeaves: this.snapshot.tabLeaves + 1, notice: "tab_leave_recorded" });
    this.scheduleSave();
  }

  handleOffline(): void {
    if (!isActiveAttemptPhase(this.snapshot.phase)) return;
    this.clearTimers();
    this.emit({ phase: "offline", saveStatus: "offline" });
  }

  handleOnline(): void {
    if (!isActiveAttemptPhase(this.snapshot.phase)) return;
    this.clearTimers();
    this.retryCount = 0;
    this.emit({ phase: "in_progress" });
    if (this.hasPendingWork()) void this.flushSave(true);
    else this.emit({ saveStatus: "saved" });
  }

  private hasPendingWork(): boolean {
    return this.dirtyIds.size > 0 || this.pendingTabLeave;
  }

  private scheduleSave(): void {
    window.clearTimeout(this.debounceTimer);
    this.debounceTimer = window.setTimeout(() => {
      this.debounceTimer = undefined;
      void this.flushSave();
    }, this.config.debounceMs);
  }

  private canStartSave(): boolean {
    if (this.disposed || this.inFlightSave || this.submitting || !this.hasPendingWork()) {
      return false;
    }
    return isActiveAttemptPhase(this.snapshot.phase);
  }

  async flushSave(ignoreOfflineCheck = false): Promise<void> {
    if (!this.canStartSave()) return;
    if (!ignoreOfflineCheck && isBrowserOffline()) {
      this.emit({ phase: "offline", saveStatus: "offline" });
      return;
    }
    this.inFlightSave = true;
    this.emit({ phase: "saving", saveStatus: "saving" });
    const outcome = await executeAutosaveBatch({
      attemptId: this.config.attemptId,
      sequence: this.lastSequence + 1,
      dirtyIds: new Set(this.dirtyIds),
      answers: this.snapshot.answers,
      tabLeaves: this.snapshot.tabLeaves,
    });
    await this.applyOutcome(outcome);
    this.inFlightSave = false;
    if (!this.disposed && this.hasPendingWork() && this.snapshot.phase === "in_progress") {
      void this.flushSave();
    }
  }

  private async applyOutcome(outcome: AutosaveOutcome): Promise<void> {
    if (this.disposed) return;
    if (outcome.kind === "saved") return this.applySavedOutcome(outcome);
    if (outcome.kind === "conflict") return this.reconcileConflict();
    if (outcome.kind === "closed") return this.finalizeAndPurge("closed", outcome.notice);
    if (outcome.kind === "retry") return this.scheduleRetry();
    this.emit({ phase: "failed" });
  }

  private applySavedOutcome(outcome: Extract<AutosaveOutcome, { kind: "saved" }>): void {
    this.lastSequence = outcome.response.lastSequence;
    for (const [id, sentValue] of outcome.snapshot) {
      if ((this.snapshot.answers[id] ?? null) === sentValue) this.dirtyIds.delete(id);
    }
    if (this.snapshot.tabLeaves === outcome.sentTabLeaves) this.pendingTabLeave = false;
    this.retryCount = 0;
    const nextDeadline =
      this.snapshot.session?.type !== "quiz"
        ? (outcome.response.deadlineAt ?? this.snapshot.clock?.deadlineAt)
        : null;
    const clock = nextDeadline
      ? {
          deadlineAt: nextDeadline,
          serverNow: outcome.response.serverNow,
          receivedAtMs: Date.now(),
        }
      : null;
    this.emit({ phase: "in_progress", saveStatus: "saved", clock });
  }

  private async reconcileConflict(): Promise<void> {
    try {
      const fresh = await getStudentAttempt(this.config.attemptId);
      if (this.disposed) return;
      if (fresh.status !== "in_progress") {
        this.finalizeAndPurge("closed", "closed_submitted");
        return;
      }
      const replaced = detectReplacedAnswer(this.snapshot.answers, fresh.answers ?? []);
      this.dirtyIds.clear();
      this.pendingTabLeave = false;
      this.retryCount = 0;
      this.hydrate(fresh);
      this.emit({
        phase: "in_progress",
        saveStatus: "saved",
        ...(replaced ? { notice: "conflict_reconciled" as const } : {}),
      });
    } catch {
      this.emit({ phase: "failed" });
    }
  }

  private scheduleRetry(): void {
    if (isBrowserOffline() || this.snapshot.phase === "offline") {
      this.emit({ phase: "offline", saveStatus: "offline" });
      return;
    }
    const attemptIndex = this.retryCount;
    this.retryCount += 1;
    if (attemptIndex >= ATTEMPT_MAX_RETRY_ATTEMPTS) {
      this.emit({ phase: "offline", saveStatus: "offline" });
      return;
    }
    this.emit({ saveStatus: "retrying" });
    this.retryTimer = window.setTimeout(
      () => {
        this.retryTimer = undefined;
        void this.flushSave();
      },
      computeBackoffMs(attemptIndex, this.config.initialBackoffMs),
    );
  }

  async submit(isAuto = false): Promise<void> {
    if (this.disposed || this.submitting || !isActiveAttemptPhase(this.snapshot.phase)) return;
    this.submitting = true;
    this.clearTimers();
    this.emit({ phase: "submitting" });
    const dirty = dirtyAnswersBatch(this.dirtyIds, this.snapshot.answers);
    const body = dirty.length ? { sequence: this.lastSequence + 1, answers: dirty } : {};
    try {
      await submitStudentAttempt(this.config.attemptId, body);
      this.finalizeAndPurge("submitted", isAuto ? "deadline_submitted" : null);
    } catch (error) {
      this.handleSubmitError(error);
    }
  }

  private handleSubmitError(error: unknown): void {
    if (this.disposed) return;
    const code = getAttemptErrorCode(error);
    if (code && code !== "SEQUENCE_CONFLICT") {
      this.finalizeAndPurge("closed", terminalCodeToNotice(code));
      return;
    }
    this.submitting = false;
    this.emit({
      phase: "in_progress",
      saveStatus: isBrowserOffline() ? "offline" : "retrying",
    });
  }
}
