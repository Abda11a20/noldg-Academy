import type { ReactNode } from "react";
import { Button } from "../button/Button";
import { Logo } from "../logo/Logo";

export interface TopbarProps {
  logoAlt: string;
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
}

/** Renders the shared portal header with injected theme/language/user slots and optional logout. @param props Slots, labels, and logout event. */
export function Topbar({
  logoAlt,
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
}: TopbarProps) {
  return (
    <header className="flex items-center gap-3 border-b border-border bg-background px-4 py-3">
      {mobileNavigationSlot}
      <Logo alt={logoAlt} className="h-6 sm:h-7" />
      <div className="ms-auto flex items-center gap-2 sm:gap-3">
        {themeSwitchSlot}
        {notificationSlot}
        {userName ? (
          <span className="hidden text-sm font-medium text-foreground md:inline">{userName}</span>
        ) : null}
        {roleLabel ? (
          <span className="hidden text-sm text-foreground-muted md:inline">{roleLabel}</span>
        ) : null}
        {userMenuSlot ? <div className="md:hidden">{userMenuSlot}</div> : null}
        {onLogout && logoutLabel ? (
          <span className="hidden md:inline-flex">
            <Button loading={loggingOut} onClick={onLogout} size="sm" variant="ghost">
              {logoutLabel}
            </Button>
          </span>
        ) : null}
        <span className="hidden md:inline-flex">{languageSwitchSlot}</span>
      </div>
    </header>
  );
}
