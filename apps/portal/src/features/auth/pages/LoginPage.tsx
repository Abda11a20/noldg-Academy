import { useTranslation } from "react-i18next";
import { useLocation, useSearchParams } from "react-router";
import { Button, Icon, Link, PasswordField, TextField } from "@noldg/ui/shell";
import { LanguageSwitcher } from "../../../shared/navigation/LanguageSwitcher";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { ThemeSwitcher } from "../../../shared/navigation/ThemeSwitcher";
import { AuthPanel } from "../components/AuthPanel";
import { useLoginForm } from "../hooks/useLoginForm";
import { sanitizeReturnTo } from "../utils/return-to";
import { translateAuthMessage } from "../utils/translate-error";
import { LoginNotices } from "../components/LoginNotices";
import { fieldErrorProps } from "../utils/field-error-props";

/** Renders the editorial phone + password login screen matching the mobile sheet and desktop card. */
export function LoginPage() {
  const { t } = useTranslation("auth");
  const location = useLocation();
  const notice = location.state as {
    registered?: boolean;
    passwordReset?: boolean;
  } | null;
  const [searchParams] = useSearchParams();
  const { form, submit, pending, errorKey, secondsRemaining } = useLoginForm();
  const returnTo = sanitizeReturnTo(searchParams.get("returnTo"));
  const loginError = errorKey ? translateAuthMessage(errorKey) : undefined;
  const disabled = pending || secondsRemaining > 0;

  return (
    <AuthPanel
      brandAlt={t("brandAlt")}
      footer={
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-xs text-foreground-muted md:justify-start">
          <span className="inline-flex items-center gap-2">
            <Icon color="muted" name="messageCircle" size="sm" />
            <Link
              className="text-xs font-medium text-foreground-muted no-underline hover:text-foreground"
              to={ROUTE_PATHS.forgotPassword}
            >
              {t("login.helpWhatsapp")}
            </Link>
          </span>
          <Link className="text-xs text-foreground-muted no-underline" to={ROUTE_PATHS.privacy}>
            {t("login.privacy")}
          </Link>
          <Link className="text-xs text-foreground-muted no-underline" to={ROUTE_PATHS.terms}>
            {t("login.terms")}
          </Link>
        </div>
      }
      mobileHeader={
        <div className="flex items-center justify-end gap-2 px-5 pt-3">
          <ThemeSwitcher compact />
          <LanguageSwitcher />
        </div>
      }
      showBrandMark
      subtitle={t("login.subtitle")}
      title={t("login.title")}
    >
      <form className="flex flex-col gap-5" noValidate onSubmit={submit}>
        <LoginNotices
          error={loginError}
          passwordReset={notice?.passwordReset === true}
          registered={notice?.registered === true}
          returnTo={Boolean(returnTo)}
          secondsRemaining={secondsRemaining}
        />
        <TextField
          autoComplete="tel"
          {...fieldErrorProps(form.formState.errors.phone)}
          id="login-phone"
          inputMode="tel"
          label={t("login.phone")}
          {...form.register("phone")}
        />
        <PasswordField
          autoComplete="current-password"
          {...fieldErrorProps(form.formState.errors.password)}
          hideLabel={t("login.hidePassword")}
          id="login-password"
          label={t("login.password")}
          showLabel={t("login.showPassword")}
          {...form.register("password")}
        />
        <div className="flex justify-start">
          <Link
            className="border-b border-border-strong pb-0.5 text-xs font-medium text-foreground no-underline hover:text-link"
            to={ROUTE_PATHS.forgotPassword}
          >
            {t("login.forgotLink")}
          </Link>
        </div>
        <Button
          className="mt-2"
          disabled={disabled}
          fullWidth
          loading={pending}
          size="lg"
          type="submit"
        >
          {t("login.submit")}
        </Button>
      </form>
      <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-sm">
        <span className="inline-flex items-center gap-1.5 text-foreground-muted">
          <span>{t("login.registerPrompt")}</span>
          <Link
            className="border-b border-border-strong pb-0.5 text-sm font-bold text-foreground no-underline hover:text-link"
            to={ROUTE_PATHS.studentRegister}
          >
            {t("login.registerStudentCta")}
          </Link>
        </span>
        <Link className="text-xs font-medium text-foreground-muted" to={ROUTE_PATHS.register}>
          {t("login.registerTeacherCta")}
        </Link>
      </div>
    </AuthPanel>
  );
}
