import { useState, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Button,
  CopyButton,
  Dialog,
  PasswordField,
  Stack,
  Text,
  TextField,
} from "@noldg/ui";
import { createAdminAccount } from "@noldg/api/endpoints/settings-audit";
import { AppError } from "@noldg/api/errors";
import {
  generateStrongPassword,
  validateCreateAdminDraft,
  type CreateAdminDraft,
  type CreateAdminErrors,
} from "../admin-password-utils";

const EMPTY_DRAFT: CreateAdminDraft = { name: "", email: "", phone: "", password: "" };

function mapCreateAdminServerError(
  error: unknown,
  messages: { emailTaken: string; phoneTaken: string; passwordTooLong: string; generic: string },
): CreateAdminErrors {
  if (error instanceof AppError) {
    if (error.code === "EMAIL_TAKEN") return { email: messages.emailTaken };
    if (error.code === "PHONE_TAKEN") return { phone: messages.phoneTaken };
    if (error.code === "PASSWORD_TOO_LONG") return { password: messages.passwordTooLong };
  }
  return { form: messages.generic };
}

function OneTimePasswordView({
  password,
  copied,
  onCopy,
  onDone,
}: {
  password: string;
  copied: boolean;
  onCopy: (value: string) => void;
  onDone: () => void;
}) {
  const { t } = useTranslation("adminAccounts");
  return (
    <Stack spacing="md">
      <Alert tone="warning">{t("create.createdNotice")}</Alert>
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border bg-surface-muted p-3">
        <code className="font-mono text-sm text-foreground" dir="ltr">
          {password}
        </code>
        <CopyButton
          copied={copied}
          copiedLabel={t("create.copied")}
          label={t("create.copyPassword")}
          onCopy={onCopy}
          value={password}
        />
      </div>
      <div className="flex justify-end">
        <Button onClick={onDone} variant="primary">
          {t("create.done")}
        </Button>
      </div>
    </Stack>
  );
}

function CreateAdminFormFields({
  draft,
  errors,
  pending,
  onFieldChange,
  onGenerate,
  onCancel,
  onSubmit,
}: {
  draft: CreateAdminDraft;
  errors: CreateAdminErrors;
  pending: boolean;
  onFieldChange: (key: keyof CreateAdminDraft, value: string) => void;
  onGenerate: () => void;
  onCancel: () => void;
  onSubmit: (event: FormEvent) => void;
}) {
  const { t } = useTranslation(["adminAccounts", "common"]);
  return (
    <form noValidate onSubmit={onSubmit}>
      <Stack spacing="md">
        {errors.form ? <Alert tone="danger">{errors.form}</Alert> : null}
        <TextField
          id="create-admin-name"
          label={t("adminAccounts:create.name")}
          onChange={(event) => onFieldChange("name", event.target.value)}
          value={draft.name}
          {...(errors.name ? { error: errors.name } : {})}
        />
        <TextField
          id="create-admin-email"
          label={t("adminAccounts:create.email")}
          onChange={(event) => onFieldChange("email", event.target.value)}
          value={draft.email}
          {...(errors.email ? { error: errors.email } : {})}
        />
        <TextField
          id="create-admin-phone"
          label={t("adminAccounts:create.phone")}
          onChange={(event) => onFieldChange("phone", event.target.value)}
          value={draft.phone}
          {...(errors.phone ? { error: errors.phone } : {})}
        />
        <Stack spacing="sm">
          <PasswordField
            hideLabel={t("common:hidePassword")}
            hint={t("adminAccounts:create.passwordHint")}
            id="create-admin-password"
            label={t("adminAccounts:create.password")}
            onChange={(event) => onFieldChange("password", event.target.value)}
            showLabel={t("common:showPassword")}
            value={draft.password}
            {...(errors.password ? { error: errors.password } : {})}
          />
          <div>
            <Button onClick={onGenerate} size="sm" type="button" variant="secondary">
              {t("adminAccounts:create.generatePassword")}
            </Button>
          </div>
        </Stack>
        <div className="flex flex-wrap justify-end gap-2">
          <Button onClick={onCancel} type="button" variant="secondary">
            {t("adminAccounts:create.cancel")}
          </Button>
          <Button disabled={pending} type="submit" variant="primary">
            {pending ? t("adminAccounts:create.submitting") : t("adminAccounts:create.submit")}
          </Button>
        </div>
        <Text tone="muted">{t("adminAccounts:create.passwordHint")}</Text>
      </Stack>
    </form>
  );
}

/** Modal dialog for creating an admin account with strong password generation and one-time reveal. */
export function CreateAdminDialog({
  open,
  onOpenChange,
  onCreated,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}) {
  const { t } = useTranslation(["adminAccounts", "common"]);
  const [draft, setDraft] = useState<CreateAdminDraft>(EMPTY_DRAFT);
  const [errors, setErrors] = useState<CreateAdminErrors>({});
  const [revealedPassword, setRevealedPassword] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  const mutation = useMutation({
    mutationFn: (input: CreateAdminDraft) => createAdminAccount(input),
    onSuccess: (_account, submitted) => {
      setRevealedPassword(submitted.password);
      setDraft(EMPTY_DRAFT);
      setErrors({});
      setCopied(false);
      onCreated();
    },
    onError: (error) => {
      setDraft((prev) => ({ ...prev, password: "" }));
      setErrors(
        mapCreateAdminServerError(error, {
          emailTaken: t("adminAccounts:create.errors.emailTaken"),
          phoneTaken: t("adminAccounts:create.errors.phoneTaken"),
          passwordTooLong: t("adminAccounts:create.errors.passwordTooLong"),
          generic: t("adminAccounts:create.errors.generic"),
        }),
      );
    },
  });

  function closeAndClear() {
    setDraft(EMPTY_DRAFT);
    setErrors({});
    setRevealedPassword(null);
    setCopied(false);
    onOpenChange(false);
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const validationErrors = validateCreateAdminDraft(draft, {
      nameRequired: t("adminAccounts:create.errors.nameRequired"),
      emailInvalid: t("adminAccounts:create.errors.emailInvalid"),
      phoneInvalid: t("adminAccounts:create.errors.phoneInvalid"),
      passwordShort: t("adminAccounts:create.errors.passwordShort"),
      passwordTooLong: t("adminAccounts:create.errors.passwordTooLong"),
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    const payload: CreateAdminDraft = {
      name: draft.name.trim(),
      email: draft.email.trim(),
      phone: draft.phone.trim(),
      password: draft.password,
    };
    setDraft((prev) => ({ ...prev, password: "" }));
    mutation.mutate(payload);
  }

  function copyOneTimePassword(value: string) {
    if (typeof navigator !== "undefined" && navigator.clipboard) {
      void navigator.clipboard.writeText(value).then(
        () => setCopied(true),
        () => undefined,
      );
    } else {
      setCopied(true);
    }
  }

  return (
    <Dialog
      closeLabel={t("adminAccounts:create.close")}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) closeAndClear();
      }}
      open={open}
      title={
        revealedPassword ? t("adminAccounts:create.createdTitle") : t("adminAccounts:create.title")
      }
    >
      {revealedPassword ? (
        <OneTimePasswordView
          copied={copied}
          onCopy={copyOneTimePassword}
          onDone={closeAndClear}
          password={revealedPassword}
        />
      ) : (
        <CreateAdminFormFields
          draft={draft}
          errors={errors}
          onCancel={closeAndClear}
          onFieldChange={(key, value) => {
            setDraft((prev) => ({ ...prev, [key]: value }));
            setErrors((prev) => ({ ...prev, [key]: undefined }));
          }}
          onGenerate={() => {
            setDraft((prev) => ({ ...prev, password: generateStrongPassword() }));
            setErrors((prev) => ({ ...prev, password: undefined }));
          }}
          onSubmit={handleSubmit}
          pending={mutation.isPending}
        />
      )}
    </Dialog>
  );
}
