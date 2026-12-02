import { lazy, Suspense, type ReactNode } from "react";
import { useTranslation } from "react-i18next";
import {
  AppShell,
  BottomTabBar,
  DesktopNavBar,
  ToastProvider,
  Topbar,
  type NavItemProps,
} from "@noldg/ui";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { DeferredMobileAccountMenu } from "./DeferredMobileAccountMenu";
import { useLocation } from "react-router";
import {
  getMobileBottomTabsForRole,
  getNavigationForRole,
  type NavigationItem,
} from "./navigation";
import { ROUTE_PATHS } from "./routes";

const ROLE_ROOT_PATHS = new Set<string>([
  ROUTE_PATHS.student,
  ROUTE_PATHS.teacher,
  ROUTE_PATHS.admin,
]);

function isNavRouteActive(pathname: string, route: string): boolean {
  if (pathname === route) return true;
  if (ROLE_ROOT_PATHS.has(route)) return false;
  return pathname.startsWith(`${route}/`);
}

const LazyMobileNav = lazy(() =>
  import("@noldg/ui").then(({ MobileNav }) => ({ default: MobileNav })),
);
const LazySidebar = lazy(() => import("@noldg/ui").then(({ Sidebar }) => ({ default: Sidebar })));

function toNavProps(
  items: readonly NavigationItem[],
  pathname: string,
  translate: (key: NavigationItem["labelKey"]) => string,
): readonly NavItemProps[] {
  return items.map((item) => ({
    to: item.route,
    label: translate(item.labelKey),
    icon: item.icon,
    active: isNavRouteActive(pathname, item.route),
  }));
}

function createNavigationSlots(
  userRole: PortalFrameProps["userRole"],
  items: readonly NavItemProps[],
  mobileTabs: readonly NavItemProps[],
  labels: { navigation: string; bottomLabel: string; open: string; close: string },
) {
  if (!userRole) {
    return { sidebar: null, desktopNavigation: null, mobileDrawer: null, bottomTabs: null };
  }
  const useHorizontalDesktopNav = userRole === "student";
  const desktopItems = items.filter((item) => item.to !== ROUTE_PATHS.studentNotifications);
  return {
    sidebar: useHorizontalDesktopNav ? null : (
      <Suspense fallback={null}>
        <LazySidebar items={items} label={labels.navigation} />
      </Suspense>
    ),
    desktopNavigation: useHorizontalDesktopNav ? (
      <DesktopNavBar items={desktopItems} label={labels.navigation} />
    ) : null,
    mobileDrawer: useHorizontalDesktopNav ? null : (
      <Suspense fallback={null}>
        <LazyMobileNav
          items={items}
          label={labels.navigation}
          openLabel={labels.open}
          closeLabel={labels.close}
        />
      </Suspense>
    ),
    bottomTabs: <BottomTabBar items={mobileTabs} label={labels.bottomLabel} />,
  };
}

export interface PortalFrameProps {
  children: ReactNode;
  notificationSlot?: ReactNode;
  userName?: string;
  roleLabel?: string;
  logoutLabel?: string;
  onLogout?: () => void;
  loggingOut?: boolean;
  userRole?: "student" | "teacher" | "admin" | "super_admin";
}

function buildMenuProps(props: PortalFrameProps) {
  return {
    ...(props.userRole ? { userRole: props.userRole } : {}),
    ...(props.logoutLabel ? { logoutLabel: props.logoutLabel } : {}),
    ...(props.onLogout ? { onLogout: props.onLogout } : {}),
    ...(props.loggingOut ? { loggingOut: props.loggingOut } : {}),
  };
}

/** Renders the responsive editorial portal shell (horizontal desktop nav for students, sidebar for staff, 5-tab bottom bar on mobile). */
export function PortalFrame(props: PortalFrameProps) {
  const {
    children,
    notificationSlot,
    userName,
    roleLabel,
    logoutLabel,
    onLogout,
    loggingOut,
    userRole,
  } = props;
  const { t } = useTranslation("common");
  const location = useLocation();
  const translateLabel = (key: NavigationItem["labelKey"]) => t(key);
  const navItems = userRole
    ? toNavProps(getNavigationForRole(userRole), location.pathname, translateLabel)
    : [];
  const mobileTabs = userRole
    ? toNavProps(getMobileBottomTabsForRole(userRole), location.pathname, translateLabel)
    : [];
  const slots = createNavigationSlots(userRole, navItems, mobileTabs, {
    navigation: t("navigation.label"),
    bottomLabel: t("navigation.bottomLabel"),
    open: t("navigation.open"),
    close: t("navigation.close"),
  });
  return (
    <ToastProvider dismissLabel={t("toastDismiss")} regionLabel={t("notificationsRegion")}>
      <AppShell
        mobileNavigation={slots.bottomTabs}
        sidebar={slots.sidebar}
        topbar={
          <Topbar
            desktopNavigationSlot={slots.desktopNavigation}
            languageSwitchSlot={<LanguageSwitcher />}
            logoAlt={t("logoAlt")}
            mobileNavigationSlot={slots.mobileDrawer}
            notificationSlot={notificationSlot}
            themeSwitchSlot={<ThemeSwitcher />}
            userMenuSlot={<DeferredMobileAccountMenu {...buildMenuProps(props)} />}
            {...(userName ? { userName } : {})}
            {...(roleLabel ? { roleLabel } : {})}
            {...(logoutLabel ? { logoutLabel } : {})}
            {...(onLogout ? { onLogout } : {})}
            {...(loggingOut ? { loggingOut } : {})}
          />
        }
      >
        {children}
      </AppShell>
    </ToastProvider>
  );
}
