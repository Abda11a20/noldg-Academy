import type { RouteObject } from "react-router";
import { ROUTE_PATHS } from "../shared/navigation/routes";
import { lazyRoute, lazyWithNamespace } from "./route-helpers";

/** Lazily discovered public legal & Google Play compliance routes (`/privacy`, `/terms`, `/delete-account`). */
export const legalRouteObjects: RouteObject[] = [
  lazyRoute(ROUTE_PATHS.privacy, async () => ({
    Component: (await import("../features/legal/pages/PrivacyPolicyPage")).PrivacyPolicyPage,
  })),
  lazyRoute(ROUTE_PATHS.terms, async () => ({
    Component: (await import("../features/legal/pages/TermsPage")).TermsPage,
  })),
  lazyRoute(
    ROUTE_PATHS.deleteAccount,
    lazyWithNamespace("account", async () => ({
      Component: (await import("../features/legal/pages/DeleteAccountPage")).DeleteAccountPage,
    })),
  ),
];
