import { useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import { useTranslation } from "react-i18next";
import { Alert, Button, Card, CardBody, ConfirmDialog, Heading, Stack, TextField } from "@noldg/ui";
import { capabilities } from "@noldg/api/config/capabilities";
import type { AuthUser } from "@noldg/api/contracts/auth";
import { getPublicCatalog } from "@noldg/api/endpoints/auth";
import { updateMyProfile, updateMyTeacherProfile } from "@noldg/api/endpoints/account";
import { setAuthenticatedUser } from "../../../shared/auth/auth-store";
import { normalizeArabicDigits } from "../../../shared/normalize-arabic-digits";
import {
  StudentProfileFields,
  TeacherProfileFields,
  validateTeacherPhoto,
  type ProfileDraft,
} from "./ProfileRoleFields";

function validateDraft(user: AuthUser, draft: ProfileDraft): string | null {
  if (!draft.name.trim()) return "nameRequired";
  if (!draft.phone.trim()) return "phoneRequired";
  if (user.role === "student" && !draft.parentPhone.trim()) return "parentPhoneRequired";
  if (user.role === "teacher" && !draft.bio.trim()) return "bioRequired";
  return null;
}

async function saveTeacherProfile(
  user: AuthUser,
  draft: ProfileDraft,
  photo: File | null,
): Promise<AuthUser> {
  const phone = normalizeArabicDigits(draft.phone.trim());
  const result = await updateMyTeacherProfile({
    name: draft.name.trim(),
    phone,
    bio: draft.bio.trim(),
    ...(photo ? { image: photo } : {}),
  });
  return {
    ...user,
    name: result.name ?? draft.name.trim(),
    phone: result.phone ?? phone,
    bio: result.bio ?? draft.bio.trim(),
    ...(result.avatarUrl ? { avatarUrl: result.avatarUrl } : {}),
  };
}

function buildStudentExtras(user: AuthUser, draft: ProfileDraft) {
  if (user.role !== "student") return {};
  const parentPhone = draft.parentPhone.trim();
  const trackId = draft.trackId;
  return {
    ...(parentPhone ? { parentPhone: normalizeArabicDigits(parentPhone) } : {}),
    ...(trackId ? { trackId } : {}),
  };
}

async function saveStandardProfile(user: AuthUser, draft: ProfileDraft): Promise<AuthUser> {
  const phone = normalizeArabicDigits(draft.phone.trim());
  const extras = buildStudentExtras(user, draft);
  const updated = await updateMyProfile({ name: draft.name.trim(), phone, ...extras });
  return {
    ...user,
    name: updated.name || draft.name.trim(),
    phone: updated.phone ?? phone,
    ...extras,
  };
}

function initialDraft(user: AuthUser): ProfileDraft {
  return {
    name: user.name,
    phone: user.phone ?? "",
    parentPhone: user.parentPhone ?? "",
    trackId: user.trackId ?? "",
    bio: user.bio ?? "",
  };
}

function ProfileStatusAlerts({
  canEdit,
  saved,
  formError,
}: {
  canEdit: boolean;
  saved: boolean;
  formError: string | null;
}) {
  const { t } = useTranslation("account");
  return (
    <>
      {!canEdit ? <Alert tone="info">{t("profile.unavailable")}</Alert> : null}
      {saved ? <Alert tone="success">{t("profile.savedSuccess")}</Alert> : null}
      {formError ? <Alert tone="danger">{formError}</Alert> : null}
    </>
  );
}

/** Renders the role-specific profile editing form with track-change confirmation for students. */
export function ProfileTab({ user }: { user: AuthUser }) {
  const { t } = useTranslation("account");
  const isTeacher = user.role === "teacher";
  const isStudent = user.role === "student";
  const canEdit = isTeacher ? capabilities.teacherProfileUpdate : capabilities.profileUpdate;

  const [draft, setDraft] = useState<ProfileDraft>(() => initialDraft(user));
  const [photo, setPhoto] = useState<File | null>(null);
  const [photoError, setPhotoError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [confirmTrackOpen, setConfirmTrackOpen] = useState(false);
  const [pending, setPending] = useState(false);
  const inFlightRef = useRef(false);

  const catalogQuery = useQuery({
    queryKey: ["account", "public-catalog"],
    queryFn: () => getPublicCatalog(),
    enabled: isStudent && capabilities.publicCatalog,
  });
  const trackOptions = (catalogQuery.data?.tracks ?? []).map((track) => ({
    value: track.id,
    label: track.name,
  }));

  const executeSave = async () => {
    if (inFlightRef.current) return;
    inFlightRef.current = true;
    setPending(true);
    setFormError(null);
    setSaved(false);
    try {
      const updatedUser = isTeacher
        ? await saveTeacherProfile(user, draft, photo)
        : await saveStandardProfile(user, draft);
      setAuthenticatedUser(updatedUser);
      setPhoto(null);
      setSaved(true);
    } catch {
      setFormError(t("profile.errors.saveFailed"));
    } finally {
      inFlightRef.current = false;
      setPending(false);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSaved(false);
    const errorKey = validateDraft(user, draft);
    if (errorKey) {
      setFormError(t(`profile.errors.${errorKey}` as "profile.errors.nameRequired"));
      return;
    }
    if (photoError) return;
    const trackChanged =
      isStudent && Boolean(draft.trackId) && draft.trackId !== (user.trackId ?? "");
    if (trackChanged) {
      setConfirmTrackOpen(true);
      return;
    }
    void executeSave();
  };

  const handleFilesSelected = (files: FileList) => {
    const selected = files[0];
    if (!selected) return;
    const errorKey = validateTeacherPhoto(selected);
    setPhoto(errorKey ? null : selected);
    setPhotoError(errorKey ? t(`profile.errors.${errorKey}`) : null);
  };

  const disabled = !canEdit || pending;

  return (
    <Card>
      <CardBody>
        <Stack spacing="md">
          <Heading level={2} size="md">
            {t("profile.title")}
          </Heading>
          <ProfileStatusAlerts canEdit={canEdit} formError={formError} saved={saved} />

          <form className="flex flex-col gap-4" noValidate onSubmit={handleSubmit}>
            <TextField
              disabled
              hint={t("profile.emailReadOnlyHint")}
              id="account-email"
              label={t("profile.emailLabel")}
              value={user.email}
            />
            <TextField
              disabled={disabled}
              id="account-name"
              label={t("profile.nameLabel")}
              onChange={(event) => setDraft({ ...draft, name: event.target.value })}
              required
              value={draft.name}
            />
            <TextField
              disabled={disabled}
              id="account-phone"
              label={t("profile.phoneLabel")}
              onChange={(event) => setDraft({ ...draft, phone: event.target.value })}
              required
              value={draft.phone}
            />
            {isStudent ? (
              <StudentProfileFields
                disabled={disabled}
                draft={draft}
                onChange={setDraft}
                trackOptions={trackOptions}
              />
            ) : null}
            {isTeacher ? (
              <TeacherProfileFields
                disabled={disabled}
                draft={draft}
                onChange={setDraft}
                onFilesSelected={handleFilesSelected}
                photo={photo}
                photoError={photoError}
                user={user}
              />
            ) : null}
            <div className="flex justify-end">
              <Button disabled={disabled} loading={pending} type="submit">
                {t("profile.saveButton")}
              </Button>
            </div>
          </form>

          <ConfirmDialog
            cancelLabel={t("profile.cancel")}
            closeLabel={t("profile.close")}
            confirmLabel={t("profile.trackConfirmAction")}
            description={t("profile.trackConfirmBody")}
            onConfirm={() => {
              setConfirmTrackOpen(false);
              void executeSave();
            }}
            onOpenChange={setConfirmTrackOpen}
            open={confirmTrackOpen}
            title={t("profile.trackConfirmTitle")}
          />
        </Stack>
      </CardBody>
    </Card>
  );
}
