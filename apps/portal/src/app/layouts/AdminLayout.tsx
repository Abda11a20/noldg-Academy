import { Outlet } from "react-router";
import { PortalFrame } from "../../shared/navigation/PortalFrame";
import { RequireRole } from "../guards/RequireRole";
import { RequireAuth } from "../guards/RequireAuth";
import { useAuthSnapshot } from "../../shared/auth/auth-store";
import { useLogout } from "../../features/auth";
import { useTranslation } from "react-i18next";
import { NotificationBellMenu } from "../../features/notifications";

/** Renders the empty account-management shell for authorized administrators. */
export function AdminLayout() {
  const { user } = useAuthSnapshot();
  const { signOut, loggingOut } = useLogout();
  const { t } = useTranslation("auth");
  const role = user?.role ?? "admin";
  return (
    <RequireAuth>
      <RequireRole roles={["admin", "super_admin"]}>
        <PortalFrame
          notificationSlot={<NotificationBellMenu userRole={role} />}
          userRole={role}
          {...(user?.name ? { userName: user.name } : {})}
          roleLabel={t(`roles.${role}`)}
          logoutLabel={t("logout")}
          onLogout={() => void signOut()}
          loggingOut={loggingOut}
        >
          <Outlet />
        </PortalFrame>
      </RequireRole>
    </RequireAuth>
  );
}
