import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Button, Icon, Logo, SearchField } from "@noldg/ui";
import type { PortalRole } from "../auth/auth-store";
import { ROUTE_PATHS } from "./routes";

/** Renders the desktop sidebar brand header (`[ن] نولدج / NOLDG ACADEMY`) matching the desktop reference. */
export function DesktopSidebarBrand() {
  const { t } = useTranslation("common");
  return (
    <div className="flex items-center gap-3">
      <Logo alt={t("logoAlt")} className="h-9 w-9" variant="appIcon" />
      <div className="min-w-0 leading-tight">
        <div className="font-display text-lg font-bold text-foreground">{t("appName")}</div>
        <div className="text-[10px] font-medium tracking-wider text-foreground-muted">
          {t("appNameLatin")}
        </div>
      </div>
    </div>
  );
}

/** Renders the desktop sidebar bottom profile card + danger logout action. */
export function DesktopSidebarFooter({
  userName,
  userInitials,
  roleLabel,
  logoutLabel,
  onLogout,
  loggingOut = false,
}: {
  userName?: string | undefined;
  userInitials?: string | undefined;
  roleLabel?: string | undefined;
  logoutLabel?: string | undefined;
  onLogout?: (() => void) | undefined;
  loggingOut?: boolean | undefined;
}) {
  return (
    <div className="space-y-3">
      {userName ? (
        <div className="flex items-center gap-3">
          {userInitials ? (
            <span
              aria-hidden="true"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary font-display text-sm font-bold text-primary-foreground"
            >
              {userInitials}
            </span>
          ) : null}
          <div className="min-w-0 flex-1">
            <div className="truncate text-sm font-semibold text-foreground">{userName}</div>
            {roleLabel ? (
              <div className="truncate text-xs text-foreground-muted">{roleLabel}</div>
            ) : null}
          </div>
        </div>
      ) : null}
      {onLogout && logoutLabel ? (
        <Button
          className="w-full justify-start gap-2 rounded-xl px-2 text-xs font-medium hover:bg-danger-soft"
          loading={loggingOut}
          onClick={onLogout}
          size="sm"
          variant="ghost"
        >
          <Icon color="danger" name="logOut" size="sm" />
          <span className="text-danger">{logoutLabel}</span>
        </Button>
      ) : null}
    </div>
  );
}

/** Renders the rounded desktop topbar quick-search box across all authenticated portal roles. */
export function DesktopQuickSearch({ role }: { role: PortalRole }) {
  const { t } = useTranslation("common");
  const navigate = useNavigate();
  const [query, setQuery] = useState("");

  const isStaff = role === "admin" || role === "super_admin";
  const placeholder = isStaff
    ? t("adminSearchPlaceholder")
    : role === "teacher"
      ? t("teacherSearchPlaceholder")
      : t("searchPlaceholder");
  const baseRoute = isStaff
    ? ROUTE_PATHS.adminOrders
    : role === "teacher"
      ? ROUTE_PATHS.teacherStudents
      : ROUTE_PATHS.studentTeachers;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = query.trim();
    const target = trimmed ? `${baseRoute}?search=${encodeURIComponent(trimmed)}` : baseRoute;
    void navigate(target);
  };

  return (
    <form onSubmit={handleSubmit} role="search">
      <SearchField
        label={placeholder}
        onChange={(event) => setQuery(event.target.value)}
        placeholder={placeholder}
        value={query}
        variant="pill"
      />
    </form>
  );
}
