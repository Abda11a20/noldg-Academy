/** Query keys for the teacher students feature (list, detail, grants, and product options). */
export const TEACHER_STUDENTS_QUERY_KEYS = {
  all: ["teacher-students"] as const,
  list: (query: unknown) => ["teacher-students", "list", query] as const,
  courseOptions: ["teacher-students", "course-options"] as const,
  detail: (studentId: string) => ["teacher-students", "detail", studentId] as const,
  grants: (studentId: string) => ["teacher-students", "grants", studentId] as const,
  products: ["teacher-students", "products"] as const,
};
