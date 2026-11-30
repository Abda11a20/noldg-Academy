import { useNavigate } from "react-router";
import { DropdownMenu, Icon, type DropdownMenuItem } from "@noldg/ui";
import { useTranslation } from "react-i18next";
import type { PortalRole } from "../auth/auth-store";
import { useLanguageSwitcher } from "../i18n/useLanguageSwitcher";
import { getNotificationsPathForRole, ROUTE_PATHS } from "./routes";

export interface MobileAccountMenuProps {
  userRole?: PortalRole | undefined;
  logoutLabel?: string | undefined;
  onLogout?: (() => void) | undefined;
  loggingOut?: boolean | undefined;
  open?: boolean | undefined;
  onOpenChange?: ((open: boolean) => void) | undefined;
}

/** Combines navigation, language, and session actions in the compact account menu.
 * @param props Optional role, logout action, and pending state.
 */
export function MobileAccountMenu({
  userRole,
  logoutLabel,
  onLogout,
  loggingOut = false,
  open,
  onOpenChange,
}: MobileAccountMenuProps) {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const { label, changeLanguage } = useLanguageSwitcher();
  const items: DropdownMenuItem[] = [
    ...(userRole
      ? [
          {
            id: "account",
            label: t("navigation.account"),
            onSelect: () => void navigate(ROUTE_PATHS.account),
          },
          {
            id: "notifications",
            label: t("navigation.notifications"),
            onSelect: () => void navigate(getNotificationsPathForRole(userRole)),
          },
        ]
      : []),
    { id: "language", label, onSelect: changeLanguage },
    ...(logoutLabel && onLogout
      ? [
          {
            id: "logout",
            label: logoutLabel,
            onSelect: onLogout,
            disabled: loggingOut,
            tone: "danger" as const,
          },
        ]
      : []),
  ];

  return (
    <DropdownMenu
      items={items}
      open={open}
      onOpenChange={onOpenChange}
      trigger={<Icon name="user" />}
      triggerLabel={t("mobileAccountMenu")}
    />
  );
}
