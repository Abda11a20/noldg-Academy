import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import { Alert, Button, Link, MobileBackHeader, Stack } from "@noldg/ui";
import { LanguageSwitcher } from "../../../shared/navigation/LanguageSwitcher";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { AuthPanel } from "../components/AuthPanel";
import { StudentRegistrationFields } from "../components/StudentRegistrationFields";
import { StudentRegistrationMobileSteps } from "../components/StudentRegistrationMobileSteps";
import { useStudentRegistration } from "../hooks/useRegistration";
import { translateAuthMessage } from "../utils/translate-error";

/** Renders separated mobile (2-step editorial picker) and desktop (single-form card) student signup flows. */
export function StudentRegistrationPage() {
  const { t } = useTranslation(["auth", "common"]);
  const navigate = useNavigate();
  const layoutMode = useLayoutMode();
  const [stage, setStage] = useState("");
  const [system, setSystem] = useState("");
  const registration = useStudentRegistration();
  const allTracks = registration.catalog?.tracks ?? [];
  const stages = [...new Set(allTracks.map((track) => track.stage))];
  const systemsForStage = stage
    ? [...new Set(allTracks.filter((track) => track.stage === stage).map((track) => track.system))]
    : [];
  const tracks = allTracks.filter((track) => track.stage === stage && track.system === system);
  const serverError = registration.errorKey
    ? translateAuthMessage(registration.errorKey)
    : undefined;
  const loadCatalog = registration.loadCatalog;

  const changeStage = (value: string) => {
    setStage(value);
    setSystem("");
    registration.form.setValue("trackId", "", { shouldValidate: true });
  };
  const changeSystem = (value: string) => {
    setSystem(value);
    registration.form.setValue("trackId", "", { shouldValidate: true });
  };

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const sharedFormProps = {
    onStageChange: changeStage,
    onSystemChange: changeSystem,
    registration,
    stage,
    stages,
    system,
    systems: systemsForStage,
    tracks,
  };

  return (
    <AuthPanel
      mobileHeader={
        <MobileBackHeader
          backLabel={t("common:back")}
          onBack={() => void navigate(ROUTE_PATHS.login)}
          title={t("auth:student.mobileHeader")}
          trailing={<LanguageSwitcher />}
        />
      }
      subtitle={t("auth:student.subtitle")}
      title={t("auth:student.title")}
    >
      {serverError ? <Alert tone="danger">{serverError}</Alert> : null}
      {registration.unavailable ? (
        <Alert
          action={
            <Button onClick={() => void loadCatalog()} size="sm" variant="secondary">
              {t("auth:student.catalogRetry")}
            </Button>
          }
          tone="warning"
        >
          {t("auth:student.catalogUnavailable")}
        </Alert>
      ) : null}
      {layoutMode === "mobile" ? (
        <StudentRegistrationMobileSteps {...sharedFormProps} />
      ) : (
        <StudentRegistrationFields {...sharedFormProps} />
      )}
      {layoutMode !== "mobile" ? (
        <Stack className="gap-2">
          <Link to={ROUTE_PATHS.register}>{t("auth:register.title")}</Link>
          <Link to={ROUTE_PATHS.login}>{t("auth:register.loginLink")}</Link>
        </Stack>
      ) : null}
    </AuthPanel>
  );
}
