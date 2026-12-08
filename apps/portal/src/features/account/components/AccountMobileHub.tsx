import { useState } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Avatar,
  Button,
  EditorialRow,
  Heading,
  Icon,
  MobileBackHeader,
  Text,
  useTheme,
} from "@noldg/ui";
import type { AuthUser } from "@noldg/api/contracts/auth";
import { logout } from "@noldg/api/endpoints/auth";
import { clearAuthSession } from "../../../shared/auth/auth-store";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { clearNativePushRegistration } from "../../../shared/platform/push-bridge";
import { AccountMobileRoleRows, type MobileAccountSection } from "./AccountMobileRoleRows";
import { DevicesTab } from "./DevicesTab";
import { ProfileTab } from "./ProfileTab";
import { SecurityTab } from "./SecurityTab";

function MobileAccountSubView({
  section,
  user,
  onBack,
}: {
  section: Exclude<MobileAccountSection, null>;
  user: AuthUser;
  onBack: () => void;
}) {
  const { t } = useTranslation(["account", "common"]);
  const titleKey =
    section === "profile"
      ? "tabs.profile"
      : section === "security"
        ? "tabs.security"
        : "tabs.devices";

  return (
    <div className="space-y-5 pb-8">
      <div className="-mx-5 -mt-4">
        <MobileBackHeader backLabel={t("common:back")} onBack={onBack} title={t(titleKey)} />
      </div>
      {section === "profile" ? <ProfileTab key={user.id} user={user} /> : null}
      {section === "security" ? <SecurityTab /> : null}
      {section === "devices" ? <DevicesTab /> : null}
    </div>
  );
}

function resolveRequestedSection(
  requestedTab: string | null,
  isStudent: boolean,
): MobileAccountSection {
  if (requestedTab === "profile" || requestedTab === "security") return requestedTab;
  if (requestedTab === "devices" && isStudent) return "devices";
  return null;
}

function RoleAccountSubtitle({ user }: { user: AuthUser }) {
  const { t } = useTranslation("account");
  if (user.role === "student") return <>{user.phone}</>;
  const roleTitle =
    user.role === "teacher"
      ? t("hub.teacherRoleSubtitle")
      : user.role === "super_admin"
        ? t("hub.superAdminRoleSubtitle")
        : t("hub.adminRoleSubtitle");
  return <>{`${roleTitle} · ${user.phone}`}</>;
}

/** Mobile & APK Account / More Hub across all roles (student, teacher, admin, super_admin) with drill-down views. */
export function AccountMobileHub({
  user,
  requestedTab,
  onOpenSection,
}: {
  user: AuthUser;
  requestedTab: string | null;
  onOpenSection: (tab: MobileAccountSection) => void;
}) {
  const { t, i18n } = useTranslation(["account", "common"]);
  const { toggleTheme } = useTheme();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [loggingOut, setLoggingOut] = useState(false);

  const isStudent = user.role === "student";
  const activeSection = resolveRequestedSection(requestedTab, isStudent);

  if (activeSection) {
    return (
      <MobileAccountSubView
        onBack={() => onOpenSection(null)}
        section={activeSection}
        user={user}
      />
    );
  }

  const handleSignOut = async () => {
    if (loggingOut) return;
    setLoggingOut(true);
    try {
      await clearNativePushRegistration();
      await logout();
    } catch {
      // Clear local session even if the logout endpoint is unreachable.
    } finally {
      clearAuthSession();
      queryClient.clear();
      await navigate(ROUTE_PATHS.login, { replace: true });
      setLoggingOut(false);
    }
  };

  const toggleLanguage = () => {
    const nextLang = i18n.language.startsWith("ar") ? "en" : "ar";
    void i18n.changeLanguage(nextLang);
  };

  const chevron = <Icon color="muted" direction="auto" name="chevronEnd" size="sm" />;

  return (
    <div className="space-y-5 pb-6">
      <header className="flex items-center gap-3.5 pt-1">
        <Avatar
          initials={user.name.slice(0, 1)}
          label={user.name}
          size="lg"
          {...(user.avatarUrl ? { remoteSrc: user.avatarUrl } : {})}
        />
        <div className="min-w-0 flex-1">
          <Heading className="text-2xl leading-snug" level={1} size="lg">
            {user.name}
          </Heading>
          <Text className="text-xs" size="sm" tone="muted">
            <RoleAccountSubtitle user={user} />
          </Text>
        </div>
      </header>

      <section>
        <AccountMobileRoleRows chevron={chevron} onOpenSection={onOpenSection} role={user.role} />
        <EditorialRow
          leading={<Icon color="muted" name="settings" size="sm" />}
          onClick={toggleTheme}
          subtitle={t("hub.themeSubtitle")}
          title={t("hub.themeTitle")}
          trailing={chevron}
        />
        <EditorialRow
          leading={<Icon color="muted" name="globe" size="sm" />}
          onClick={toggleLanguage}
          subtitle={t("hub.languageSubtitle")}
          title={t("hub.languageTitle")}
          trailing={chevron}
        />
        <EditorialRow
          leading={<Icon color="muted" name="fileText" size="sm" />}
          title={t("hub.privacyTitle")}
          to={ROUTE_PATHS.privacy}
          trailing={chevron}
        />
        <EditorialRow
          leading={<Icon color="muted" name="file" size="sm" />}
          title={t("hub.termsTitle")}
          to={ROUTE_PATHS.terms}
          trailing={chevron}
        />
      </section>

      <div className="pt-2">
        <Button
          className="shadow-none"
          fullWidth
          loading={loggingOut}
          onClick={() => void handleSignOut()}
          size="lg"
          variant="secondary"
        >
          {t("hub.logout")}
        </Button>
      </div>
    </div>
  );
}
