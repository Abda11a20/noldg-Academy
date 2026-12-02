import { createBrowserRouter, redirect, type RouteObject } from "react-router";
import { ROUTE_PATHS } from "../shared/navigation/routes";
import { isNativeApp } from "../shared/platform/native";
import { RouteErrorPage } from "../pages/RouteErrorPage";

function AuthHydrateFallback() {
  return <div className="min-h-screen bg-surface" aria-busy="true" />;
}

function lazyAuthRoute(path: string, lazy: NonNullable<RouteObject["lazy"]>): RouteObject {
  return { path, lazy, HydrateFallback: AuthHydrateFallback, errorElement: <RouteErrorPage /> };
}

type RoleSubtreeKey = "student" | "teacher" | "admin" | "account";

function matchRoleSubtree(path: string): RoleSubtreeKey | null {
  if (path === ROUTE_PATHS.student || path.startsWith(`${ROUTE_PATHS.student}/`)) return "student";
  if (
    (path === ROUTE_PATHS.teacher || path.startsWith(`${ROUTE_PATHS.teacher}/`)) &&
    path !== ROUTE_PATHS.teacherPending
  ) {
    return "teacher";
  }
  if (path === ROUTE_PATHS.admin || path.startsWith(`${ROUTE_PATHS.admin}/`)) return "admin";
  if (path === ROUTE_PATHS.account || path.startsWith(`${ROUTE_PATHS.account}/`)) return "account";
  return null;
}

async function loadRoleSubtree(area: RoleSubtreeKey): Promise<RouteObject> {
  if (area === "student") return (await import("./student-routes")).studentRouteObject;
  if (area === "teacher") return (await import("./teacher-routes")).teacherRouteObject;
  if (area === "admin") return (await import("./admin-routes")).adminRouteObject;
  return (await import("./account-routes")).accountRouteObject;
}

const patchedSubtrees = new Set<RoleSubtreeKey>();

const routes: RouteObject[] = [
  {
    path: "/",
    lazy: async () => ({ Component: (await import("./layouts/AuthLayout")).AuthLayout }),
    HydrateFallback: AuthHydrateFallback,
    errorElement: <RouteErrorPage />,
    children: [
      {
        index: true,
        loader: () => (isNativeApp() ? redirect(ROUTE_PATHS.login) : null),
        lazy: async () => ({ Component: (await import("../pages/LandingPage")).LandingPage }),
        HydrateFallback: AuthHydrateFallback,
        errorElement: <RouteErrorPage />,
      },
      lazyAuthRoute("login", async () => ({
        Component: (await import("../features/auth/pages/LoginPage")).LoginPage,
      })),
      lazyAuthRoute("register", async () => ({
        Component: (await import("../features/auth/pages/RegisterChoicePage")).RegisterChoicePage,
      })),
      lazyAuthRoute("register/student", async () => ({
        Component: (await import("../features/auth/pages/StudentRegistrationPage"))
          .StudentRegistrationPage,
      })),
      lazyAuthRoute("register/teacher", async () => ({
        Component: (await import("../features/auth/pages/TeacherRegistrationPage"))
          .TeacherRegistrationPage,
      })),
      lazyAuthRoute("forgot-password", async () => ({
        Component: (await import("../features/auth/pages/ForgotPasswordPage")).ForgotPasswordPage,
      })),
      lazyAuthRoute("reset-password", async () => ({
        Component: (await import("../features/auth/pages/ResetPasswordPage")).ResetPasswordPage,
      })),
      lazyAuthRoute("device-blocked", async () => ({
        Component: (await import("../features/auth/pages/DeviceBlockedPage")).DeviceBlockedPage,
      })),
      lazyAuthRoute("teacher/pending", async () => ({
        Component: (await import("../features/auth/pages/TeacherPendingPage")).TeacherPendingPage,
      })),
      lazyAuthRoute("account-suspended", async () => ({
        Component: (await import("../features/auth/pages/AccountSuspendedPage"))
          .AccountSuspendedPage,
      })),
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

/** Data router with lazy route discovery (`patchRoutesOnNavigation`) for role subtrees. */
export const router = createBrowserRouter(routes, {
  async patchRoutesOnNavigation({ path, signal, patch }) {
    const area = matchRoleSubtree(path);
    if (!area || patchedSubtrees.has(area)) return;
    const routeObject = await loadRoleSubtree(area);
    if (signal.aborted || patchedSubtrees.has(area)) return;
    patchedSubtrees.add(area);
    patch(null, [routeObject]);
  },
});
