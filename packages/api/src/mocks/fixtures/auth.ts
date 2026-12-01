import type { AuthUser } from "../../contracts/auth";

export const AUTH_SCENARIO_PHONES = {
  student: "01011112222",
  teacher: "01022223333",
  approvedTeacher: "01033334444",
  rejectedTeacher: "01044445555",
  admin: "01055556666",
  superAdmin: "01099990000",
  wrongPassword: "01000000001",
  suspended: "01000000002",
  deviceBlocked: "01000000003",
  rateLimited: "01000000004",
  phoneTaken: "01000000005",
  validationError: "01000000006",
  networkFailure: "01000000007",
  sessionExpired: "01000000008",
} as const;

export const AUTH_OTP_SCENARIOS = {
  valid: "123456",
  invalid: "000000",
  expired: "111111",
  rateLimited: "222222",
} as const;

export const MOCK_ACCESS_TOKEN = "mock-auth-session-token";
export const MOCK_EXPIRED_ACCESS_TOKEN = "expired-mock-auth-session-token";

export const MOCK_AUTH_USERS: Readonly<Record<string, AuthUser>> = {
  [AUTH_SCENARIO_PHONES.student]: {
    id: "student-id",
    name: "Mona Ali",
    role: "student",
    status: "active",
    phone: AUTH_SCENARIO_PHONES.student,
    emailVerified: true,
    parentPhone: "01099998888",
    trackId: "track-secondary-1",
  },
  [AUTH_SCENARIO_PHONES.teacher]: {
    id: "teacher-id",
    name: "Salma Hassan",
    role: "teacher",
    status: "active",
    phone: AUTH_SCENARIO_PHONES.teacher,
    emailVerified: true,
    bio: "Secondary mathematics teacher with 8 years of experience.",
    applicationStatus: "pending",
  },
  [AUTH_SCENARIO_PHONES.approvedTeacher]: {
    id: "approved-teacher-id",
    name: "Ahmed Teacher",
    role: "teacher",
    status: "active",
    phone: AUTH_SCENARIO_PHONES.approvedTeacher,
    emailVerified: true,
    bio: "Physics and calculus specialist for secondary grades.",
    applicationStatus: "approved",
  },
  [AUTH_SCENARIO_PHONES.rejectedTeacher]: {
    id: "rejected-teacher-id",
    name: "Omar Hassan",
    role: "teacher",
    status: "active",
    phone: AUTH_SCENARIO_PHONES.rejectedTeacher,
    emailVerified: true,
    bio: "Arabic literature instructor.",
    applicationStatus: "rejected",
    rejectionReason: "Please add more teaching experience.",
  },
  [AUTH_SCENARIO_PHONES.admin]: {
    id: "admin-id",
    name: "Admin User",
    role: "admin",
    status: "active",
    phone: AUTH_SCENARIO_PHONES.admin,
    emailVerified: true,
  },
  [AUTH_SCENARIO_PHONES.superAdmin]: {
    id: "super-admin-id",
    name: "Super Admin",
    role: "super_admin",
    status: "active",
    phone: AUTH_SCENARIO_PHONES.superAdmin,
    emailVerified: true,
  },
};

export const MOCK_ACADEMIC_CATALOG = {
  systems: ["general", "languages", "al_azhar", "egyptian_baccalaureate", "american_diploma"],
  tracks: [
    {
      id: "track-secondary-1",
      name: "First Secondary",
      system: "general",
      stage: "secondary",
      grade: 1,
      subjects: [
        { id: "subject-arabic", name: "Arabic" },
        { id: "subject-mathematics", name: "Mathematics" },
      ],
    },
    {
      id: "track-secondary-2",
      name: "Second Secondary",
      system: "general",
      stage: "secondary",
      grade: 2,
      subjects: [{ id: "subject-physics", name: "Physics" }],
    },
    {
      id: "track-secondary-3",
      name: "Third Secondary",
      system: "general",
      stage: "secondary",
      grade: 3,
      subjects: [
        { id: "subject-arabic", name: "Arabic" },
        { id: "subject-physics", name: "Physics" },
      ],
    },
    {
      id: "track-prep-1",
      name: "First Preparatory",
      system: "general",
      stage: "preparatory",
      grade: 1,
      subjects: [
        { id: "subject-arabic", name: "Arabic" },
        { id: "subject-mathematics", name: "Mathematics" },
      ],
    },
    {
      id: "track-prep-2",
      name: "Second Preparatory",
      system: "general",
      stage: "preparatory",
      grade: 2,
      subjects: [
        { id: "subject-arabic", name: "Arabic" },
        { id: "subject-mathematics", name: "Mathematics" },
      ],
    },
    {
      id: "track-prep-3",
      name: "Third Preparatory",
      system: "general",
      stage: "preparatory",
      grade: 3,
      subjects: [
        { id: "subject-arabic", name: "Arabic" },
        { id: "subject-mathematics", name: "Mathematics" },
      ],
    },
    {
      id: "track-languages-prep-1",
      name: "First Preparatory (Languages)",
      system: "languages",
      stage: "preparatory",
      grade: 1,
      subjects: [{ id: "subject-mathematics", name: "Mathematics" }],
    },
    {
      id: "track-languages-secondary-1",
      name: "First Secondary (Languages)",
      system: "languages",
      stage: "secondary",
      grade: 1,
      subjects: [
        { id: "subject-mathematics", name: "Mathematics" },
        { id: "subject-physics", name: "Physics" },
      ],
    },
    {
      id: "track-azhar-prep-1",
      name: "First Preparatory (Al-Azhar)",
      system: "al_azhar",
      stage: "preparatory",
      grade: 1,
      subjects: [{ id: "subject-arabic", name: "Arabic" }],
    },
    {
      id: "track-azhar-secondary-1",
      name: "First Secondary (Al-Azhar)",
      system: "al_azhar",
      stage: "secondary",
      grade: 1,
      subjects: [
        { id: "subject-arabic", name: "Arabic" },
        { id: "subject-mathematics", name: "Mathematics" },
      ],
    },
    {
      id: "track-bacc-secondary-1",
      name: "First Secondary (Egyptian Baccalaureate)",
      system: "egyptian_baccalaureate",
      stage: "secondary",
      grade: 1,
      subjects: [{ id: "subject-mathematics", name: "Mathematics" }],
    },
    {
      id: "track-american-secondary-1",
      name: "Grade 10 (American Diploma)",
      system: "american_diploma",
      stage: "secondary",
      grade: 1,
      subjects: [
        { id: "subject-mathematics", name: "Mathematics" },
        { id: "subject-physics", name: "Physics" },
      ],
    },
  ],
} as const;
