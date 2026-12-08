import { ROUTE_PATHS } from "../navigation/routes";
import { isNativeApp } from "./native";

interface CapacitorAppPlugin {
  addListener?: (
    eventName: "backButton",
    listenerFunc: (event: { canGoBack: boolean }) => void,
  ) => Promise<{ remove: () => Promise<void> }>;
  minimizeApp?: () => Promise<void>;
  exitApp?: () => Promise<void>;
}

interface CapacitorBackWindow extends Window {
  Capacitor?: { Plugins?: { App?: CapacitorAppPlugin } };
}

const NATIVE_ROOT_PATHS = new Set<string>([
  ROUTE_PATHS.home,
  ROUTE_PATHS.login,
  ROUTE_PATHS.student,
  ROUTE_PATHS.teacher,
  ROUTE_PATHS.admin,
]);

/** Registers the Android hardware back-button handler inside the native Capacitor wrapper. */
export function initNativeBackButton(navigateBack: () => void): void {
  if (!isNativeApp() || typeof window === "undefined") return;
  const appPlugin = (window as CapacitorBackWindow).Capacitor?.Plugins?.App;
  if (!appPlugin?.addListener) return;
  void appPlugin
    .addListener("backButton", () => {
      if (NATIVE_ROOT_PATHS.has(window.location.pathname) || window.history.length <= 1) {
        if (appPlugin.minimizeApp) {
          void appPlugin.minimizeApp().catch(() => undefined);
          return;
        }
        void appPlugin.exitApp?.().catch(() => undefined);
        return;
      }
      navigateBack();
    })
    .catch(() => undefined);
}
