import { capabilities } from "@noldg/api/config/capabilities";
import type { AutosaveAnswersResponse } from "@noldg/api/contracts/attempts";
import { saveAttemptAnswers } from "@noldg/api/endpoints/attempts";
import {
  dirtyAnswersBatch,
  getAttemptErrorCode,
  isRetryableSaveError,
  terminalCodeToNotice,
  type AttemptSessionNotice,
} from "./attempt-session-helpers";

export type AutosaveOutcome =
  | {
      kind: "saved";
      response: AutosaveAnswersResponse;
      snapshot: Map<string, number | null>;
      sentTabLeaves: number;
    }
  | { kind: "conflict" }
  | { kind: "closed"; notice: Exclude<AttemptSessionNotice, null> }
  | { kind: "retry" }
  | { kind: "failed" };

/** Sends one ordered autosave batch and classifies server conflict, terminal closure, or network retry. */
export async function executeAutosaveBatch(options: {
  attemptId: string;
  sequence: number;
  dirtyIds: ReadonlySet<string>;
  answers: Readonly<Record<string, number | null>>;
  tabLeaves: number;
}): Promise<AutosaveOutcome> {
  const batch = dirtyAnswersBatch(options.dirtyIds, options.answers);
  const snapshot = new Map(batch.map((entry) => [entry.questionId, entry.selectedIndex]));
  try {
    const response = await saveAttemptAnswers(options.attemptId, {
      sequence: options.sequence,
      answers: batch,
      ...(capabilities.attemptTabLeaves ? { tabLeaves: options.tabLeaves } : {}),
    });
    return { kind: "saved", response, snapshot, sentTabLeaves: options.tabLeaves };
  } catch (error) {
    const code = getAttemptErrorCode(error);
    if (code === "SEQUENCE_CONFLICT") return { kind: "conflict" };
    if (code) return { kind: "closed", notice: terminalCodeToNotice(code) };
    if (isRetryableSaveError(error)) return { kind: "retry" };
    return { kind: "failed" };
  }
}
