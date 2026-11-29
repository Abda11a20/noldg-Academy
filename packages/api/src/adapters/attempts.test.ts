import { describe, expect, it } from "vitest";
import {
  AttemptQuestionSchema,
  StudentAttemptDetailSchema,
  SubmitAttemptResponseSchema,
} from "../contracts/attempts";
import {
  adaptLegacyAttemptDetail,
  adaptLegacyAutosaveResponse,
  adaptLegacyStartAttempt,
  adaptLegacySubmitResponse,
  toLegacyAutosaveBody,
  toLegacySubmitBody,
} from "./attempts";

const NOW = "2026-11-29T10:00:00.000Z";

const legacyInProgress = {
  id: "att-1",
  assessmentId: "assess-1",
  status: "in_progress",
  lastSequence: 1,
  totalPoints: 2,
  score: null,
  startedAt: "2026-11-29T09:50:00.000Z",
  expiresAt: "2026-11-29T10:50:00.000Z",
  submittedAt: null,
  submissionReason: null,
  assessment: { id: "assess-1", title: "Algebra Exam", type: "exam" },
  answers: [
    {
      assessmentQuestionId: "aq-1",
      question: {
        id: "aq-1",
        position: 0,
        text: "What is 1 + 1?",
        options: ["1", "2"],
      },
      answer: 1,
    },
  ],
};

describe("attempt contracts and legacy adapters", () => {
  it("rejects correctIndex in open questions and rejects hidden scores or reviews", () => {
    expect(
      AttemptQuestionSchema.safeParse({
        id: "aq-1",
        position: 0,
        text: "Question?",
        options: [{ text: "A" }, { text: "B" }],
        correctIndex: 0,
      }).success,
    ).toBe(false);

    expect(
      SubmitAttemptResponseSchema.safeParse({
        id: "att-1",
        status: "submitted",
        submittedAt: NOW,
        submitReason: "manual",
        resultsVisible: false,
        score: 2,
        total: 2,
      }).success,
    ).toBe(false);

    expect(
      StudentAttemptDetailSchema.safeParse({
        id: "att-1",
        assessmentId: "assess-1",
        assessmentTitle: "Exam",
        type: "exam",
        status: "in_progress",
        startedAt: NOW,
        serverNow: NOW,
        lastSequence: 0,
        tabLeaves: 0,
        resultsVisible: false,
        review: [
          {
            question: {
              id: "aq-1",
              position: 0,
              text: "Q?",
              options: [{ text: "A" }, { text: "B" }],
            },
            selectedIndex: 0,
            correctIndex: 1,
          },
        ],
      }).success,
    ).toBe(false);
  });

  it("adapts legacy open and graded attempt payloads cleanly", () => {
    const started = adaptLegacyStartAttempt(legacyInProgress, NOW);
    expect(started.deadlineAt).toBe("2026-11-29T10:50:00.000Z");
    expect(started.questions[0]?.options).toEqual([{ text: "1" }, { text: "2" }]);
    expect(started.answers[0]).toEqual({ questionId: "aq-1", selectedIndex: 1 });

    const openDetail = adaptLegacyAttemptDetail(legacyInProgress, NOW);
    expect(openDetail.resultsVisible).toBe(false);
    expect(openDetail.review).toBeUndefined();
    expect(openDetail.questions?.length).toBe(1);

    const gradedDetail = adaptLegacyAttemptDetail(
      {
        ...legacyInProgress,
        status: "graded",
        score: 2,
        submittedAt: NOW,
        submissionReason: "timeout",
      },
      NOW,
    );
    expect(gradedDetail.resultsVisible).toBe(true);
    expect(gradedDetail.submitReason).toBe("auto");
    expect(gradedDetail.score).toBe(2);
    expect(gradedDetail.total).toBe(2);
    expect(gradedDetail.review).toBeUndefined();
  });

  it("adapts legacy autosave and submit payloads and maps target inputs", () => {
    const saved = adaptLegacyAutosaveResponse(legacyInProgress, NOW);
    expect(saved).toMatchObject({
      lastSequence: 1,
      deadlineAt: "2026-11-29T10:50:00.000Z",
      status: "in_progress",
    });

    const submitted = adaptLegacySubmitResponse(
      {
        ...legacyInProgress,
        status: "submitted",
        submittedAt: NOW,
        submissionReason: "manual",
      },
      NOW,
    );
    expect(submitted).toMatchObject({
      status: "submitted",
      submitReason: "manual",
      resultsVisible: false,
    });

    expect(
      toLegacyAutosaveBody({
        sequence: 2,
        answers: [{ questionId: "aq-1", selectedIndex: 0 }],
        tabLeaves: 1,
      }),
    ).toEqual({
      sequence: 2,
      answers: [{ assessmentQuestionId: "aq-1", answer: 0 }],
    });

    expect(toLegacySubmitBody({})).toEqual({});
    expect(
      toLegacySubmitBody({ sequence: 3, answers: [{ questionId: "aq-1", selectedIndex: null }] }),
    ).toEqual({
      sequence: 3,
      answers: [{ assessmentQuestionId: "aq-1", answer: null }],
    });
  });
});
