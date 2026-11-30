import { useRef, useState, type FormEvent } from "react";
import { useNavigate } from "react-router";
import { useQueryClient } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert, Button, Card, CardBody, Heading, PasswordField, Stack, Text } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import { AUTH_PASSWORD_MAX_BYTES } from "@noldg/api/constants/auth";
import { AuthPasswordSchema } from "@noldg/api/contracts/auth";
import { changePassword } from "@noldg/api/endpoints/account";
import { AppError } from "@noldg/api/errors";
import { apiMode } from "@noldg/api/mocks/mode";
import { clearAuthSession } from "../../../shared/auth/auth-store";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";

function validatePasswordChange(
  currentPassword: string,
  newPassword: string,
  confirmPassword: string,
): "currentRequired" | "tooLong" | "weak" | "mismatch" | null {
  if (!currentPassword) return "currentRequired";
  if (new TextEncoder().encode(newPassword).length > AUTH_PASSWORD_MAX_BYTES) return "tooLong";
  if (!AuthPasswordSchema.safeParse(newPassword).success) return "weak";
  if (newPassword !== confirmPassword) return "mismatch";
  return null;
}

function mapChangePasswordError(error: unknown): "incorrectCurrent" | "tooLong" | "changeFailed" {
  if (error instanceof AppError) {
    if (error.code === "PASSWORD_INCORRECT") return "incorrectCurrent";
    if (error.code === "PASSWORD_TOO_LONG") return "tooLong";
  }
  return "changeFailed";
}

/** Renders the authenticated password-change form with 72-byte validation and field clearing. */
export function SecurityTab() {
  const { t } = useTranslation(["account", "common"]);
  const canChange = capabilities.changePassword;
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [succeeded, setSucceeded] = useState(false);
  const [pending, setPending] = useState(false);
  const inFlightRef = useRef(false);

  const clearFields = () => {
    setCurrentPassword("");
    setNewPassword("");
    setConfirmPassword("");
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!canChange || inFlightRef.current) return;
    setErrorMessage(null);
    setSucceeded(false);

    const validationError = validatePasswordChange(currentPassword, newPassword, confirmPassword);
    if (validationError) {
      setErrorMessage(t(`account:security.errors.${validationError}`));
      return;
    }

    const payload = { currentPassword, newPassword };
    clearFields();
    inFlightRef.current = true;
    setPending(true);
    try {
      await changePassword(payload);
      if (apiMode === "live") {
        // The live backend revokes every session after a password change.
        clearAuthSession();
        queryClient.clear();
        await navigate(ROUTE_PATHS.login, { replace: true });
        return;
      }
      setSucceeded(true);
    } catch (error) {
      const key = mapChangePasswordError(error);
      setErrorMessage(t(`account:security.errors.${key}`));
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  };

  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Stack spacing="sm">
            <Heading level={2} size="md">
              {t("account:security.title")}
            </Heading>
            <Text size="sm" tone="muted">
              {t("account:security.subtitle")}
            </Text>
          </Stack>

          {!canChange ? <Alert tone="info">{t("account:security.unavailable")}</Alert> : null}
          {succeeded ? <Alert tone="success">{t("account:security.changedSuccess")}</Alert> : null}
          {errorMessage ? <Alert tone="danger">{errorMessage}</Alert> : null}

          <form
            className="flex flex-col gap-4"
            noValidate
            onSubmit={(event) => void handleSubmit(event)}
          >
            <PasswordField
              autoComplete="current-password"
              disabled={!canChange || pending}
              hideLabel={t("common:hidePassword")}
              id="account-current-password"
              label={t("account:security.currentPasswordLabel")}
              onChange={(event) => setCurrentPassword(event.target.value)}
              required
              showLabel={t("common:showPassword")}
              value={currentPassword}
            />
            <PasswordField
              autoComplete="new-password"
              disabled={!canChange || pending}
              hideLabel={t("common:hidePassword")}
              id="account-new-password"
              label={t("account:security.newPasswordLabel")}
              onChange={(event) => setNewPassword(event.target.value)}
              required
              showLabel={t("common:showPassword")}
              value={newPassword}
            />
            <PasswordField
              autoComplete="new-password"
              disabled={!canChange || pending}
              hideLabel={t("common:hidePassword")}
              id="account-confirm-password"
              label={t("account:security.confirmPasswordLabel")}
              onChange={(event) => setConfirmPassword(event.target.value)}
              required
              showLabel={t("common:showPassword")}
              value={confirmPassword}
            />
            <div className="flex justify-end">
              <Button disabled={!canChange || pending} loading={pending} type="submit">
                {t("account:security.submitButton")}
              </Button>
            </div>
          </form>
        </Stack>
      </CardBody>
    </Card>
  );
}
