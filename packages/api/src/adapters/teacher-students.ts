import { z } from "zod";
import { AppError } from "../errors/app-error";
import {
  MyTeacherRatingSchema,
  SubmitTeacherRatingInputSchema,
  SubmitTeacherRatingResponseSchema,
  TeacherGrantListSchema,
  TeacherGrantSchema,
  TeacherStudentDetailSchema,
  TeacherStudentListSchema,
  type MyTeacherRating,
  type SubmitTeacherRatingInput,
  type SubmitTeacherRatingResponse,
  type TeacherGrant,
  type TeacherGrantList,
  type TeacherStudentDetail,
  type TeacherStudentList,
} from "../contracts/teacher-students";

const INVALID_RESPONSE = {
  code: "RESPONSE_VALIDATION_FAILED",
  status: 502,
  message_key: "errors:invalidResponse",
} as const;

const GRANT_ERROR_KEYS: Readonly<Record<string, string>> = {
  PRODUCT_NOT_OWNED_BY_TEACHER: "errors:productNotOwnedByTeacher",
  GRANT_ALREADY_EXISTS: "errors:grantAlreadyExists",
  STUDENT_NOT_FOUND: "errors:studentNotFound",
};

/** Legacy live rating response schema; explicitly ignores `comment` and never surfaces it. */
export const LegacyRatingSubmitWireSchema = z.object({
  data: z.object({
    stars: z.number().int().min(1).max(5),
    updatedAt: z.string().optional(),
    createdAt: z.string().optional(),
    comment: z.string().optional(),
  }),
  summary: z
    .object({
      ratingAverage: z.number().min(0).max(5).nullable().optional(),
      averageStars: z.number().min(0).max(5).nullable().optional(),
      ratingCount: z.number().int().nonnegative().optional(),
      totalRatings: z.number().int().nonnegative().optional(),
    })
    .optional(),
});

function throwInvalidResponse(details?: unknown): never {
  throw new AppError({ ...INVALID_RESPONSE, ...(details === undefined ? {} : { details }) });
}

/** Validates teacher student list payload while rejecting any student contact PII fields. */
export function adaptTeacherStudentList(payload: unknown): TeacherStudentList {
  const parsed = TeacherStudentListSchema.safeParse(payload);
  if (!parsed.success) throwInvalidResponse(parsed.error.issues);
  return parsed.data;
}

/** Validates teacher student detail payload while rejecting any student contact PII fields. */
export function adaptTeacherStudentDetail(payload: unknown): TeacherStudentDetail {
  const parsed = TeacherStudentDetailSchema.safeParse(payload);
  if (!parsed.success) throwInvalidResponse(parsed.error.issues);
  return parsed.data;
}

/** Validates teacher student grant list payload. */
export function adaptTeacherGrantList(payload: unknown): TeacherGrantList {
  const parsed = TeacherGrantListSchema.safeParse(payload);
  if (!parsed.success) throwInvalidResponse(parsed.error.issues);
  return parsed.data;
}

/** Validates a newly created teacher grant record. */
export function adaptTeacherGrant(payload: unknown): TeacherGrant {
  const parsed = TeacherGrantSchema.safeParse(payload);
  if (!parsed.success) throwInvalidResponse(parsed.error.issues);
  return parsed.data;
}

/** Maps grant creation errors to structured domain error codes. */
export function adaptTeacherGrantError(error: unknown): unknown {
  if (!(error instanceof AppError)) return error;
  const messageKey = GRANT_ERROR_KEYS[error.code];
  if (!messageKey) return error;
  return new AppError({
    code: error.code,
    status: error.status,
    message_key: messageKey,
    ...(error.details !== undefined ? { details: error.details } : {}),
  });
}

/** Builds a strictly stars-only payload — never forwards any comment field. */
export function buildStarOnlyRatingPayload(
  input: SubmitTeacherRatingInput & Record<string, unknown>,
): SubmitTeacherRatingInput {
  return SubmitTeacherRatingInputSchema.parse({ stars: input.stars });
}

function readLiveRatingSummary(summary: z.infer<typeof LegacyRatingSubmitWireSchema>["summary"]): {
  ratingAverage: number | null;
  ratingCount: number;
} {
  if (!summary) return { ratingAverage: null, ratingCount: 0 };
  const ratingCount = summary.ratingCount ?? summary.totalRatings ?? 0;
  const rawAverage = summary.ratingAverage ?? summary.averageStars ?? null;
  return {
    ratingAverage: ratingCount >= 3 && typeof rawAverage === "number" ? rawAverage : null,
    ratingCount,
  };
}

/** Adapts legacy `PUT /api/ratings/teachers/:teacherId` responses, ignoring any comment field. */
export function adaptLiveRatingSubmitResponse(
  raw: z.infer<typeof LegacyRatingSubmitWireSchema>,
): SubmitTeacherRatingResponse {
  const updatedAt = raw.data.updatedAt ?? raw.data.createdAt ?? new Date().toISOString();
  const rating: MyTeacherRating = MyTeacherRatingSchema.parse({
    stars: raw.data.stars,
    updatedAt,
  });
  return SubmitTeacherRatingResponseSchema.parse({
    rating,
    summary: readLiveRatingSummary(raw.summary),
  });
}

const LiveMyRatingEnvelopeSchema = z.object({
  data: z.object({
    myRating: z
      .object({
        stars: z.number().int().min(1).max(5),
        updatedAt: z.string().optional(),
        createdAt: z.string().optional(),
      })
      .nullable(),
  }),
});

/** Adapts both mock direct and live `{ data: { myRating } }` responses for a student's own rating. */
export function adaptMyTeacherRating(payload: unknown): MyTeacherRating | null {
  const direct = MyTeacherRatingSchema.safeParse(payload);
  if (direct.success) return direct.data;
  const enveloped = LiveMyRatingEnvelopeSchema.safeParse(payload);
  const rating = enveloped.success ? enveloped.data.data.myRating : null;
  if (!rating) return null;
  return MyTeacherRatingSchema.parse({
    stars: rating.stars,
    updatedAt: rating.updatedAt ?? rating.createdAt,
  });
}

/** Maps rating submission failures (including live 403 prose) to `RATING_NOT_ALLOWED`. */
export function adaptRatingError(error: unknown): unknown {
  if (!(error instanceof AppError)) return error;
  if (error.code === "RATING_NOT_ALLOWED" || error.status === 403) {
    return new AppError({
      code: "RATING_NOT_ALLOWED",
      status: 403,
      message_key: "errors:ratingNotAllowed",
    });
  }
  return error;
}
