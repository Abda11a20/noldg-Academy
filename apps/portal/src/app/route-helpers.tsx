import type { RouteObject } from "react-router";
import { RouteErrorPage } from "../pages/RouteErrorPage";
import type { RouteNamespace } from "../shared/i18n/load-route-namespace";

/** Loads deferred i18n namespace(s) alongside a lazy route component. */
export function lazyWithNamespace(
  namespace: RouteNamespace | readonly RouteNamespace[],
  loadComponent: () => Promise<Pick<RouteObject, "Component">>,
) {
  return async () => {
    await (await import("../shared/i18n/load-route-namespace")).loadRouteNamespace(namespace);
    return loadComponent();
  };
}

/** Shared hydration placeholder for lazy routes. */
export function RouteHydrateFallback() {
  return <div className="min-h-screen bg-surface" aria-busy="true" />;
}

/** Builds a lazy route object with shared hydration fallback and route error boundary. */
export function lazyRoute(path: string, lazy: NonNullable<RouteObject["lazy"]>): RouteObject {
  return { path, lazy, HydrateFallback: RouteHydrateFallback, errorElement: <RouteErrorPage /> };
}
