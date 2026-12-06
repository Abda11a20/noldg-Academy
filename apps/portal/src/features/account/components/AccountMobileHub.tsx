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
  SectionHeader,
  Text,
  useTheme,
} from "@noldg/ui";
import type { AuthUser } from "@noldg/api/contracts/auth";
import { logout } from "@noldg/api/endpoints/auth";
import { clearAuthSession } from "../../../shared/auth/auth-store";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { clearNativePushRegistration } from "../../../shared/platform/push-bridge";
import { DevicesTab } from "./DevicesTab";
import { ProfileTab } from "./ProfileTab";
import { SecurityTab } from "./SecurityTab";

type MobileAccountSection = "profile" | "security" | "devices" | null;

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

function StudentAccountRows({
  onOpenSection,
  chevron,
}: {
  onOpenSection: (tab: MobileAccountSection) => void;
  chevron: React.ReactNode;
}) {
  const { t } = useTranslation(["account", "common"]);
  return (
    <>
      <EditorialRow
        title={t("common:navigation.studentResults")}
        to={ROUTE_PATHS.studentResults}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.studentPurchases")}
        to={ROUTE_PATHS.studentPurchases}
        trailing={chevron}
      />
      <EditorialRow
        onClick={() => onOpenSection("profile")}
        subtitle={t("hub.profileSubtitle")}
        title={t("hub.profileTitle")}
        trailing={chevron}
      />
      <EditorialRow
        onClick={() => onOpenSection("security")}
        subtitle={t("hub.securitySubtitle")}
        title={t("hub.securityTitle")}
        trailing={chevron}
      />
      <EditorialRow
        onClick={() => onOpenSection("devices")}
        subtitle={t("hub.devicesSubtitle")}
        title={t("hub.devicesTitle")}
        trailing={chevron}
      />
    </>
  );
}

function TeacherAccountRows({
  onOpenSection,
  chevron,
}: {
  onOpenSection: (tab: MobileAccountSection) => void;
  chevron: React.ReactNode;
}) {
  const { t } = useTranslation(["account", "common"]);
  return (
    <>
      <EditorialRow
        onClick={() => onOpenSection("profile")}
        subtitle={t("hub.teacherProfileSubtitle")}
        title={t("hub.teacherProfileTitle")}
        trailing={chevron}
      />
      <EditorialRow
        onClick={() => onOpenSection("security")}
        subtitle={t("hub.securitySubtitle")}
        title={t("hub.securityTitle")}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.teacherStudents")}
        to={ROUTE_PATHS.teacherStudents}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.teacherEarnings")}
        to={ROUTE_PATHS.teacherEarnings}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.notifications")}
        to={ROUTE_PATHS.teacherNotifications}
        trailing={chevron}
      />
    </>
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

/** Mobile & APK Account Hub for Students (`student_4.html`) and Teachers (`teacher_4.html`) with drill-down sub-views. */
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
            {isStudent ? user.phone : `${t("hub.teacherRoleSubtitle")} · ${user.phone}`}
          </Text>
        </div>
      </header>

      <section>
        <SectionHeader level={3} title={t("hub.sectionTitle")} />
        {isStudent ? (
          <StudentAccountRows chevron={chevron} onOpenSection={onOpenSection} />
        ) : (
          <TeacherAccountRows chevron={chevron} onOpenSection={onOpenSection} />
        )}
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
