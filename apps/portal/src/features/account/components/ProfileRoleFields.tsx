import { useTranslation } from "react-i18next";
import {
  Alert,
  Avatar,
  FileDropzone,
  Select,
  Textarea,
  TextField,
  type SelectedFile,
  type SelectOption,
} from "@noldg/ui";
import type { AuthUser } from "@noldg/api/contracts/auth";

export const MAX_PHOTO_BYTES = 5 * 1024 * 1024;
export const ALLOWED_PHOTO_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);
const PHOTO_ACCEPT = "image/jpeg,image/png,image/webp,image/gif";

export interface ProfileDraft {
  name: string;
  phone: string;
  parentPhone: string;
  trackId: string;
  bio: string;
}

function userInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? "")
      .join("") || "U"
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** Validates a selected teacher profile image against signup MIME and 5 MB limits. */
export function validateTeacherPhoto(file: File): "fileType" | "fileSize" | null {
  if (!ALLOWED_PHOTO_TYPES.has(file.type)) return "fileType";
  if (file.size > MAX_PHOTO_BYTES) return "fileSize";
  return null;
}

interface StudentProfileFieldsProps {
  draft: ProfileDraft;
  disabled: boolean;
  trackOptions: readonly SelectOption[];
  onChange: (next: ProfileDraft) => void;
}

/** Renders student-only parent phone and study track fields. */
export function StudentProfileFields({
  draft,
  disabled,
  trackOptions,
  onChange,
}: StudentProfileFieldsProps) {
  const { t } = useTranslation("account");
  return (
    <>
      <TextField
        disabled={disabled}
        id="account-parent-phone"
        label={t("profile.parentPhoneLabel")}
        onChange={(event) => onChange({ ...draft, parentPhone: event.target.value })}
        required
        value={draft.parentPhone}
      />
      {trackOptions.length > 0 ? (
        <Select
          disabled={disabled}
          id="account-track"
          label={t("profile.trackLabel")}
          onValueChange={(value) => onChange({ ...draft, trackId: value })}
          options={trackOptions}
          placeholder={t("profile.trackPlaceholder")}
          value={draft.trackId}
        />
      ) : null}
    </>
  );
}

interface TeacherProfileFieldsProps {
  user: AuthUser;
  draft: ProfileDraft;
  disabled: boolean;
  photo: File | null;
  photoError: string | null;
  onChange: (next: ProfileDraft) => void;
  onFilesSelected: (files: FileList) => void;
}

/** Renders teacher avatar preview, bio editor, and photo upload dropzone. */
export function TeacherProfileFields({
  user,
  draft,
  disabled,
  photo,
  photoError,
  onChange,
  onFilesSelected,
}: TeacherProfileFieldsProps) {
  const { t } = useTranslation("account");
  const selectedFiles: SelectedFile[] = photo
    ? [{ name: photo.name, size: formatFileSize(photo.size) }]
    : [];
  return (
    <>
      <div className="flex items-center gap-3">
        <Avatar
          initials={userInitials(draft.name || user.name)}
          label={draft.name || user.name}
          size="lg"
          {...(user.avatarUrl ? { remoteSrc: user.avatarUrl } : {})}
        />
      </div>
      <Textarea
        disabled={disabled}
        id="account-bio"
        label={t("profile.bioLabel")}
        onChange={(event) => onChange({ ...draft, bio: event.target.value })}
        required
        value={draft.bio}
      />
      <FileDropzone
        accept={PHOTO_ACCEPT}
        description={t("profile.photoDescription")}
        disabled={disabled}
        files={selectedFiles}
        label={t("profile.photoLabel")}
        maximumSize={t("profile.photoMaxSize")}
        onFilesSelected={onFilesSelected}
      />
      {photoError ? <Alert tone="danger">{photoError}</Alert> : null}
    </>
  );
}
