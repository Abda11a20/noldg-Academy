import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import { EditorialRow, SectionHeader } from "@noldg/ui";
import type { PortalRole } from "../../../shared/auth/auth-store";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { isPlayStoreApp } from "../../../shared/platform/play-store";

export type MobileAccountSection = "profile" | "security" | "devices" | null;

interface RoleRowsProps {
  onOpenSection: (tab: MobileAccountSection) => void;
  chevron: ReactNode;
}

function StudentAccountRows({ onOpenSection, chevron }: RoleRowsProps) {
  const { t } = useTranslation(["account", "common"]);
  return (
    <>
      <SectionHeader level={3} title={t("hub.sectionTitle")} />
      <EditorialRow
        title={t("common:navigation.studentResults")}
        to={ROUTE_PATHS.studentResults}
        trailing={chevron}
      />
      {!isPlayStoreApp() ? (
        <EditorialRow
          title={t("common:navigation.studentPurchases")}
          to={ROUTE_PATHS.studentPurchases}
          trailing={chevron}
        />
      ) : null}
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

function TeacherAccountRows({ onOpenSection, chevron }: RoleRowsProps) {
  const { t } = useTranslation(["account", "common"]);
  return (
    <>
      <SectionHeader level={3} title={t("hub.sectionTitle")} />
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

function StaffProfileRows({ onOpenSection, chevron }: RoleRowsProps) {
  const { t } = useTranslation("account");
  return (
    <>
      <div className="pt-4">
        <SectionHeader level={3} title={t("hub.sectionTitle")} />
      </div>
      <EditorialRow
        onClick={() => onOpenSection("profile")}
        subtitle={t("hub.adminProfileSubtitle")}
        title={t("hub.adminProfileTitle")}
        trailing={chevron}
      />
      <EditorialRow
        onClick={() => onOpenSection("security")}
        subtitle={t("hub.securitySubtitle")}
        title={t("hub.securityTitle")}
        trailing={chevron}
      />
    </>
  );
}

function AdminAccountRows({ onOpenSection, chevron }: RoleRowsProps) {
  const { t } = useTranslation(["account", "common"]);
  return (
    <>
      <SectionHeader level={3} title={t("hub.adminSectionTitle")} />
      <EditorialRow
        title={t("common:navigation.academic")}
        to={ROUTE_PATHS.adminAcademic}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.adminDeviceRequests")}
        to={ROUTE_PATHS.adminDeviceRequests}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.notifications")}
        to={ROUTE_PATHS.adminNotifications}
        trailing={chevron}
      />
      <StaffProfileRows chevron={chevron} onOpenSection={onOpenSection} />
    </>
  );
}

function SuperAdminAccountRows({ onOpenSection, chevron }: RoleRowsProps) {
  const { t } = useTranslation(["account", "common"]);
  return (
    <>
      <SectionHeader level={3} title={t("hub.superAdminSectionTitle")} />
      <EditorialRow
        title={t("common:navigation.adminFinance")}
        to={ROUTE_PATHS.adminFinance}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.adminOrders")}
        to={ROUTE_PATHS.adminOrders}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.teachers")}
        to={ROUTE_PATHS.adminTeachers}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.adminStudents")}
        to={ROUTE_PATHS.adminStudents}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.adminDeviceRequests")}
        to={ROUTE_PATHS.adminDeviceRequests}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.academic")}
        to={ROUTE_PATHS.adminAcademic}
        trailing={chevron}
      />
      <EditorialRow
        title={t("common:navigation.notifications")}
        to={ROUTE_PATHS.adminNotifications}
        trailing={chevron}
      />
      <StaffProfileRows chevron={chevron} onOpenSection={onOpenSection} />
    </>
  );
}

/** Renders the role-specific editorial rows for the Mobile Account / More Hub across all four roles. */
export function AccountMobileRoleRows({
  role,
  onOpenSection,
  chevron,
}: RoleRowsProps & { role: PortalRole }) {
  if (role === "student") {
    return <StudentAccountRows chevron={chevron} onOpenSection={onOpenSection} />;
  }
  if (role === "teacher") {
    return <TeacherAccountRows chevron={chevron} onOpenSection={onOpenSection} />;
  }
  if (role === "super_admin") {
    return <SuperAdminAccountRows chevron={chevron} onOpenSection={onOpenSection} />;
  }
  return <AdminAccountRows chevron={chevron} onOpenSection={onOpenSection} />;
}
