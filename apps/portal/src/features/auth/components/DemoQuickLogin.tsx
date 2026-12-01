import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router";
import { login } from "@noldg/api/endpoints/auth";
import { AUTH_SCENARIO_PHONES } from "@noldg/api/mocks/fixtures/auth";
import { Button, Heading, Stack, Text } from "@noldg/ui/shell";
import { clearAuthSession, setAuthenticatedUser } from "../../../shared/auth/auth-store";
import { ensureDemoTranslations } from "../../../shared/demo/demo-i18n";
import { DEMO_MARKERS } from "../../../shared/demo/demo-markers";
import { resolvePostLoginDestination } from "../utils/routing";

ensureDemoTranslations();

const DEMO_MOCK_PASSWORD = "DemoUser1!";

interface DemoRoleOption {
  readonly id: "student" | "teacher" | "admin" | "superAdmin";
  readonly phone: string;
}

const DEMO_ROLE_OPTIONS: readonly DemoRoleOption[] = [
  { id: "student", phone: AUTH_SCENARIO_PHONES.student },
  { id: "teacher", phone: AUTH_SCENARIO_PHONES.approvedTeacher },
  { id: "admin", phone: AUTH_SCENARIO_PHONES.admin },
  { id: "superAdmin", phone: AUTH_SCENARIO_PHONES.superAdmin },
];

/** Demo-only role quick-login buttons for visual review; tree-shaken from production builds. */
export function DemoQuickLogin() {
  const { t } = useTranslation("demo");
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [pendingRole, setPendingRole] = useState<DemoRoleOption["id"] | null>(null);

  async function signInAs(option: DemoRoleOption): Promise<void> {
    if (pendingRole !== null) return;
    setPendingRole(option.id);
    try {
      clearAuthSession();
      queryClient.clear();
      const result = await login({ phone: option.phone, password: DEMO_MOCK_PASSWORD });
      setAuthenticatedUser(result.user);
      const destination = resolvePostLoginDestination(result.user, null);
      await navigate(destination, { replace: true });
    } finally {
      setPendingRole(null);
    }
  }

  return (
    <section
      aria-labelledby="demo-quick-login-heading"
      className="border-t border-border pt-4"
      data-demo-marker={DEMO_MARKERS.quickLogin}
    >
      <Stack className="gap-3">
        <div>
          <Heading id="demo-quick-login-heading" level={2} size="sm">
            {t("quickLogin.title")}
          </Heading>
          <Text size="sm" tone="muted">
            {t("quickLogin.subtitle")}
          </Text>
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {DEMO_ROLE_OPTIONS.map((option) => (
            <Button
              disabled={pendingRole !== null}
              fullWidth
              key={option.id}
              loading={pendingRole === option.id}
              onClick={() => void signInAs(option)}
              type="button"
              variant="secondary"
            >
              {t(`quickLogin.${option.id}`)}
            </Button>
          ))}
        </div>
      </Stack>
    </section>
  );
}
