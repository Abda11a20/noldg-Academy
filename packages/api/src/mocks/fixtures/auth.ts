import type { AuthUser } from "../../contracts/auth";

export const AUTH_SCENARIO_EMAILS = {
  student: "student@example.test",
  teacher: "teacher-pending@example.test",
  approvedTeacher: "teacher-approved@example.test",
  rejectedTeacher: "teacher-rejected@example.test",
  admin: "admin@example.test",
  wrongPassword: "wrong-password@example.test",
  suspended: "suspended@example.test",
  unverified: "unverified@example.test",
  deviceBlocked: "device-blocked@example.test",
  rateLimited: "rate-limited@example.test",
  emailTaken: "email-taken@example.test",
  validationError: "validation-error@example.test",
  phoneTaken: "+201000000000",
  networkFailure: "network-failure@example.test",
  sessionExpired: "expired-session@example.test",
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
  [AUTH_SCENARIO_EMAILS.student]: {
    id: "student-id",
    name: "Mona Ali",
    role: "student",
    status: "active",
    email: AUTH_SCENARIO_EMAILS.student,
    emailVerified: true,
    phone: "+201011112222",
    parentPhone: "+201099998888",
    trackId: "track-secondary-1",
  },
  [AUTH_SCENARIO_EMAILS.teacher]: {
    id: "teacher-id",
    name: "Salma Hassan",
    role: "teacher",
    status: "active",
    email: AUTH_SCENARIO_EMAILS.teacher,
    emailVerified: true,
    phone: "+201022223333",
    bio: "Secondary mathematics teacher with 8 years of experience.",
    applicationStatus: "pending",
  },
  [AUTH_SCENARIO_EMAILS.approvedTeacher]: {
    id: "approved-teacher-id",
    name: "Ahmed Teacher",
    role: "teacher",
    status: "active",
    email: AUTH_SCENARIO_EMAILS.approvedTeacher,
    emailVerified: true,
    phone: "+201033334444",
    bio: "Physics and calculus specialist for secondary grades.",
    applicationStatus: "approved",
  },
  [AUTH_SCENARIO_EMAILS.rejectedTeacher]: {
    id: "rejected-teacher-id",
    name: "Omar Hassan",
    role: "teacher",
    status: "active",
    email: AUTH_SCENARIO_EMAILS.rejectedTeacher,
    emailVerified: true,
    phone: "+201044445555",
    bio: "Arabic literature instructor.",
    applicationStatus: "rejected",
    rejectionReason: "Please add more teaching experience.",
  },
  [AUTH_SCENARIO_EMAILS.admin]: {
    id: "admin-id",
    name: "Admin User",
    role: "admin",
    status: "active",
    email: AUTH_SCENARIO_EMAILS.admin,
    emailVerified: true,
    phone: "+201055556666",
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
