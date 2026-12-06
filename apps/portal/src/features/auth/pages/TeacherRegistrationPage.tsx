import { useEffect } from "react";
import { useNavigate } from "react-router";
import { useTranslation } from "react-i18next";
import {
  Alert,
  Button,
  Checkbox,
  EditorialNote,
  FileDropzone,
  Link,
  MobileBackHeader,
  PasswordField,
  StickyBottomBar,
  Text,
  TextField,
  Textarea,
} from "@noldg/ui";
import { LanguageSwitcher } from "../../../shared/navigation/LanguageSwitcher";
import { ROUTE_PATHS } from "../../../shared/navigation/routes";
import { useLayoutMode } from "../../../shared/platform/useLayoutMode";
import { AuthPanel } from "../components/AuthPanel";
import { OfferingsPicker } from "../components/OfferingsPicker";
import { useTeacherRegistration } from "../hooks/useRegistration";
import {
  AUTH_BIO_MAX_LENGTH,
  AUTH_IMAGE_ACCEPT,
  AUTH_IMAGE_MAX_BYTES,
  isValidAuthImageFile,
} from "../constants";
import { translateAuthMessage } from "../utils/translate-error";
import { fieldErrorProps } from "../utils/field-error-props";

function formatMaximumFileSize(): number {
  return Math.floor(AUTH_IMAGE_MAX_BYTES / (1024 * 1024));
}

function TeacherIdentityFields({ state }: { state: ReturnType<typeof useTeacherRegistration> }) {
  const { t } = useTranslation("auth");
  const { errors } = state.form.formState;
  return (
    <>
      <TextField
        autoComplete="name"
        {...fieldErrorProps(errors.name)}
        id="teacher-name"
        label={t("teacher.name")}
        {...state.form.register("name")}
      />
      <TextField
        autoComplete="tel"
        {...fieldErrorProps(errors.phone)}
        id="teacher-phone"
        inputMode="tel"
        label={t("teacher.phone")}
        {...state.form.register("phone")}
      />
      <PasswordField
        autoComplete="new-password"
        {...fieldErrorProps(errors.password)}
        hideLabel={t("login.hidePassword")}
        hint={t("passwordHint")}
        id="teacher-password"
        label={t("teacher.password")}
        showLabel={t("login.showPassword")}
        {...state.form.register("password")}
      />
      <PasswordField
        autoComplete="new-password"
        {...fieldErrorProps(errors.passwordConfirmation)}
        hideLabel={t("login.hidePassword")}
        id="teacher-password-confirmation"
        label={t("teacher.confirmPassword")}
        showLabel={t("login.showPassword")}
        {...state.form.register("passwordConfirmation")}
      />
    </>
  );
}

function TeacherProfileAndOfferingsFields({
  state,
}: {
  state: ReturnType<typeof useTeacherRegistration>;
}) {
  const { t } = useTranslation("auth");
  const selectedFiles = state.selectedImage
    ? [{ name: state.selectedImage.name, size: `${Math.ceil(state.selectedImage.size / 1024)} KB` }]
    : [];

  const handleImageFiles = (files: FileList) => {
    const file = files.item(0);
    if (!file) return;
    if (!isValidAuthImageFile(file)) {
      state.form.resetField("image");
      state.form.setError("image", { type: "validate", message: "file" });
      state.setSelectedImage(undefined);
      return;
    }
    state.form.clearErrors("image");
    state.form.setValue("image", file, { shouldValidate: true });
    state.setSelectedImage(file);
  };

  return (
    <>
      <FileDropzone
        accept={AUTH_IMAGE_ACCEPT}
        description={t("teacher.photoDescription")}
        files={selectedFiles}
        label={t("teacher.photo")}
        maximumSize={t("teacher.photoLimit", { size: formatMaximumFileSize() })}
        onFilesSelected={handleImageFiles}
      />
      {state.form.formState.errors.image ? (
        <Text tone="danger">{t("teacher.photoError")}</Text>
      ) : null}
      <EditorialNote title={t("teacher.avatarNoteTitle")}>
        {t("teacher.avatarNoteBody")}
      </EditorialNote>
      <Textarea
        {...fieldErrorProps(state.form.formState.errors.bio)}
        id="teacher-bio"
        label={t("teacher.bio")}
        maxLength={AUTH_BIO_MAX_LENGTH}
        showCharacterCount
        {...state.form.register("bio")}
      />
      <OfferingsPicker
        {...(state.catalog ? { catalog: state.catalog } : {})}
        {...(state.form.formState.errors.offerings ? { error: t("validation.offerings") } : {})}
        offerings={state.offerings}
        onAdd={state.addOfferings}
        onRemove={state.removeOffering}
        onSubjectToggle={state.toggleSubject}
        onSystemChange={state.selectSystem}
        onTrackToggle={state.toggleTrack}
        subjectIds={state.selectedSubjectIds}
        system={state.selectedSystem}
        trackIds={state.selectedTrackIds}
      />
      <Checkbox
        checked={state.form.watch("acceptTerms") === true}
        id="teacher-terms"
        label={t("teacher.terms")}
        onCheckedChange={(checked) => {
          if (checked === true) state.form.setValue("acceptTerms", true, { shouldValidate: true });
          else state.form.resetField("acceptTerms");
        }}
      />
      {state.form.formState.errors.acceptTerms ? (
        <Text tone="danger">{t("validation.terms")}</Text>
      ) : null}
    </>
  );
}

/** Renders the teacher application form with separated mobile editorial flow and elevated desktop card. */
export function TeacherRegistrationPage() {
  const { t } = useTranslation(["auth", "common"]);
  const navigate = useNavigate();
  const layoutMode = useLayoutMode();
  const state = useTeacherRegistration();
  const error = state.errorKey ? translateAuthMessage(state.errorKey) : undefined;

  const loadCatalog = state.loadCatalog;
  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const submitButton = (
    <Button
      disabled={state.pending || state.unavailable}
      form="teacher-register-form"
      fullWidth
      loading={state.pending}
      size="lg"
      type="submit"
    >
      {t("auth:teacher.submit")}
    </Button>
  );

  return (
    <AuthPanel
      mobileHeader={
        <MobileBackHeader
          backLabel={t("common:back")}
          onBack={() => void navigate(ROUTE_PATHS.login)}
          title={t("auth:teacher.mobileHeader")}
          trailing={<LanguageSwitcher />}
        />
      }
      subtitle={t("auth:teacher.subtitle")}
      title={t("auth:teacher.title")}
    >
      {error ? <Alert tone="danger">{error}</Alert> : null}
      {state.unavailable ? (
        <Alert tone="warning">{t("auth:student.catalogUnavailable")}</Alert>
      ) : null}
      <form
        className={layoutMode === "mobile" ? "flex flex-col gap-4 pb-24" : "flex flex-col gap-4"}
        id="teacher-register-form"
        noValidate
        onSubmit={state.submit}
      >
        <TeacherIdentityFields state={state} />
        <TeacherProfileAndOfferingsFields state={state} />
        {layoutMode === "mobile" ? <StickyBottomBar>{submitButton}</StickyBottomBar> : submitButton}
      </form>
      {layoutMode !== "mobile" ? (
        <Link to={ROUTE_PATHS.register}>{t("auth:register.title")}</Link>
      ) : null}
    </AuthPanel>
  );
}
