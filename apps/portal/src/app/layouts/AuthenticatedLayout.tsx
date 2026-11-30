import { Outlet } from "react-router";
import { useTranslation } from "react-i18next";
import { PortalFrame } from "../../shared/navigation/PortalFrame";
import { useAuthSnapshot } from "../../shared/auth/auth-store";
import { useLogout } from "../../features/auth";
import { NotificationBellMenu } from "../../features/notifications";
import { RequireAuth } from "../guards/RequireAuth";

/** Renders the shared authenticated shell for cross-role routes such as /account. */
export function AuthenticatedLayout() {
  const { user } = useAuthSnapshot();
  const { signOut, loggingOut } = useLogout();
  const { t } = useTranslation("auth");
  const role = user?.role ?? "student";
  return (
    <RequireAuth>
      <PortalFrame
        loggingOut={loggingOut}
        logoutLabel={t("logout")}
        notificationSlot={<NotificationBellMenu userRole={role} />}
        onLogout={() => void signOut()}
        roleLabel={t(`roles.${role}`)}
        userRole={role}
        {...(user?.name ? { userName: user.name } : {})}
      >
        <Outlet />
      </PortalFrame>
    </RequireAuth>
  );
}
