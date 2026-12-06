import type { ReactNode } from "react";
import { Button } from "../button/Button";
import { Logo } from "../logo/Logo";

export interface TopbarProps {
  logoAlt: string;
  hasSidebar?: boolean;
  searchSlot?: ReactNode;
  languageSwitchSlot?: ReactNode;
  themeSwitchSlot?: ReactNode;
  mobileThemeSwitchSlot?: ReactNode;
  notificationSlot?: ReactNode;
  userMenuSlot?: ReactNode;
  mobileHeaderSlot?: ReactNode;
  hideMobileTopbar?: boolean;
  userName?: string;
  userInitials?: string;
  roleLabel?: string;
  logoutLabel?: string;
  mobileNavigationSlot?: ReactNode;
  onLogout?: () => void;
  loggingOut?: boolean;
}

function DesktopUserChip({
  userName,
  userInitials,
  roleLabel,
  showRole,
}: {
  userName?: string | undefined;
  userInitials?: string | undefined;
  roleLabel?: string | undefined;
  showRole: boolean;
}) {
  if (!userName) return null;
  return (
    <div className="hidden items-center gap-2 ps-1 md:inline-flex">
      {userInitials ? (
        <span
          aria-hidden="true"
          className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
        >
          {userInitials}
        </span>
      ) : null}
      <span className="text-sm font-semibold text-foreground">{userName}</span>
      {roleLabel && showRole ? (
        <span className="hidden text-xs text-foreground-muted xl:inline">{roleLabel}</span>
      ) : null}
    </div>
  );
}

function TopbarUtilities({ props, hasSidebar }: { props: TopbarProps; hasSidebar: boolean }) {
  const showDesktopLogout = !hasSidebar && Boolean(props.onLogout && props.logoutLabel);
  return (
    <div className="ms-auto flex items-center gap-2 md:gap-2.5">
      {props.mobileThemeSwitchSlot ? (
        <span className="md:hidden">{props.mobileThemeSwitchSlot}</span>
      ) : null}
      {props.themeSwitchSlot ? (
        <span className="hidden md:inline-flex">{props.themeSwitchSlot}</span>
      ) : null}
      {props.languageSwitchSlot ? (
        <span className="hidden md:inline-flex">{props.languageSwitchSlot}</span>
      ) : null}
      {props.notificationSlot}
      {props.userMenuSlot ? <div className="md:hidden">{props.userMenuSlot}</div> : null}
      <DesktopUserChip
        roleLabel={props.roleLabel}
        showRole={!hasSidebar}
        userInitials={props.userInitials}
        userName={props.userName}
      />
      {showDesktopLogout ? (
        <span className="hidden md:inline-flex">
          <Button
            loading={props.loggingOut ?? false}
            onClick={props.onLogout}
            size="sm"
            variant="ghost"
          >
            {props.logoutLabel}
          </Button>
        </span>
      ) : null}
    </div>
  );
}

/** Renders separated desktop (search, dual theme pill, utilities) and mobile (clean editorial) headers with single slot mount. */
export function Topbar(props: TopbarProps) {
  const hasSidebar = props.hasSidebar ?? false;
  const hideMainOnMobile = Boolean(props.hideMobileTopbar || props.mobileHeaderSlot);
  const rowVisibility = hideMainOnMobile ? "hidden md:flex" : "flex";

  return (
    <header className="sticky top-0 z-sticky bg-background/95 backdrop-blur-xs md:border-b md:border-border">
      {props.mobileHeaderSlot ? <div className="md:hidden">{props.mobileHeaderSlot}</div> : null}
      <div
        className={`${rowVisibility} h-14 items-center gap-2.5 px-5 md:h-16 md:gap-4 md:px-6 lg:px-10`}
      >
        {props.mobileNavigationSlot}
        <Logo alt={props.logoAlt} className={hasSidebar ? "h-7 md:hidden" : "h-7"} />
        {props.searchSlot ? (
          <div className="hidden w-full max-w-md md:block">{props.searchSlot}</div>
        ) : null}
        <TopbarUtilities hasSidebar={hasSidebar} props={props} />
      </div>
    </header>
  );
}
