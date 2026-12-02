import { useTranslation } from "react-i18next";
import { Button, Link, Stack } from "@noldg/ui";
import { AuthPanel } from "../components/AuthPanel";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";

/** Lets visitors choose student registration or teacher application. */
export function RegisterChoicePage() {
  const { t } = useTranslation("auth");
  return (
    <AuthPanel
      brandAlt={t("brandAlt")}
      showBrandMark
      subtitle={t("register.subtitle")}
      title={t("register.title")}
    >
      <Stack className="gap-4">
        <Button fullWidth size="lg" to={ROUTE_PATHS.studentRegister}>
          {t("register.student")}
        </Button>
        <Button fullWidth size="lg" to={ROUTE_PATHS.teacherRegister} variant="secondary">
          {t("register.teacher")}
        </Button>
        <div className="border-t border-border pt-4">
          <Link className="text-sm font-medium" to={ROUTE_PATHS.login}>
            {t("register.loginLink")}
          </Link>
        </div>
      </Stack>
    </AuthPanel>
  );
}
