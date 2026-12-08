import { createRoot } from "react-dom/client";
import { RouterProvider } from "react-router";
import { apiMode } from "@noldg/api/mocks/mode";
import { AUTH_LOGOUT_EVENT } from "@noldg/api/auth/events";
import { readThemePreference } from "@noldg/api/auth/preferences-store";
import { applyThemeToDocument } from "@noldg/ui/shell";
import { Providers } from "./app/Providers";
import { router } from "./app/router";
import { clearAuthSession } from "./shared/auth/auth-store";
import { ROUTE_PATHS } from "./shared/navigation/routes";
import { scheduleErrorReportingInit } from "./shared/observability/error-reporting";
import "./shared/i18n";
import "./shell.css";

/** Starts the portal after the small HTML entry has loaded. */
export async function startPortal(): Promise<void> {
  applyThemeToDocument(readThemePreference());
  const mockWorkerEnabled = import.meta.env.DEV || import.meta.env.VITE_E2E_MOCKS === "true";
  if (mockWorkerEnabled && apiMode === "mock") {
    const { startBrowserMockWorker } = await import("@noldg/api/mocks/browser");
    await startBrowserMockWorker();
  }
  if (import.meta.env.VITE_APP_PLATFORM === "native") {
    void import("./shared/platform/native-back").then(({ initNativeBackButton }) => {
      initNativeBackButton(() => void router.navigate(-1));
    });
  }
  window.addEventListener(AUTH_LOGOUT_EVENT, () => {
    clearAuthSession();
    const requestedPath = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    const isLoginRoute = window.location.pathname === ROUTE_PATHS.login;
    const returnTo = isLoginRoute ? "" : `?returnTo=${encodeURIComponent(requestedPath)}`;
    void router.navigate(`${ROUTE_PATHS.login}${returnTo}`, { replace: true });
  });
  const root = document.getElementById("root");
  if (root) {
    createRoot(root).render(
      <Providers>
        <RouterProvider router={router} />
      </Providers>,
    );
    scheduleErrorReportingInit();
  }
}
