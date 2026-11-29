import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render } from "@testing-library/react";
import { I18nextProvider } from "react-i18next";
import {
  createMemoryRouter,
  Link as RouterLink,
  RouterProvider,
  type RouteObject,
} from "react-router";
import { ToastProvider, UiProvider, type UiLinkProps } from "@noldg/ui";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";

function TestRouterLink(props: UiLinkProps) {
  return <RouterLink {...props} />;
}

/** Ensures English locale and studentAssessments namespace are loaded before rendering a page test. */
export async function prepareStudentAssessmentsI18n(language: "en" | "ar" = "en") {
  await Promise.all([
    i18n.changeLanguage(language),
    loadRouteNamespace(["learning", "studentAssessments"], language),
  ]);
}

/** Renders a data-router tree so pages using useBlocker and route parameters run with full context. */
export function renderStudentDataRoutes(routes: RouteObject[], initialEntry: string) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0 }, mutations: { retry: false } },
  });
  const router = createMemoryRouter(routes, { initialEntries: [initialEntry] });
  const view = render(
    <QueryClientProvider client={queryClient}>
      <I18nextProvider i18n={i18n}>
        <UiProvider direction="ltr" linkComponent={TestRouterLink}>
          <ToastProvider dismissLabel={i18n.t("common:toastDismiss")}>
            <RouterProvider router={router} />
          </ToastProvider>
        </UiProvider>
      </I18nextProvider>
    </QueryClientProvider>,
  );
  return { ...view, router, queryClient };
}
