import type { RouteObject } from "react-router";
import { ROUTE_PATHS } from "../shared/navigation/routes";
import { RouteErrorPage } from "../pages/RouteErrorPage";
import { lazyRoute, lazyWithNamespace, RouteHydrateFallback } from "./route-helpers";

/** Lazily discovered teacher portal route subtree (`/teacher/*`). */
export const teacherRouteObject: RouteObject = {
  id: "teacher-root",
  path: ROUTE_PATHS.teacher,
  lazy: lazyWithNamespace("notifications", async () => ({
    Component: (await import("./layouts/TeacherLayout")).TeacherLayout,
  })),
  HydrateFallback: RouteHydrateFallback,
  errorElement: <RouteErrorPage />,
  children: [
    {
      index: true,
      lazy: lazyWithNamespace("dashboards", async () => ({
        Component: (await import("../features/dashboards")).TeacherDashboardPage,
      })),
    },
    lazyRoute(
      "courses",
      lazyWithNamespace("catalog", async () => ({
        Component: (await import("../features/catalog-teacher")).TeacherCoursesPage,
      })),
    ),
    lazyRoute(
      "courses/:courseId",
      lazyWithNamespace(["catalog", "assessments"], async () => ({
        Component: (await import("../features/catalog-teacher")).TeacherCoursePage,
      })),
    ),
    lazyRoute(
      "courses/:courseId/lessons/new",
      lazyWithNamespace(["catalog", "assessments", "questions"], async () => ({
        Component: (await import("../features/catalog-teacher")).LessonEditorPage,
      })),
    ),
    lazyRoute(
      "courses/:courseId/lessons/:lessonId",
      lazyWithNamespace(["catalog", "assessments", "questions"], async () => ({
        Component: (await import("../features/catalog-teacher")).LessonEditorPage,
      })),
    ),
    lazyRoute(
      "questions",
      lazyWithNamespace("questions", async () => ({
        Component: (await import("../features/question-bank")).QuestionBankPage,
      })),
    ),
    lazyRoute(
      "earnings",
      lazyWithNamespace("teacherEarnings", async () => ({
        Component: (await import("../features/teacher-earnings")).TeacherEarningsPage,
      })),
    ),
    lazyRoute(
      "courses/:courseId/assessments/:assessmentId/:action?/:attemptId?",
      lazyWithNamespace("assessments", async () => ({
        Component: (await import("./AssessmentRouteDispatcher")).AssessmentRouteDispatcher,
      })),
    ),
    lazyRoute(
      "students",
      lazyWithNamespace("teacherStudents", async () => ({
        Component: (await import("../features/teacher-students")).TeacherStudentsPage,
      })),
    ),
    lazyRoute(
      "students/:studentId",
      lazyWithNamespace("teacherStudents", async () => ({
        Component: (await import("../features/teacher-students")).TeacherStudentDetailPage,
      })),
    ),
    lazyRoute(
      "notifications",
      lazyWithNamespace("notifications", async () => ({
        Component: (await import("../features/notifications")).NotificationsPage,
      })),
    ),
  ],
};
