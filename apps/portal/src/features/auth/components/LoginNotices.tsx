import { Alert, Text } from "@noldg/ui/shell";
import { useTranslation } from "react-i18next";

export interface LoginNoticesProps {
  registered: boolean;
  passwordReset: boolean;
  returnTo: boolean;
  error?: string | undefined;
  secondsRemaining: number;
}

/** Renders translated one-time login status messages and cooldown information. @param props Flow results without credentials. */
export function LoginNotices({
  registered,
  passwordReset,
  returnTo,
  error,
  secondsRemaining,
}: LoginNoticesProps) {
  const { t } = useTranslation("auth");
  return (
    <>
      {registered ? <Alert tone="success">{t("student.success")}</Alert> : null}
      {passwordReset ? <Alert tone="success">{t("reset.success")}</Alert> : null}
      {returnTo ? <Text tone="muted">{t("login.returnTo")}</Text> : null}
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {secondsRemaining > 0 ? (
        <Alert tone="warning">{t("login.rateLimit", { seconds: secondsRemaining })}</Alert>
      ) : null}
    </>
  );
}
