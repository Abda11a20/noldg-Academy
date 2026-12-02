import {
  AcademicSubjectSchema,
  AcademicTrackSchema,
  TeacherApplicationSchema,
  type AcademicSubject,
  type AcademicTrack,
  type AcademicSystem,
  type AcademicStage,
  type TeacherApplication,
} from "../contracts/admin";
import { normalizeLegacyIds } from "../http/normalize-legacy-ids";

const legacySystems: Record<string, AcademicSystem> = {
  al_azhar: "azhar",
  egyptian_baccalaureate: "egyptian_bacc",
  general: "general",
  languages: "languages",
  american_diploma: "american_diploma",
};
const legacyStages: Record<string, AcademicStage> = { preparatory: "prep", secondary: "secondary" };

function unwrapData(value: unknown): unknown {
  if (!value || typeof value !== "object" || !("data" in value)) return value;
  return value.data;
}

/** Maps one legacy academic track to the target contract without changing UI code.
 * @param value Current backend or target track value.
 * @returns Validated target track.
 */
export function adaptAcademicTrack(value: unknown, mode: "mock" | "live" = "mock"): AcademicTrack {
  if (mode === "mock") return AcademicTrackSchema.parse(value);
  const record = normalizeLegacyIds(value) as Record<string, unknown>;
  const active =
    typeof record.isActive === "boolean"
      ? record.isActive
      : typeof record.active === "boolean"
        ? record.active
        : true;
  return AcademicTrackSchema.parse({
    ...record,
    system: legacySystems[String(record.system)],
    stage: legacyStages[String(record.stage)],
    active,
  });
}

/** Maps a legacy academic subject to the target contract.
 * @param value Current backend or target subject value.
 * @returns Validated target subject.
 */
export function adaptAcademicSubject(
  value: unknown,
  mode: "mock" | "live" = "mock",
): AcademicSubject {
  if (mode === "mock") return AcademicSubjectSchema.parse(value);
  const record = normalizeLegacyIds(value) as Record<string, unknown>;
  const active =
    typeof record.isActive === "boolean"
      ? record.isActive
      : typeof record.active === "boolean"
        ? record.active
        : true;
  return AcademicSubjectSchema.parse({ ...record, active });
}

function nestedRecord(value: unknown): Record<string, unknown> | undefined {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : undefined;
}

function mapLegacyOffering(entry: unknown) {
  const offering = entry as Record<string, unknown>;
  const track = nestedRecord(offering.trackId);
  const subject = nestedRecord(offering.subjectId);
  return {
    trackId: String(track?.id ?? offering.trackId),
    subjectId: String(subject?.id ?? offering.subjectId),
    ...(track ? { track: adaptAcademicTrack(track, "live") } : {}),
    ...(subject ? { subject: adaptAcademicSubject(subject, "live") } : {}),
  };
}

function applicationOwner(
  profile: Record<string, unknown>,
  fallback?: { id: string; name: string; phone: string },
): Record<string, unknown> {
  const owner = nestedRecord(profile.userId) ?? fallback;
  if (!owner)
    throw new Error("Teacher profile owner is required to normalize the current response.");
  return owner;
}

function applicationOfferings(profile: Record<string, unknown>) {
  return Array.isArray(profile.offerings) ? profile.offerings.map(mapLegacyOffering) : [];
}

function mapStatusHistory(profile: Record<string, unknown>, fallbackStatus: unknown) {
  if (Array.isArray(profile.statusHistory) && profile.statusHistory.length > 0) {
    return profile.statusHistory.flatMap((entry) => {
      const item = nestedRecord(entry);
      if (!item || typeof item.status !== "string") return [];
      const occurredAt = item.occurredAt ?? item.reviewedAt ?? profile.createdAt;
      if (typeof occurredAt !== "string") return [];
      return [
        {
          status: item.status,
          occurredAt,
          ...(typeof item.reason === "string" && item.reason ? { reason: item.reason } : {}),
        },
      ];
    });
  }
  return [
    {
      status: fallbackStatus,
      occurredAt: profile.reviewedAt ?? profile.createdAt,
      ...(typeof profile.rejectionReason === "string" && profile.rejectionReason
        ? { reason: profile.rejectionReason }
        : {}),
    },
  ];
}

function normalizeLegacyApplication(
  value: unknown,
  fallback?: { id: string; name: string; phone: string },
) {
  const profile = normalizeLegacyIds(value) as Record<string, unknown>;
  const user = applicationOwner(profile, fallback);
  const profileImage = nestedRecord(profile.profileImage);
  const phone = typeof user.phone === "string" ? user.phone : "";
  const status = profile.approvalStatus;
  const imageUrl =
    typeof profileImage?.url === "string"
      ? profileImage.url
      : typeof profileImage?.secure_url === "string"
        ? profileImage.secure_url
        : undefined;
  return {
    id: profile.id,
    userId: { id: user.id, name: user.name, phone },
    name: user.name,
    phone,
    bio: profile.bio ?? "",
    ...(imageUrl ? { imageUrl } : {}),
    status,
    ...(typeof profile.rejectionReason === "string"
      ? { rejectionReason: profile.rejectionReason }
      : {}),
    submittedAt: profile.createdAt,
    ...(typeof profile.reviewedAt === "string" ? { reviewedAt: profile.reviewedAt } : {}),
    statusHistory: mapStatusHistory(profile, status),
    offerings: applicationOfferings(profile),
  };
}

/** Maps current teacher profile fields into the target application contract.
 * @param value Current backend or target profile value.
 * @returns Validated target application.
 */
export function adaptTeacherApplication(
  value: unknown,
  mode: "mock" | "live" = "mock",
  owner?: { id: string; name: string; phone: string },
): TeacherApplication {
  if (mode === "mock") return TeacherApplicationSchema.parse(value);
  return TeacherApplicationSchema.parse(normalizeLegacyApplication(value, owner));
}

/** Extracts response data for endpoints whose backend wraps values in `{ data }`.
 * @param value Raw response payload.
 * @returns Inner data payload when present.
 */
export function unwrapAdminData(value: unknown): unknown {
  return unwrapData(value);
}
