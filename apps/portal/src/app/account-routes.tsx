import type { RouteObject } from "react-router";
import { ROUTE_PATHS } from "../shared/navigation/routes";
import { RouteErrorPage } from "../pages/RouteErrorPage";
import { lazyWithNamespace, RouteHydrateFallback } from "./route-helpers";

/** Lazily discovered account management route subtree (`/account`). */
export const accountRouteObject: RouteObject = {
  id: "account-root",
  path: ROUTE_PATHS.account,
  lazy: lazyWithNamespace(["notifications", "account"], async () => ({
    Component: (await import("./layouts/AuthenticatedLayout")).AuthenticatedLayout,
  })),
  HydrateFallback: RouteHydrateFallback,
  errorElement: <RouteErrorPage />,
  children: [
    {
      index: true,
      lazy: lazyWithNamespace("account", async () => ({
        Component: (await import("../features/account")).AccountPage,
      })),
    },
  ],
};
