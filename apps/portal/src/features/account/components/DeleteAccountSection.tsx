import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert, Button, ConfirmDialog, PasswordField, SectionHeader, Stack } from "@noldg/ui";
import { deleteMyAccount } from "@noldg/api/endpoints/account";
import { AppError } from "@noldg/api/errors";
import { clearAuthSession, useAuthSnapshot } from "../../../shared/auth/auth-store";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { clearNativePushRegistration } from "../../../shared/platform/push-bridge";

function mapDeleteAccountError(error: unknown): "incorrectPassword" | "forbidden" | "failed" {
  if (error instanceof AppError) {
    if (error.code === "PASSWORD_INCORRECT") return "incorrectPassword";
    if (error.code === "SELF_DELETE_FORBIDDEN" || error.status === 403) return "forbidden";
  }
  return "failed";
}

/** Renders the mandatory permanent self-service account deletion section (hidden for super_admin). */
export function DeleteAccountSection() {
  const { t } = useTranslation(["account", "common"]);
  const { user } = useAuthSnapshot();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [password, setPassword] = useState("");
  const [errorKey, setErrorKey] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const inFlightRef = useRef(false);

  if (!user || user.role === "super_admin") return null;

  const handleRequestDelete = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlightRef.current) return;
    setErrorKey(null);
    if (!password.trim()) {
      setErrorKey("passwordRequired");
      return;
    }
    setConfirmOpen(true);
  };

  const executeDeletion = async () => {
    if (inFlightRef.current) return;
    const submittedPassword = password;
    setConfirmOpen(false);
    setPassword("");
    setErrorKey(null);
    inFlightRef.current = true;
    setPending(true);
    try {
      await clearNativePushRegistration();
      await deleteMyAccount(submittedPassword);
      clearAuthSession();
      queryClient.clear();
      await navigate(ROUTE_PATHS.login, { replace: true });
    } catch (error) {
      setErrorKey(mapDeleteAccountError(error));
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  };

  return (
    <section className="mt-6 border-t border-border pt-6">
      <Stack spacing="md">
        <SectionHeader
          subtitle={t("account:deleteAccount.subtitle")}
          title={t("account:deleteAccount.title")}
        />
        <Alert title={t("account:deleteAccount.warningTitle")} tone="warning">
          {t("account:deleteAccount.warningBody")}
        </Alert>
        {errorKey ? (
          <Alert tone="danger">
            {t(`account:deleteAccount.errors.${errorKey}` as "account:deleteAccount.errors.failed")}
          </Alert>
        ) : null}
        <form className="flex flex-col gap-4" noValidate onSubmit={handleRequestDelete}>
          <PasswordField
            autoComplete="current-password"
            disabled={pending}
            hideLabel={t("common:hidePassword")}
            id="delete-account-password"
            label={t("account:deleteAccount.passwordLabel")}
            onChange={(event) => setPassword(event.target.value)}
            required
            showLabel={t("common:showPassword")}
            value={password}
          />
          <div className="flex justify-end">
            <Button disabled={pending} loading={pending} size="lg" type="submit" variant="danger">
              {t("account:deleteAccount.submitButton")}
            </Button>
          </div>
        </form>
      </Stack>

      <ConfirmDialog
        cancelLabel={t("account:deleteAccount.cancel")}
        closeLabel={t("account:deleteAccount.close")}
        confirmLabel={t("account:deleteAccount.confirmAction")}
        description={t("account:deleteAccount.confirmBody")}
        onConfirm={() => void executeDeletion()}
        onOpenChange={setConfirmOpen}
        open={confirmOpen}
        title={t("account:deleteAccount.confirmTitle")}
      />
    </section>
  );
}
