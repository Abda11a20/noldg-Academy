import { useState } from "react";
import { useTranslation } from "react-i18next";
import {
  Badge,
  Button,
  Checkbox,
  EditorialRow,
  PasswordField,
  SectionHeader,
  SegmentedProgress,
  StickyBottomBar,
  Text,
  TextField,
} from "@noldg/ui";
import type { AcademicTrack } from "@noldg/api/contracts/auth";
import type { useStudentRegistration } from "../hooks/useRegistration";
import { fieldErrorProps } from "../utils/field-error-props";

interface StudentRegistrationMobileStepsProps {
  registration: ReturnType<typeof useStudentRegistration>;
  stage: string;
  stages: readonly string[];
  system: string;
  systems: readonly string[];
  tracks: AcademicTrack[];
  onStageChange: (stage: string) => void;
  onSystemChange: (system: string) => void;
}

function AcademicMobileStep({
  registration,
  stage,
  stages,
  system,
  systems,
  tracks,
  onStageChange,
  onSystemChange,
}: StudentRegistrationMobileStepsProps) {
  const { t } = useTranslation("auth");
  const { form, loading } = registration;
  const selectedTrack = form.watch("trackId");

  return (
    <div className="flex flex-col gap-5 pb-24">
      {loading ? <Text tone="muted">{t("student.catalogLoading")}</Text> : null}
      <div>
        <SectionHeader level={3} title={t("student.stage")} />
        <div className="mt-3 grid grid-cols-2 gap-2.5">
          {stages.map((value) => {
            const active = stage === value;
            return (
              <Button
                className="shadow-none"
                key={value}
                onClick={() => onStageChange(value)}
                size="md"
                variant={active ? "primary" : "secondary"}
              >
                {t(`stageNames.${value}`, { defaultValue: value })}
              </Button>
            );
          })}
        </div>
      </div>

      {systems.length > 0 ? (
        <div>
          <SectionHeader level={3} title={t("student.system")} />
          {systems.map((value) => {
            const active = system === value;
            return (
              <EditorialRow
                key={value}
                onClick={() => onSystemChange(value)}
                title={t(`systemNames.${value}`, { defaultValue: value })}
                trailing={
                  active ? (
                    <Badge className="bg-primary text-primary-foreground" tone="neutral">
                      {t("student.selectedTag")}
                    </Badge>
                  ) : null
                }
              />
            );
          })}
        </div>
      ) : null}

      {tracks.length > 0 ? (
        <div>
          <SectionHeader level={3} title={t("student.track")} />
          <div className="mt-3 grid grid-cols-3 gap-2.5">
            {tracks.map((track) => {
              const active = selectedTrack === track.id;
              return (
                <Button
                  className="h-auto min-h-14 whitespace-normal px-2 py-2.5 text-xs shadow-none"
                  key={track.id}
                  onClick={() => form.setValue("trackId", track.id, { shouldValidate: true })}
                  size="sm"
                  variant={active ? "primary" : "secondary"}
                >
                  {track.name}
                </Button>
              );
            })}
          </div>
          {form.formState.errors.trackId ? (
            <Text className="mt-2" size="sm" tone="danger">
              {t("validation.track")}
            </Text>
          ) : null}
        </div>
      ) : null}

      <div className="pt-2">
        <Checkbox
          checked={form.watch("acceptTerms") === true}
          id="student-terms-mobile"
          label={t("student.terms")}
          onCheckedChange={(checked) => {
            if (checked === true) form.setValue("acceptTerms", true, { shouldValidate: true });
            else form.resetField("acceptTerms");
          }}
        />
        {form.formState.errors.acceptTerms ? (
          <Text className="mt-1" size="sm" tone="danger">
            {t("validation.terms")}
          </Text>
        ) : null}
      </div>
    </div>
  );
}

/** Mobile 2-step editorial student registration matching the reference sheet (`النظام` rows + `الصف` button grid + sticky bottom CTA). */
export function StudentRegistrationMobileSteps(props: StudentRegistrationMobileStepsProps) {
  const { t } = useTranslation("auth");
  const { form, pending, unavailable, supportsStudentProfileFields } = props.registration;
  const totalSteps = supportsStudentProfileFields ? 2 : 1;
  const [step, setStep] = useState(1);

  const handleNext = async () => {
    const fields: Array<"name" | "phone" | "parentPhone" | "password" | "passwordConfirmation"> = [
      "name",
      "phone",
      "password",
      "passwordConfirmation",
    ];
    if (supportsStudentProfileFields) fields.push("parentPhone");
    const valid = await form.trigger(fields);
    if (valid) setStep(2);
  };

  return (
    <form className="flex flex-col gap-5" noValidate onSubmit={props.registration.submit}>
      <div className="space-y-2">
        <SegmentedProgress
          completed={step - 1}
          label={t("student.stepLabel", { step, total: totalSteps })}
          total={totalSteps}
        />
        <Text className="text-xs" size="sm" tone="muted">
          {t("student.stepLabel", { step, total: totalSteps })}
        </Text>
      </div>

      {step === 1 ? (
        <div className="flex flex-col gap-5 pb-24">
          <TextField
            autoComplete="name"
            {...fieldErrorProps(form.formState.errors.name)}
            id="student-name"
            label={t("student.name")}
            {...form.register("name")}
          />
          <TextField
            autoComplete="tel"
            {...fieldErrorProps(form.formState.errors.phone)}
            id="student-phone"
            inputMode="tel"
            label={t("student.phone")}
            {...form.register("phone")}
          />
          {supportsStudentProfileFields ? (
            <TextField
              autoComplete="tel"
              {...fieldErrorProps(form.formState.errors.parentPhone)}
              id="student-parent-phone"
              inputMode="tel"
              label={t("student.parentPhone")}
              {...form.register("parentPhone")}
            />
          ) : null}
          <PasswordField
            autoComplete="new-password"
            {...fieldErrorProps(form.formState.errors.password)}
            hideLabel={t("login.hidePassword")}
            hint={t("passwordHint")}
            id="student-password"
            label={t("student.password")}
            showLabel={t("login.showPassword")}
            {...form.register("password")}
          />
          <PasswordField
            autoComplete="new-password"
            {...fieldErrorProps(form.formState.errors.passwordConfirmation)}
            hideLabel={t("login.hidePassword")}
            id="student-password-confirmation"
            label={t("student.confirmPassword")}
            showLabel={t("login.showPassword")}
            {...form.register("passwordConfirmation")}
          />
        </div>
      ) : (
        <AcademicMobileStep {...props} />
      )}

      <StickyBottomBar>
        {step === 1 && totalSteps > 1 ? (
          <Button fullWidth onClick={() => void handleNext()} size="lg" type="button">
            {t("student.nextStep")}
          </Button>
        ) : (
          <div className="flex gap-2.5">
            {totalSteps > 1 ? (
              <Button className="flex-1" onClick={() => setStep(1)} size="lg" variant="secondary">
                {t("student.prevStep")}
              </Button>
            ) : null}
            <Button
              className="flex-[2]"
              disabled={pending || unavailable}
              loading={pending}
              size="lg"
              type="submit"
            >
              {t("student.submit")}
            </Button>
          </div>
        )}
      </StickyBottomBar>
    </form>
  );
}
