import type {
  AttemptAnswer,
  AttemptQuestion,
  StudentAssessmentDetail,
} from "../../contracts/attempts";

export interface MockFrozenQuestion extends AttemptQuestion {
  correctIndex: number;
  explanation: string;
}

export interface MockStudentAttemptRecord {
  id: string;
  assessmentId: string;
  assessmentTitle: string;
  type: "exam" | "homework" | "quiz";
  course: { id: string; name: string };
  teacher: { id: string; name: string };
  status: "in_progress" | "submitted" | "graded";
  startedAt: string;
  deadlineAt?: string;
  submittedAt: string | null;
  submitReason: "manual" | "auto" | null;
  lastSequence: number;
  tabLeaves: number;
  maxTabLeaves?: number;
  showResults: "immediate" | "after_close";
  resultsAvailableAt?: string;
  questions: MockFrozenQuestion[];
  answers: AttemptAnswer[];
}

export interface MockStudentAssessmentSeed extends StudentAssessmentDetail {
  questions: MockFrozenQuestion[];
  shortDurationSeconds?: number;
}

export const MOCK_ATTEMPT_SERVER_NOW = "2026-11-29T10:00:00.000Z";
export const MOCK_SHORT_EXAM_SECONDS = 8;

export const MOCK_STUDENT_QUESTIONS: Record<string, MockFrozenQuestion[]> = {
  exam: [
    {
      id: "aq-exam-1",
      position: 0,
      text: "ما قيمة س في المعادلة 2س + 4 = 10؟ | What is x in 2x + 4 = 10?",
      options: [{ text: "2" }, { text: "3" }, { text: "4" }, { text: "5" }],
      correctIndex: 1,
      explanation: "بطرح 4 من الطرفين ثم القسمة على 2 ينتج س = 3.",
    },
    {
      id: "aq-exam-2",
      position: 1,
      text: "Which number is prime? | أي عدد مما يلي أولي؟",
      options: [{ text: "9" }, { text: "15" }, { text: "17" }],
      correctIndex: 2,
      explanation: "17 is divisible only by 1 and itself.",
    },
    {
      id: "aq-exam-3",
      position: 2,
      text: "مساحة مربع طول ضلعه 5 سم تساوي: | Area of a 5 cm square:",
      options: [{ text: "20 سم²" }, { text: "25 سم²" }, { text: "10 سم²" }],
      correctIndex: 1,
      explanation: "مساحة المربع = طول الضلع × نفسه = 25 سم².",
    },
  ],
  homework: [
    {
      id: "aq-hw-1",
      position: 0,
      text: "حل المعادلة س - 7 = 5 | Solve x - 7 = 5",
      options: [{ text: "12" }, { text: "2" }, { text: "-2" }],
      correctIndex: 0,
      explanation: "بإضافة 7 إلى الطرفين ينتج س = 12.",
    },
    {
      id: "aq-hw-2",
      position: 1,
      text: "What is 6 × 7? | ما ناتج 6 × 7؟",
      options: [{ text: "36" }, { text: "42" }, { text: "48" }],
      correctIndex: 1,
      explanation: "6 multiplied by 7 equals 42.",
    },
  ],
  quiz: [
    {
      id: "aq-quiz-1",
      position: 0,
      text: "في العبارة 3س + 2، ما معامل المتغير س؟ | In 3x + 2, what is the coefficient of x?",
      options: [{ text: "2" }, { text: "3" }, { text: "5" }],
      correctIndex: 1,
      explanation: "المعامل هو العدد المضروب في المتغير وهو 3.",
    },
    {
      id: "aq-quiz-2",
      position: 1,
      text: "Simplify 2x + 3x | بسّط 2س + 3س",
      options: [{ text: "5x" }, { text: "6x" }, { text: "5x²" }],
      correctIndex: 0,
      explanation: "Combine like terms: 2x + 3x = 5x.",
    },
  ],
};
