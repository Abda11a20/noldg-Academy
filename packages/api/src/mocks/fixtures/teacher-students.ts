import type {
  MyTeacherRating,
  TeacherGrant,
  TeacherStudentDetail,
} from "../../contracts/teacher-students";

/** Strictly contact-free student records scoped to the mock teacher's own courses. */
export const MOCK_TEACHER_STUDENTS: readonly TeacherStudentDetail[] = [
  {
    id: "student-id",
    displayName: "منى علي — Mona Ali",
    track: { id: "track-secondary-1", name: "الأول الثانوي — First Secondary" },
    activity: "active",
    lastActivityAt: "2026-11-30T08:15:00.000Z",
    courses: [
      {
        courseId: "course-general-secondary-1",
        courseTitle: "Mathematics — الرياضيات (الأول الثانوي)",
        lessonsWatched: 4,
        lessonsAvailable: 6,
        progressPercent: 67,
        quizResults: [
          {
            assessmentId: "quiz-algebra-basics",
            title: "كويز مقدمة الجبر | Intro Quiz",
            score: 9,
            total: 10,
            percentage: 90,
            submittedAt: "2026-11-28T15:00:00.000Z",
          },
        ],
        examResults: [
          {
            assessmentId: "assessment-exam-published",
            title: "الاختبار الأول | First exam",
            score: 42,
            total: 50,
            percentage: 84,
            submittedAt: "2026-11-29T12:00:00.000Z",
          },
        ],
        homeworkResults: [
          {
            assessmentId: "student-homework-past",
            title: "الواجب الأول | Homework 1",
            score: 18,
            total: 20,
            percentage: 90,
            submittedAt: "2026-11-27T18:00:00.000Z",
          },
        ],
      },
    ],
    purchases: [
      {
        orderId: "order-completed-1",
        orderNumber: "ORD-2026-00001",
        productName: "باقة الجبر — Algebra bundle",
        amount: 500,
        status: "completed",
        purchasedAt: "2026-11-20T10:00:00.000Z",
      },
    ],
  },
  {
    id: "student-youssef",
    displayName: "يوسف كريم — Youssef Karim",
    track: { id: "track-secondary-1", name: "الأول الثانوي — First Secondary" },
    activity: "active",
    lastActivityAt: "2026-11-29T19:40:00.000Z",
    courses: [
      {
        courseId: "course-general-secondary-1",
        courseTitle: "Mathematics — الرياضيات (الأول الثانوي)",
        lessonsWatched: 5,
        lessonsAvailable: 6,
        progressPercent: 83,
        quizResults: [],
        examResults: [],
        homeworkResults: [],
      },
      {
        courseId: "course-physics-sec1",
        courseTitle: "Physics — الفيزياء (الأول الثانوي)",
        lessonsWatched: 2,
        lessonsAvailable: 4,
        progressPercent: 50,
        quizResults: [],
        examResults: [],
        homeworkResults: [],
      },
    ],
    purchases: [
      {
        orderId: "order-completed-2",
        orderNumber: "ORD-2026-00008",
        productName: "Foundations package",
        amount: 300,
        status: "completed",
        purchasedAt: "2026-11-18T11:30:00.000Z",
      },
    ],
  },
  {
    id: "student-tarek",
    displayName: "Tarek Samir — طارق سمير",
    track: { id: "track-secondary-2", name: "الثاني الثانوي — Second Secondary" },
    activity: "inactive",
    lastActivityAt: "2026-11-05T14:00:00.000Z",
    courses: [
      {
        courseId: "course-physics-sec1",
        courseTitle: "Physics — الفيزياء (الأول الثانوي)",
        lessonsWatched: 1,
        lessonsAvailable: 4,
        progressPercent: 25,
        quizResults: [],
        examResults: [],
        homeworkResults: [],
      },
    ],
    purchases: [],
  },
];

export const MOCK_TEACHER_OWNED_PRODUCTS: Readonly<
  Record<string, { name: string; courseTitle: string }>
> = {
  "product-introduction": {
    name: "Introduction",
    courseTitle: "Mathematics — الرياضيات (الأول الثانوي)",
  },
  "package-foundations": {
    name: "Foundations package",
    courseTitle: "Mathematics — الرياضيات (الأول الثانوي)",
  },
  "browse-bundle-1": {
    name: "Algebra bundle",
    courseTitle: "Mathematics — الرياضيات (الأول الثانوي)",
  },
};

export const MOCK_INITIAL_TEACHER_GRANTS: Readonly<Record<string, TeacherGrant[]>> = {
  "student-id": [
    {
      id: "grant-initial-1",
      productId: "product-introduction",
      productName: "Introduction",
      courseTitle: "Mathematics — الرياضيات (الأول الثانوي)",
      source: "teacher_grant",
      reason: "منحة تفوق دراسي — Academic excellence",
      grantedAt: "2026-11-22T10:00:00.000Z",
    },
  ],
  "student-youssef": [],
  "student-tarek": [],
};

export const MOCK_INITIAL_MY_RATINGS: Readonly<Record<string, MyTeacherRating>> = {
  "browse-teacher-1": {
    stars: 4,
    updatedAt: "2026-11-26T12:00:00.000Z",
  },
};

/** Mock eligibility map: teacher-3 is explicitly ineligible (no completed order). */
export const MOCK_CAN_RATE_OVERRIDES: Readonly<Record<string, boolean>> = {
  "browse-teacher-1": true,
  "browse-teacher-2": true,
  "browse-teacher-3": false,
};
