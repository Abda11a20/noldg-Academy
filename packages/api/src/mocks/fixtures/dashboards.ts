import type {
  AdminDashboard,
  StudentDashboard,
  TeacherDashboard,
  TeacherDashboardPeriod,
} from "../../contracts/dashboards";

export const MOCK_DASHBOARD_NOW = "2026-11-30T10:00:00.000Z";

export const MOCK_STUDENT_DASHBOARD: StudentDashboard = {
  serverNow: MOCK_DASHBOARD_NOW,
  generatedAt: MOCK_DASHBOARD_NOW,
  profile: {
    name: "منى علي",
    track: { id: "track-secondary-1", name: "الأول الثانوي" },
  },
  stats: {
    lessonsWatched: 6,
    lessonsAvailableNow: 9,
    avgQuizPercent: 86,
    avgExamPercent: 82,
    examsTaken: 3,
    examsNotTaken: 1,
  },
  continueWatching: [
    {
      lessonId: "lesson-introduction",
      title: "Introduction to algebra — مقدمة الجبر",
      teacherName: "أ. أحمد حسن",
      watchedPercent: 70,
      windowEnd: "2026-12-20T10:00:00.000Z",
      availability: "available",
    },
  ],
  endingSoon: [
    {
      lessonId: "lesson-introduction",
      title: "مراجعة الجبر السريعة — Quick Algebra Review",
      teacherName: "أ. أحمد حسن",
      watchedPercent: 45,
      windowEnd: "2026-12-01T18:00:00.000Z",
      availability: "ending_soon",
    },
  ],
  openOrders: [
    {
      orderId: "order-awaiting-soon",
      orderNumber: "ORD-2026-00041",
      productName: "Algebra package — باقة الجبر",
      status: "awaiting_payment",
      amount: 500,
      expiresAt: "2026-12-01T14:00:00.000Z",
    },
  ],
  upcomingAssessments: [
    {
      id: "student-exam-open",
      title: "اختبار منتصف الفصل | Midterm Algebra Exam",
      type: "exam",
      windowStart: "2026-11-28T08:00:00.000Z",
      windowEnd: "2027-01-15T20:00:00.000Z",
      availability: "open",
    },
  ],
  recentResults: [
    {
      attemptId: "attempt-student-graded",
      assessmentId: "student-homework-past",
      title: "واجب المعادلات السابق | Previous Algebra Homework",
      type: "homework",
      score: 18,
      total: 20,
      percentage: 90,
      submittedAt: "2026-11-20T09:15:00.000Z",
    },
  ],
  myTeachers: [
    {
      id: "browse-teacher-1",
      name: "Ahmed Hassan — أحمد حسن",
      photoUrl: null,
      newLessonsCount: 2,
    },
    {
      id: "browse-teacher-2",
      name: "Mona Adel — منى عادل",
      photoUrl: "https://res.cloudinary.com/demo/image/upload/v1/sample.jpg",
      newLessonsCount: 1,
    },
  ],
};

export const MOCK_STUDENT_DASHBOARD_EMPTY: StudentDashboard = {
  serverNow: MOCK_DASHBOARD_NOW,
  generatedAt: MOCK_DASHBOARD_NOW,
  profile: {
    name: "New Student",
    track: { id: "track-secondary-1", name: "First Secondary" },
  },
  stats: {
    lessonsWatched: 0,
    lessonsAvailableNow: 0,
    avgQuizPercent: null,
    avgExamPercent: null,
    examsTaken: 0,
    examsNotTaken: 0,
  },
  continueWatching: [],
  endingSoon: [],
  openOrders: [],
  upcomingAssessments: [],
  recentResults: [],
  myTeachers: [],
};

const TEACHER_COURSES = [
  { id: "course-general-secondary-1", title: "Mathematics — الرياضيات (الأول الثانوي)" },
  { id: "course-physics-sec1", title: "Physics — الفيزياء (الأول الثانوي)" },
] as const;

const PERIOD_MULTIPLIERS: Record<TeacherDashboardPeriod, number> = {
  today: 1,
  "7d": 4,
  "30d": 12,
};

const TEACHER_PRESETS = {
  all: {
    baseGross: 1500,
    baseFee: 150,
    studentsCount: 48,
    newStudentsUnit: 2,
    publishedLessons: 12,
    examsCount: 3,
    homeworkCount: 5,
    ratingAverage: 4.7 as number | null,
    ratingCount: 14,
    courseId: "course-general-secondary-1",
    lessonTitle: "Introduction — مقدمة الجبر",
    viewersCount: 34,
    saleStudent: "منى علي",
    saleProduct: "Foundations package — باقة الجبر",
    saleAmount: 500,
    saleFee: 50,
    saleNet: 450,
    thresholdPercent: 82,
    quizAverage: 88,
    submittedCount: 28,
    averagePercent: 84,
  },
  physics: {
    baseGross: 600,
    baseFee: 60,
    studentsCount: 14,
    newStudentsUnit: 1,
    publishedLessons: 4,
    examsCount: 1,
    homeworkCount: 2,
    ratingAverage: null as number | null,
    ratingCount: 2,
    courseId: "course-physics-sec1",
    lessonTitle: "قوانين الحركة — Laws of Motion",
    viewersCount: 11,
    saleStudent: "يوسف كريم",
    saleProduct: "باقة الفيزياء",
    saleAmount: 300,
    saleFee: 30,
    saleNet: 270,
    thresholdPercent: 65,
    quizAverage: 79,
    submittedCount: 9,
    averagePercent: 76,
  },
} as const;

/** Builds deterministic teacher dashboard snapshots across course and period combinations. */
export function buildMockTeacherDashboard(
  courseId: string | null,
  period: TeacherDashboardPeriod,
  generatedAt = MOCK_DASHBOARD_NOW,
): TeacherDashboard {
  const factor = PERIOD_MULTIPLIERS[period];
  const preset = courseId === "course-physics-sec1" ? TEACHER_PRESETS.physics : TEACHER_PRESETS.all;
  const grossSales = preset.baseGross * factor;
  const platformFee = preset.baseFee * factor;
  return {
    serverNow: generatedAt,
    generatedAt,
    period,
    courseId,
    courses: [...TEACHER_COURSES],
    stats: {
      studentsCount: preset.studentsCount,
      newStudents: preset.newStudentsUnit * factor,
      grossSales,
      platformFee,
      netAmount: grossSales - platformFee,
      publishedLessons: preset.publishedLessons,
      examsCount: preset.examsCount,
      homeworkCount: preset.homeworkCount,
      ratingAverage: preset.ratingAverage,
      ratingCount: preset.ratingCount,
    },
    currentLessons: [
      {
        lessonId: "lesson-introduction",
        courseId: preset.courseId,
        title: preset.lessonTitle,
        windowStart: "2026-11-20T10:00:00.000Z",
        windowEnd: "2026-12-20T10:00:00.000Z",
        availability: "available",
        viewersCount: preset.viewersCount,
      },
    ],
    latestSales: [
      {
        orderId: "order-completed-1",
        studentDisplayName: preset.saleStudent,
        productName: preset.saleProduct,
        amount: preset.saleAmount,
        fee: preset.saleFee,
        net: preset.saleNet,
        createdAt: "2026-11-30T08:30:00.000Z",
      },
    ],
    alerts: [
      {
        id: "alert-video-failed",
        type: "video_failed",
        messageKey: "video_failed",
        entityId: "lesson-introduction",
        courseId: preset.courseId,
        title: "Introduction",
      },
      {
        id: "alert-assessment-closing",
        type: "assessment_closing_soon",
        messageKey: "assessment_closing_soon",
        entityId: "assessment-exam-published",
        courseId: "course-general-secondary-1",
        title: "الاختبار الأول | First exam",
      },
    ],
    lessonPerformance: [
      {
        lessonId: "lesson-introduction",
        courseId: preset.courseId,
        title: preset.lessonTitle,
        reachedThresholdPercent: preset.thresholdPercent,
        quizAverage: preset.quizAverage,
      },
    ],
    recentAssessmentResults: [
      {
        assessmentId: "assessment-exam-published",
        courseId: "course-general-secondary-1",
        title: "الاختبار الأول | First exam",
        type: "exam",
        submittedCount: preset.submittedCount,
        averagePercent: preset.averagePercent,
      },
    ],
  };
}

export const MOCK_ADMIN_DASHBOARD: AdminDashboard = {
  serverNow: MOCK_DASHBOARD_NOW,
  generatedAt: MOCK_DASHBOARD_NOW,
  counters: {
    ordersAwaiting: 3,
    oldestAwaitingAgeSeconds: 14_400,
    ordersExpiringSoon: 1,
    teacherApplicationsPending: 2,
    deviceRequestsPending: 2,
  },
  today: {
    registrations: 14,
    ordersCreated: 6,
    ordersApproved: 4,
    ordersRejected: 1,
  },
  averageReviewSeconds: 2_700,
};
