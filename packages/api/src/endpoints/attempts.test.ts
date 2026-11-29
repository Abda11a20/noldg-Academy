import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "../errors/app-error";
import {
  getStudentAssessment,
  getStudentAttempt,
  listMyAttempts,
  listStudentAssessments,
  saveAttemptAnswers,
  startStudentAttempt,
  submitStudentAttempt,
} from "./attempts";

afterEach(() => {
  vi.useRealTimers();
});

async function expectErrorCode(promise: Promise<unknown>, expectedCode: string): Promise<void> {
  try {
    await promise;
    throw new Error(`Expected AppError ${expectedCode}`);
  } catch (error) {
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe(expectedCode);
  }
}

describe("student assessment and attempt endpoints in mock mode", () => {
  it("lists filtered student assessments and loads intro detail", async () => {
    const open = await listStudentAssessments({ page: 1, pageSize: 20, status: "open" });
    expect(open.items.some((item) => item.id === "student-exam-open")).toBe(true);
    expect(open.items.every((item) => item.type !== "quiz")).toBe(true);

    const homeworkOnly = await listStudentAssessments({
      page: 1,
      pageSize: 20,
      type: "homework",
      courseId: "course-general-secondary-1",
      search: "Linear",
    });
    expect(homeworkOnly.items.map((item) => item.id)).toEqual(["student-homework-open"]);

    const closed = await listStudentAssessments({ page: 1, pageSize: 20, status: "closed" });
    expect(closed.items[0]).toMatchObject({
      id: "student-exam-closed-never-taken",
      attemptsUsed: 0,
    });

    const detail = await getStudentAssessment("student-exam-open");
    expect(detail.canStart).toBe(true);
    expect(detail.questionCount).toBe(3);
  });

  it("starts, resumes, autosaves idempotently, rejects conflicts, and submits exam with hidden results", async () => {
    const started = await startStudentAttempt("student-exam-open");
    expect(started.questions).toHaveLength(3);
    expect("correctIndex" in started.questions[0]!).toBe(false);

    const resumed = await startStudentAttempt("student-exam-open");
    expect(resumed.id).toBe(started.id);

    const saved = await saveAttemptAnswers(started.id, {
      sequence: 1,
      answers: [{ questionId: started.questions[0]!.id, selectedIndex: 1 }],
      tabLeaves: 1,
    });
    expect(saved.lastSequence).toBe(1);

    const duplicate = await saveAttemptAnswers(started.id, {
      sequence: 1,
      answers: [{ questionId: started.questions[0]!.id, selectedIndex: 0 }],
    });
    expect(duplicate.lastSequence).toBe(1);

    await expectErrorCode(
      saveAttemptAnswers(started.id, {
        sequence: 5,
        answers: [{ questionId: started.questions[0]!.id, selectedIndex: 2 }],
      }),
      "SEQUENCE_CONFLICT",
    );

    const submitted = await submitStudentAttempt(started.id, {
      sequence: 2,
      answers: [{ questionId: started.questions[1]!.id, selectedIndex: 2 }],
    });
    expect(submitted.resultsVisible).toBe(false);
    expect(submitted.score).toBeUndefined();

    const submittedAgain = await submitStudentAttempt(started.id);
    expect(submittedAgain.id).toBe(submitted.id);

    await expectErrorCode(
      saveAttemptAnswers(started.id, {
        sequence: 3,
        answers: [{ questionId: started.questions[0]!.id, selectedIndex: 0 }],
      }),
      "ATTEMPT_CLOSED",
    );

    const hiddenDetail = await getStudentAttempt(started.id);
    expect(hiddenDetail.resultsVisible).toBe(false);
    expect(hiddenDetail.review).toBeUndefined();
    expect(hiddenDetail.score).toBeUndefined();
  });

  it("reveals immediate review for homework and enforces tab-leave auto-submit and deadline expiry", async () => {
    const hw = await startStudentAttempt("student-homework-open");
    const submitted = await submitStudentAttempt(hw.id, {
      sequence: 1,
      answers: [
        { questionId: hw.questions[0]!.id, selectedIndex: 0 },
        { questionId: hw.questions[1]!.id, selectedIndex: 1 },
      ],
    });
    expect(submitted.resultsVisible).toBe(true);
    expect(submitted.score).toBe(2);
    expect(submitted.total).toBe(2);

    const detail = await getStudentAttempt(hw.id);
    expect(detail.review).toHaveLength(2);
    expect(detail.review?.[0]?.correctIndex).toBe(0);

    const autoAttempt = await startStudentAttempt("student-exam-resumable");
    await expectErrorCode(
      saveAttemptAnswers(autoAttempt.id, {
        sequence: 2,
        answers: [{ questionId: autoAttempt.questions[0]!.id, selectedIndex: 1 }],
        tabLeaves: 2,
      }),
      "ATTEMPT_AUTO_SUBMITTED",
    );

    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-11-29T10:00:00.000Z"));
    const shortAttempt = await startStudentAttempt("student-exam-short");
    vi.advanceTimersByTime(10_000);
    await expectErrorCode(
      saveAttemptAnswers(shortAttempt.id, {
        sequence: 1,
        answers: [{ questionId: shortAttempt.questions[0]!.id, selectedIndex: 0 }],
      }),
      "DEADLINE_PASSED",
    );
  });

  it("enforces start eligibility errors and lists my finalized attempts", async () => {
    await expectErrorCode(startStudentAttempt("student-exam-upcoming"), "ASSESSMENT_NOT_OPEN");
    await expectErrorCode(
      startStudentAttempt("student-exam-not-targeted"),
      "ASSESSMENT_NOT_TARGETED",
    );
    await expectErrorCode(
      startStudentAttempt("student-exam-limit-reached"),
      "ATTEMPT_LIMIT_REACHED",
    );
    await expectErrorCode(startStudentAttempt("quiz-locked-lesson"), "QUIZ_NOT_UNLOCKED");

    const quiz = await startStudentAttempt("quiz-algebra-basics");
    expect(quiz.deadlineAt).toBeUndefined();

    const myAttempts = await listMyAttempts({ page: 1, pageSize: 20, type: "homework" });
    expect(myAttempts.items.some((item) => item.id === "attempt-student-graded")).toBe(true);
    expect(myAttempts.items[0]?.score).toBe(2);
  });
});
