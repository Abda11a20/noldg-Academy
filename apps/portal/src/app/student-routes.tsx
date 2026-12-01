import type { RouteObject } from "react-router";
import { ROUTE_PATHS } from "../shared/navigation/routes";
import { RouteErrorPage } from "../pages/RouteErrorPage";
import { lazyRoute, lazyWithNamespace, RouteHydrateFallback } from "./route-helpers";

/** Lazily discovered student portal route subtree (`/student/*`). */
export const studentRouteObject: RouteObject = {
  id: "student-root",
  path: ROUTE_PATHS.student,
  lazy: lazyWithNamespace("notifications", async () => ({
    Component: (await import("./layouts/StudentLayout")).StudentLayout,
  })),
  HydrateFallback: RouteHydrateFallback,
  errorElement: <RouteErrorPage />,
  children: [
    {
      index: true,
      lazy: lazyWithNamespace("dashboards", async () => ({
        Component: (await import("../features/dashboards")).StudentDashboardPage,
      })),
    },
    lazyRoute(
      "teachers",
      lazyWithNamespace("browse", async () => ({
        Component: (await import("../features/student-browse")).TeachersPage,
      })),
    ),
    lazyRoute(
      "teachers/:teacherId",
      lazyWithNamespace("browse", async () => ({
        Component: (await import("../features/student-browse")).TeacherDetailPage,
      })),
    ),
    lazyRoute(
      "lessons",
      lazyWithNamespace("learning", async () => ({
        Component: (await import("../features/learning")).MyLessonsPage,
      })),
    ),
    lazyRoute(
      "lessons/:lessonId",
      lazyWithNamespace("learning", async () => ({
        Component: (await import("../features/learning")).LessonPage,
      })),
    ),
    lazyRoute(
      "lessons/:lessonId/quiz",
      lazyWithNamespace(["learning", "studentAssessments"], async () => ({
        Component: (await import("./StudentAssessmentRouteDispatcher"))
          .StudentAssessmentRouteDispatcher,
      })),
    ),
    lazyRoute(
      "assessments/:assessmentId?",
      lazyWithNamespace("studentAssessments", async () => ({
        Component: (await import("./StudentAssessmentRouteDispatcher"))
          .StudentAssessmentRouteDispatcher,
      })),
    ),
    lazyRoute(
      "attempts/:attemptId/:view?",
      lazyWithNamespace("studentAssessments", async () => ({
        Component: (await import("./StudentAssessmentRouteDispatcher"))
          .StudentAssessmentRouteDispatcher,
      })),
    ),
    lazyRoute(
      "results",
      lazyWithNamespace("studentAssessments", async () => ({
        Component: (await import("./StudentAssessmentRouteDispatcher"))
          .StudentAssessmentRouteDispatcher,
      })),
    ),
    lazyRoute(
      "checkout/:productId",
      lazyWithNamespace("orders", async () => ({
        Component: (await import("../features/orders")).CheckoutPage,
      })),
    ),
    lazyRoute(
      "purchases",
      lazyWithNamespace("orders", async () => ({
        Component: (await import("../features/orders")).PurchasesPage,
      })),
    ),
    lazyRoute(
      "purchases/:orderId",
      lazyWithNamespace("orders", async () => ({
        Component: (await import("../features/orders")).OrderDetailPage,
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
