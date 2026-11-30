import { createBrowserRouter, redirect, type RouteObject } from "react-router";
import { ROUTE_PATHS } from "../shared/navigation/routes";
import { RouteErrorPage } from "../pages/RouteErrorPage";
import type { RouteNamespace } from "../shared/i18n/load-route-namespace";

function lazyWithNamespace(
  namespace: RouteNamespace | readonly RouteNamespace[],
  loadComponent: () => Promise<Pick<RouteObject, "Component">>,
) {
  return async () => {
    await (await import("../shared/i18n/load-route-namespace")).loadRouteNamespace(namespace);
    return loadComponent();
  };
}

function RouteHydrateFallback() {
  return <div className="min-h-screen bg-surface" aria-busy="true" />;
}

function lazyRoute(path: string, lazy: NonNullable<RouteObject["lazy"]>): RouteObject {
  return { path, lazy, HydrateFallback: RouteHydrateFallback, errorElement: <RouteErrorPage /> };
}

const routes: RouteObject[] = [
  {
    path: "/",
    lazy: async () => ({ Component: (await import("./layouts/AuthLayout")).AuthLayout }),
    HydrateFallback: RouteHydrateFallback,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, loader: () => redirect(ROUTE_PATHS.login) },
      lazyRoute("login", async () => ({
        Component: (await import("../features/auth/pages/LoginPage")).LoginPage,
      })),
      lazyRoute("register", async () => ({
        Component: (await import("../features/auth/pages/RegisterChoicePage")).RegisterChoicePage,
      })),
      lazyRoute("register/student", async () => ({
        Component: (await import("../features/auth/pages/StudentRegistrationPage"))
          .StudentRegistrationPage,
      })),
      lazyRoute("register/teacher", async () => ({
        Component: (await import("../features/auth/pages/TeacherRegistrationPage"))
          .TeacherRegistrationPage,
      })),
      lazyRoute("verify-email", async () => ({
        Component: (await import("../features/auth/pages/VerifyEmailPage")).VerifyEmailPage,
      })),
      lazyRoute("forgot-password", async () => ({
        Component: (await import("../features/auth/pages/ForgotPasswordPage")).ForgotPasswordPage,
      })),
      lazyRoute("reset-password", async () => ({
        Component: (await import("../features/auth/pages/ResetPasswordPage")).ResetPasswordPage,
      })),
      lazyRoute("device-blocked", async () => ({
        Component: (await import("../features/auth/pages/DeviceBlockedPage")).DeviceBlockedPage,
      })),
      lazyRoute("teacher/pending", async () => ({
        Component: (await import("../features/auth/pages/TeacherPendingPage")).TeacherPendingPage,
      })),
      lazyRoute("account-suspended", async () => ({
        Component: (await import("../features/auth/pages/AccountSuspendedPage"))
          .AccountSuspendedPage,
      })),
    ],
  },
  {
    path: ROUTE_PATHS.student,
    lazy: lazyWithNamespace("notifications", async () => ({
      Component: (await import("./layouts/StudentLayout")).StudentLayout,
    })),
    HydrateFallback: RouteHydrateFallback,
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        lazy: lazyWithNamespace("browse", async () => ({
          Component: (await import("../features/student-browse")).StudentHomePage,
        })),
      },
      {
        path: "teachers",
        lazy: lazyWithNamespace("browse", async () => ({
          Component: (await import("../features/student-browse")).TeachersPage,
        })),
        errorElement: <RouteErrorPage />,
      },
      {
        path: "teachers/:teacherId",
        lazy: lazyWithNamespace("browse", async () => ({
          Component: (await import("../features/student-browse")).TeacherDetailPage,
        })),
        errorElement: <RouteErrorPage />,
      },
      {
        path: "lessons",
        lazy: lazyWithNamespace("learning", async () => ({
          Component: (await import("../features/learning")).MyLessonsPage,
        })),
        errorElement: <RouteErrorPage />,
      },
      {
        path: "lessons/:lessonId",
        lazy: lazyWithNamespace("learning", async () => ({
          Component: (await import("../features/learning")).LessonPage,
        })),
        errorElement: <RouteErrorPage />,
      },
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
      {
        path: "checkout/:productId",
        lazy: lazyWithNamespace("orders", async () => ({
          Component: (await import("../features/orders")).CheckoutPage,
        })),
        errorElement: <RouteErrorPage />,
      },
      {
        path: "purchases",
        lazy: lazyWithNamespace("orders", async () => ({
          Component: (await import("../features/orders")).PurchasesPage,
        })),
        errorElement: <RouteErrorPage />,
      },
      {
        path: "purchases/:orderId",
        lazy: lazyWithNamespace("orders", async () => ({
          Component: (await import("../features/orders")).OrderDetailPage,
        })),
        errorElement: <RouteErrorPage />,
      },
      lazyRoute(
        "notifications",
        lazyWithNamespace("notifications", async () => ({
          Component: (await import("../features/notifications")).NotificationsPage,
        })),
      ),
    ],
  },
  {
    path: ROUTE_PATHS.teacher,
    lazy: lazyWithNamespace("notifications", async () => ({
      Component: (await import("./layouts/TeacherLayout")).TeacherLayout,
    })),
    HydrateFallback: RouteHydrateFallback,
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        lazy: lazyWithNamespace("catalog", async () => ({
          Component: (await import("../features/catalog-teacher")).TeacherCoursesPage,
        })),
      },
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
        "courses/:courseId/assessments/:assessmentId/:action?/:attemptId?",
        lazyWithNamespace("assessments", async () => ({
          Component: (await import("./AssessmentRouteDispatcher")).AssessmentRouteDispatcher,
        })),
      ),
      lazyRoute(
        "notifications",
        lazyWithNamespace("notifications", async () => ({
          Component: (await import("../features/notifications")).NotificationsPage,
        })),
      ),
    ],
  },
  {
    path: ROUTE_PATHS.admin,
    lazy: lazyWithNamespace("notifications", async () => ({
      Component: (await import("./layouts/AdminLayout")).AdminLayout,
    })),
    HydrateFallback: RouteHydrateFallback,
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        lazy: async () => ({
          Component: (await import("../features/auth/pages/RoleLandingPage")).RoleLandingPage,
        }),
      },
      lazyRoute(
        "academic",
        lazyWithNamespace("admin", async () => ({
          Component: (await import("../features/academic-admin")).AcademicPage,
        })),
      ),
      lazyRoute(
        "teachers",
        lazyWithNamespace("admin", async () => ({
          Component: (await import("../features/teacher-applications")).TeachersPage,
        })),
      ),
      lazyRoute(
        "teachers/applications/:applicationId",
        lazyWithNamespace("admin", async () => ({
          Component: (await import("../features/teacher-applications")).ApplicationDetailPage,
        })),
      ),
      lazyRoute(
        "orders",
        lazyWithNamespace("orders", async () => ({
          Component: (await import("../features/orders")).AdminOrdersPage,
        })),
      ),
      lazyRoute(
        "orders/new",
        lazyWithNamespace("orders", async () => ({
          Component: (await import("../features/orders")).ManualOrderPage,
        })),
      ),
      lazyRoute(
        "orders/:orderId",
        lazyWithNamespace("orders", async () => ({
          Component: (await import("../features/orders")).AdminOrderDetailPage,
        })),
      ),
      lazyRoute(
        "notifications",
        lazyWithNamespace("notifications", async () => ({
          Component: (await import("../features/notifications")).NotificationsPage,
        })),
      ),
    ],
  },
  {
    path: ROUTE_PATHS.notFound,
    lazy: async () => ({ Component: (await import("../pages/NotFoundPage")).NotFoundPage }),
    errorElement: <RouteErrorPage />,
  },
  {
    path: ROUTE_PATHS.catchAll,
    lazy: async () => ({ Component: (await import("../pages/NotFoundPage")).NotFoundPage }),
    errorElement: <RouteErrorPage />,
  },
];

if (import.meta.env.DEV || import.meta.env.VITE_INCLUDE_UI_GALLERY === "true") {
  routes.push({
    path: ROUTE_PATHS.uiGallery,
    lazy: async () =>
      (await import("../pages/ui-gallery/load-gallery-namespace")).loadUiGalleryRoute(),
    errorElement: <RouteErrorPage />,
  });
}

/** Lazy client router for auth screens, protected placeholders, and development UI gallery. */
export const router = createBrowserRouter(routes);
