import { useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { Button, Logo } from "@noldg/ui";
import { useAuthSnapshot } from "../../../shared/auth/auth-store";
import { LanguageSwitcher } from "../../../shared/navigation/LanguageSwitcher";
import { ThemeSwitcher } from "../../../shared/navigation/ThemeSwitcher";
import { AuthPanel } from "../components/AuthPanel";
import { useLogout } from "../hooks/useLogout";
import { useTeacherPending } from "../hooks/useTeacherPending";
import { TeacherPendingBody } from "../components/TeacherPendingBody";

interface PendingPageState {
  teacherRegistrationReceived?: boolean;
}

/** Displays the teacher application review state with editorial numeral header and timeline. */
export function TeacherPendingPage() {
  const { t } = useTranslation("auth");
  const user = useAuthSnapshot().user;
  const location = useLocation();
  const state = location.state as PendingPageState | null;
  const logout = useLogout();
  const application = useTeacherPending(user);
  const rejected = user?.applicationStatus === "rejected";

  return (
    <AuthPanel
      mobileHeader={
        <div className="flex items-center justify-between gap-2 px-5 pt-3">
          <div className="flex items-center gap-2">
            <ThemeSwitcher compact />
            <LanguageSwitcher />
          </div>
          <Logo alt={t("brandAlt")} className="h-8" />
        </div>
      }
      subtitle={t(rejected ? "pending.rejected" : "pending.body")}
      title={t("pending.title")}
    >
      {!rejected ? (
        <div
          aria-hidden="true"
          className="font-display text-7xl font-bold leading-none text-primary"
        >
          {t("pending.stepNumeral")}
        </div>
      ) : null}
      <TeacherPendingBody
        registrationReceived={Boolean(state?.teacherRegistrationReceived)}
        rejected={rejected}
        {...(user?.rejectionReason ? { rejectionReason: user.rejectionReason } : {})}
        {...(application.profile ? { application: application.profile } : {})}
        {...(application.catalog ? { catalog: application.catalog } : {})}
        unavailable={Boolean(application.error)}
        onResubmit={application.refresh}
      />
      {user ? (
        <Button
          className="shadow-none"
          fullWidth
          loading={logout.loggingOut}
          onClick={() => void logout.signOut()}
          size="lg"
          variant="secondary"
        >
          {t("logout")}
        </Button>
      ) : null}
    </AuthPanel>
  );
}
