import type { RouteObject } from "react-router";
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

/** Lazily loaded admin portal route tree. */
export const adminRouteObject: RouteObject = {
  path: ROUTE_PATHS.admin,
  lazy: lazyWithNamespace("notifications", async () => ({
    Component: (await import("./layouts/AdminLayout")).AdminLayout,
  })),
  HydrateFallback: RouteHydrateFallback,
  errorElement: <RouteErrorPage />,
  children: [
    {
      index: true,
      lazy: lazyWithNamespace("dashboards", async () => ({
        Component: (await import("../features/dashboards")).AdminDashboardPage,
      })),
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
      "students",
      lazyWithNamespace("adminStudents", async () => ({
        Component: (await import("../features/admin-students")).AdminStudentsPage,
      })),
    ),
    lazyRoute(
      "students/:studentId",
      lazyWithNamespace("adminStudents", async () => ({
        Component: (await import("../features/admin-students")).AdminStudentDetailPage,
      })),
    ),
    lazyRoute(
      "device-requests",
      lazyWithNamespace("adminStudents", async () => ({
        Component: (await import("../features/admin-students")).AdminDeviceRequestsPage,
      })),
    ),
    lazyRoute(
      "finance",
      lazyWithNamespace("finance", async () => ({
        Component: (await import("../features/finance")).FinanceDashboardPage,
      })),
    ),
    lazyRoute(
      "finance/statement",
      lazyWithNamespace("finance", async () => ({
        Component: (await import("../features/finance")).FinanceStatementPage,
      })),
    ),
    lazyRoute(
      "finance/statement/teachers/:teacherId",
      lazyWithNamespace("finance", async () => ({
        Component: (await import("../features/finance")).FinanceTeacherStatementPage,
      })),
    ),
    lazyRoute(
      "settings",
      lazyWithNamespace("platformSettings", async () => ({
        Component: (await import("../features/platform-settings")).PlatformSettingsPage,
      })),
    ),
    lazyRoute(
      "audit",
      lazyWithNamespace("auditLog", async () => ({
        Component: (await import("../features/audit-log")).AuditLogPage,
      })),
    ),
    lazyRoute(
      "admins",
      lazyWithNamespace("adminAccounts", async () => ({
        Component: (await import("../features/admin-accounts")).AdminAccountsPage,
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
