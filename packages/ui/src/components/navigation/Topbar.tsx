import type { ReactNode } from "react";
import { Button } from "../button/Button";
import { Logo } from "../logo/Logo";

export interface TopbarProps {
  logoAlt: string;
  desktopNavigationSlot?: ReactNode;
  languageSwitchSlot?: ReactNode;
  themeSwitchSlot?: ReactNode;
  notificationSlot?: ReactNode;
  userMenuSlot?: ReactNode;
  userName?: string;
  roleLabel?: string;
  logoutLabel?: string;
  mobileNavigationSlot?: ReactNode;
  onLogout?: () => void;
  loggingOut?: boolean;
  /** Keeps theme and language switches visible on mobile (used by signed-out screens). */
  switchesOnMobile?: boolean;
}

/** Renders the shared editorial portal header with horizontal nav, theme/language switches, and user controls. */
export function Topbar({
  logoAlt,
  desktopNavigationSlot,
  languageSwitchSlot,
  themeSwitchSlot,
  notificationSlot,
  userMenuSlot,
  userName,
  roleLabel,
  logoutLabel,
  mobileNavigationSlot,
  onLogout,
  loggingOut = false,
  switchesOnMobile = false,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-sticky border-b border-border-strong bg-background/95 backdrop-blur-xs">
      <div className="mx-auto flex w-full max-w-screen-2xl items-center gap-4 px-4 py-3 sm:px-6 lg:px-10">
        {mobileNavigationSlot}
        <Logo alt={logoAlt} className="h-6 sm:h-7" />
        {desktopNavigationSlot}
        <div className="ms-auto flex items-center gap-2 sm:gap-3">
          {themeSwitchSlot ? <span className={switchesOnMobile ? "inline-flex" : "hidden md:inline-flex"}>{themeSwitchSlot}</span> : null}
          {notificationSlot}
          {userName ? (
            <span className="hidden text-sm font-medium text-foreground lg:inline">{userName}</span>
          ) : null}
          {roleLabel ? (
            <span className="hidden text-xs text-foreground-muted xl:inline">{roleLabel}</span>
          ) : null}
          {onLogout && logoutLabel ? (
            <span className="hidden md:inline-flex">
              <Button loading={loggingOut} onClick={onLogout} size="sm" variant="ghost">
                {logoutLabel}
              </Button>
            </span>
          ) : null}
          <span className={switchesOnMobile ? "inline-flex" : "hidden md:inline-flex"}>{languageSwitchSlot}</span>
        </div>
      </div>
    </header>
  );
}
