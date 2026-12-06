import { lazy, Suspense, type ReactNode } from "react";
import { useLocation, useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import {
  AppShell,
  BottomTabBar,
  MobileBackHeader,
  ToastProvider,
  Topbar,
  type NavItemProps,
} from "@noldg/ui";
import { useLayoutMode } from "../platform/useLayoutMode";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { ThemeSwitcher } from "./ThemeSwitcher";
import { DeferredMobileAccountMenu } from "./DeferredMobileAccountMenu";
import {
  DesktopQuickSearch,
  DesktopSidebarBrand,
  DesktopSidebarFooter,
} from "./DesktopSidebarChrome";
import {
  isStudentTopLevelMobileRoute,
  isTeacherTopLevelMobileRoute,
  resolveStudentMobileHeaderKey,
  resolveTeacherMobileHeaderKey,
  type MobileBackHeaderTitleKey,
} from "./mobile-routes";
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

function isMobileTabActive(pathname: string, route: string): boolean {
  if (route === ROUTE_PATHS.studentAssessments && pathname === ROUTE_PATHS.studentResults) {
    return true;
  }
  return isNavRouteActive(pathname, route);
}

const LazyMobileNav = lazy(() =>
  import("@noldg/ui").then(({ MobileNav }) => ({ default: MobileNav })),
);
const LazySidebar = lazy(() => import("@noldg/ui").then(({ Sidebar }) => ({ default: Sidebar })));

function toNavProps(
  items: readonly NavigationItem[],
  pathname: string,
  translate: (key: NavigationItem["labelKey"]) => string,
  matcher: (p: string, r: string) => boolean,
): readonly NavItemProps[] {
  return items.map((item) => ({
    to: item.route,
    label: translate(item.labelKey),
    icon: item.icon,
    active: matcher(pathname, item.route),
  }));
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

function stripHonorificPrefix(name?: string): string {
  const trimmed = name?.trim() ?? "";
  return trimmed.replace(/^(?:أ|د|م)\.\s*/u, "").trim() || trimmed;
}

function extractUserInitial(name?: string): string | undefined {
  const cleaned = stripHonorificPrefix(name);
  return cleaned ? cleaned.slice(0, 1) : undefined;
}

function extractFirstName(name?: string): string | undefined {
  const cleaned = stripHonorificPrefix(name);
  return cleaned ? cleaned.split(/\s+/)[0] : undefined;
}

function buildMenuProps(props: PortalFrameProps) {
  return {
    ...(props.userRole ? { userRole: props.userRole } : {}),
    ...(props.logoutLabel ? { logoutLabel: props.logoutLabel } : {}),
    ...(props.onLogout ? { onLogout: props.onLogout } : {}),
    ...(props.loggingOut ? { loggingOut: props.loggingOut } : {}),
  };
}

function renderDesktopSidebar(
  props: PortalFrameProps,
  navItems: readonly NavItemProps[],
  navLabel: string,
  userInitials: string | undefined,
  enabled: boolean,
) {
  if (!enabled || !props.userRole) return null;
  return (
    <Suspense fallback={null}>
      <LazySidebar
        footer={
          <DesktopSidebarFooter
            loggingOut={props.loggingOut}
            logoutLabel={props.logoutLabel}
            onLogout={props.onLogout}
            roleLabel={props.roleLabel}
            userInitials={userInitials}
            userName={props.userName}
          />
        }
        header={<DesktopSidebarBrand />}
        items={navItems}
        label={navLabel}
      />
    </Suspense>
  );
}

function renderStaffDrawer(
  userRole: PortalFrameProps["userRole"],
  navItems: readonly NavItemProps[],
  labels: { label: string; open: string; close: string },
) {
  if (!userRole || userRole === "student" || userRole === "teacher") return null;
  return (
    <Suspense fallback={null}>
      <LazyMobileNav
        closeLabel={labels.close}
        items={navItems}
        label={labels.label}
        openLabel={labels.open}
      />
    </Suspense>
  );
}

function buildRoleMobileChrome(
  userRole: PortalFrameProps["userRole"],
  pathname: string,
  backLabel: string,
  onBack: () => void,
  translateTitle: (key: MobileBackHeaderTitleKey) => string,
) {
  if (userRole !== "student" && userRole !== "teacher") {
    return { showBottomBar: true, hideMobileTopbar: false, mobileHeaderSlot: null };
  }
  const backKey =
    userRole === "student"
      ? resolveStudentMobileHeaderKey(pathname)
      : resolveTeacherMobileHeaderKey(pathname);
  const mobileHeaderSlot = backKey ? (
    <MobileBackHeader
      backLabel={backLabel}
      onBack={onBack}
      title={translateTitle(backKey)}
      trailing={<LanguageSwitcher />}
    />
  ) : null;
  const showBottomBar =
    userRole === "student"
      ? isStudentTopLevelMobileRoute(pathname)
      : isTeacherTopLevelMobileRoute(pathname);
  return {
    showBottomBar,
    hideMobileTopbar:
      userRole === "student" && pathname.startsWith("/student/attempts/") && !backKey,
    mobileHeaderSlot,
  };
}

function buildOptionalTopbarUserProps(props: PortalFrameProps, userInitials: string | undefined) {
  const topbarUserName = extractFirstName(props.userName);
  return {
    ...(topbarUserName ? { userName: topbarUserName } : {}),
    ...(userInitials ? { userInitials } : {}),
    ...(props.roleLabel ? { roleLabel: props.roleLabel } : {}),
    ...(props.logoutLabel ? { logoutLabel: props.logoutLabel } : {}),
    ...(props.onLogout ? { onLogout: props.onLogout } : {}),
    ...(props.loggingOut ? { loggingOut: props.loggingOut } : {}),
  };
}

/** Renders separated Desktop (full-height sidebar + search topbar) and Mobile (clean topbar/back-header + 5-tab bar) shells. */
export function PortalFrame(props: PortalFrameProps) {
  const { children, notificationSlot, userRole } = props;
  const { t } = useTranslation("common");
  const location = useLocation();
  const navigate = useNavigate();
  const layoutMode = useLayoutMode();
  const translateLabel = (key: NavigationItem["labelKey"]) => t(key);
  const isMobileAppRole = userRole === "student" || userRole === "teacher";
  const userInitials = extractUserInitial(props.userName);

  const navItems = userRole
    ? toNavProps(
        getNavigationForRole(userRole),
        location.pathname,
        translateLabel,
        isNavRouteActive,
      )
    : [];
  const mobileTabs = userRole
    ? toNavProps(
        getMobileBottomTabsForRole(userRole),
        location.pathname,
        translateLabel,
        isMobileTabActive,
      )
    : [];

  const mobileChrome = buildRoleMobileChrome(
    userRole,
    location.pathname,
    t("back"),
    () => void navigate(-1),
    (key) => t(key),
  );
  const showDesktopSidebar = layoutMode === "desktop" && Boolean(userRole);
  const mobileNav =
    userRole && mobileChrome.showBottomBar ? (
      <BottomTabBar items={mobileTabs} label={t("navigation.bottomLabel")} />
    ) : null;

  return (
    <ToastProvider dismissLabel={t("toastDismiss")} regionLabel={t("notificationsRegion")}>
      <AppShell
        mobileNavigation={mobileNav}
        sidebar={renderDesktopSidebar(
          props,
          navItems,
          t("navigation.label"),
          userInitials,
          showDesktopSidebar,
        )}
        topbar={
          <Topbar
            hasSidebar={showDesktopSidebar}
            hideMobileTopbar={mobileChrome.hideMobileTopbar}
            languageSwitchSlot={<LanguageSwitcher iconOnly />}
            logoAlt={t("logoAlt")}
            mobileHeaderSlot={mobileChrome.mobileHeaderSlot}
            mobileNavigationSlot={renderStaffDrawer(userRole, navItems, {
              label: t("navigation.label"),
              open: t("navigation.open"),
              close: t("navigation.close"),
            })}
            mobileThemeSwitchSlot={<ThemeSwitcher compact />}
            notificationSlot={notificationSlot}
            searchSlot={isMobileAppRole ? <DesktopQuickSearch role={userRole} /> : null}
            themeSwitchSlot={<ThemeSwitcher />}
            userMenuSlot={
              isMobileAppRole ? null : <DeferredMobileAccountMenu {...buildMenuProps(props)} />
            }
            {...buildOptionalTopbarUserProps(props, userInitials)}
          />
        }
      >
        {children}
      </AppShell>
    </ToastProvider>
  );
}
