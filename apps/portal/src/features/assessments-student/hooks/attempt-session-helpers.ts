import type { QueryClient } from "@tanstack/react-query";
import type {
  AttemptAnswer,
  AttemptQuestion,
  StudentAttemptDetail,
} from "@noldg/api/contracts/attempts";
import { AppError } from "@noldg/api/errors";
import type { SaveIndicatorStatus } from "@noldg/ui";
import { ATTEMPT_BACKOFF_MAX_MS } from "../constants";

export interface AttemptSessionData {
  assessmentId: string;
  assessmentTitle: string;
  type: StudentAttemptDetail["type"];
  questions: AttemptQuestion[];
  maxTabLeaves?: number;
}

export interface AttemptSessionSnapshot {
  phase: AttemptSessionPhase;
  saveStatus: AttemptSaveStatus;
  notice: AttemptSessionNotice;
  loadError: unknown;
  session: AttemptSessionData | null;
  answers: Record<string, number | null>;
  flaggedIds: ReadonlySet<string>;
  currentIndex: number;
  tabLeaves: number;
  clock: AttemptClockState | null;
}

export interface ControllerConfig {
  attemptId: string;
  queryClient: QueryClient;
  debounceMs: number;
  initialBackoffMs: number;
  onFinalized: (attemptId: string, notice: AttemptSessionNotice) => void;
}

/** Checks whether the attempt state machine currently accepts edits, saves, or submissions. */
export function isActiveAttemptPhase(phase: AttemptSessionPhase): boolean {
  return phase === "in_progress" || phase === "saving" || phase === "offline";
}

export type AttemptSessionPhase =
  | "loading"
  | "in_progress"
  | "saving"
  | "offline"
  | "submitting"
  | "submitted"
  | "closed"
  | "failed";

export type AttemptSessionNotice =
  | "conflict_reconciled"
  | "tab_leave_recorded"
  | "auto_submitted_tab_leaves"
  | "deadline_submitted"
  | "closed_submitted"
  | null;

export type AttemptTimerAnnouncement = "five_minutes" | "one_minute" | null;

export interface AttemptClockState {
  deadlineAt: string;
  serverNow: string;
  receivedAtMs: number;
}

export type AttemptTerminalCode =
  "DEADLINE_PASSED" | "ATTEMPT_CLOSED" | "ATTEMPT_AUTO_SUBMITTED" | "SEQUENCE_CONFLICT";

export type AttemptSaveStatus = SaveIndicatorStatus;

/** Indexes an answer list by question ID for O(1) in-memory updates. */
export function answersMapFromList(
  answers: readonly AttemptAnswer[],
): Record<string, number | null> {
  const result: Record<string, number | null> = {};
  for (const entry of answers) result[entry.questionId] = entry.selectedIndex;
  return result;
}

/** Extracts dirty question entries in a stable array for ordered autosave calls. */
export function dirtyAnswersBatch(
  dirtyIds: ReadonlySet<string>,
  answers: Readonly<Record<string, number | null>>,
): AttemptAnswer[] {
  const batch: AttemptAnswer[] = [];
  for (const questionId of dirtyIds) {
    batch.push({ questionId, selectedIndex: answers[questionId] ?? null });
  }
  return batch;
}

/** Checks whether server-side reconciliation replaced any local answer selection. */
export function detectReplacedAnswer(
  localAnswers: Readonly<Record<string, number | null>>,
  serverAnswers: readonly AttemptAnswer[],
): boolean {
  return serverAnswers.some(
    (entry) => (localAnswers[entry.questionId] ?? null) !== entry.selectedIndex,
  );
}

/** Identifies server-enforced terminal or conflict codes returned on autosave or submit. */
export function getAttemptErrorCode(error: unknown): AttemptTerminalCode | null {
  if (!(error instanceof AppError)) return null;
  if (
    error.code === "DEADLINE_PASSED" ||
    error.code === "ATTEMPT_CLOSED" ||
    error.code === "ATTEMPT_AUTO_SUBMITTED" ||
    error.code === "SEQUENCE_CONFLICT"
  ) {
    return error.code;
  }
  return null;
}

/** Determines whether a failed autosave should enter exponential retry / offline queueing. */
export function isRetryableSaveError(error: unknown): boolean {
  if (typeof navigator !== "undefined" && navigator.onLine === false) return true;
  if (!(error instanceof AppError)) return true;
  if (error.code === "NETWORK_ERROR" || error.code === "TIMEOUT") return true;
  return error.status === 0 || error.status >= 500;
}

/** Computes bounded exponential backoff delay in milliseconds for retry attempt N (0-based). */
export function computeBackoffMs(retryIndex: number, initialMs: number): number {
  return Math.min(ATTEMPT_BACKOFF_MAX_MS, initialMs * 2 ** retryIndex);
}

/** Maps a terminal server error code to its student-facing localized notice key. */
export function terminalCodeToNotice(
  code: Exclude<AttemptTerminalCode, "SEQUENCE_CONFLICT">,
): Exclude<AttemptSessionNotice, null> {
  if (code === "ATTEMPT_AUTO_SUBMITTED") return "auto_submitted_tab_leaves";
  if (code === "DEADLINE_PASSED") return "deadline_submitted";
  return "closed_submitted";
}
