import {
  adaptCourse,
  adaptLesson,
  adaptUploadTicket,
  unwrapCatalogData,
} from "../../adapters/catalog";
import { AppError } from "../../errors/app-error";
import { capabilities } from "../../config/capabilities";
import { request } from "../../http/client";
import {
  CatalogLessonSchema,
  CourseListSchema,
  LessonArchiveDownloadSchema,
  LessonInputSchema,
  LessonListSchema,
  type CatalogLesson,
  type LessonInput,
} from "../../contracts/catalog";
import type { ListUrlState } from "../../contracts/common";
import { apiMode } from "../../mocks/mode";
import {
  asArray,
  catalogListPath,
  liveLessonBody,
  requireCapability,
  serverCoursePage,
  signalOption,
  unknownResponseSchema,
} from "./common";
import {
  createLessonProduct,
  getProductPricing,
  listTeacherProducts,
  updatePackageProduct,
} from "./products";
export { getBrowseTeacher, listBrowseTeachers } from "./browse";

const DEFAULT_PAGE = 1;
const COURSE_LOOKUP_PAGE_SIZE = 100;

function findLessonOnPages(
  courseId: string,
  lessonId: string,
  signal?: AbortSignal,
): Promise<CatalogLesson | undefined> {
  return (async () => {
    let page = DEFAULT_PAGE;
    let lesson: CatalogLesson | undefined;
    let hasNextPage = true;
    while (hasNextPage && !lesson) {
      const state: ListUrlState = {
        page,
        pageSize: COURSE_LOOKUP_PAGE_SIZE,
        search: "",
        filters: {},
      };
      const result = await listCourseLessons(courseId, state, signal);
      lesson = result.items.find((item) => item.id === lessonId);
      hasNextPage = result.items.length > 0 && page * COURSE_LOOKUP_PAGE_SIZE < result.total;
      page += 1;
    }
    return lesson;
  })();
}

async function addServerPrice(lesson: CatalogLesson, signal?: AbortSignal): Promise<CatalogLesson> {
  const product = (await listTeacherProducts(signal)).find(
    ({ product: item }) => item.lessonId === lesson.id,
  );
  if (!product) return lesson;
  let currentStudentPrice = product.pricing.currentPrice;
  if (product.product.status === "active") {
    try {
      currentStudentPrice = (await getProductPricing(product.product.id, signal)).pricing
        .currentPrice;
    } catch (error) {
      if (!(error instanceof AppError) || error.status !== 409) throw error;
    }
  }
  return CatalogLessonSchema.parse({
    ...lesson,
    price: product.product.price,
    ...(currentStudentPrice === undefined ? {} : { currentStudentPrice }),
  });
}

/** Lists a teacher's courses and normalizes the current backend response shape. */
export async function listTeacherCourses(state: ListUrlState, signal?: AbortSignal) {
  const path = catalogListPath("courses/my", state);
  const payload = await request(path, unknownResponseSchema, signalOption(signal));
  if (apiMode === "mock") return CourseListSchema.parse(payload);
  const items = asArray(unwrapCatalogData(payload)).map((item) => adaptCourse(item, apiMode));
  return CourseListSchema.parse(serverCoursePage(payload, items, state));
}

/** Lists and filters lessons for one course, normalizing current backend lesson records. */
export async function listCourseLessons(
  courseId: string,
  state: ListUrlState,
  signal?: AbortSignal,
) {
  const payload = await request(
    catalogListPath(`lessons/courses/${encodeURIComponent(courseId)}`, state),
    unknownResponseSchema,
    signalOption(signal),
  );
  if (apiMode === "mock") return LessonListSchema.parse(payload);
  const items = asArray(unwrapCatalogData(payload)).map((item) => adaptLesson(item, apiMode));
  return LessonListSchema.parse(serverCoursePage(payload, items, state));
}

async function publishAndPriceLiveLesson(
  courseId: string,
  lesson: CatalogLesson,
  values: LessonInput,
): Promise<CatalogLesson> {
  let saved = lesson;
  if (apiMode === "live" && values.status === "published" && saved.status !== "published") {
    saved = await updateCourseLessonStatus(saved.id, "published");
  }
  if (
    values.access === "paid" &&
    values.price !== undefined &&
    (saved.status === "published" || saved.status === "draft")
  ) {
    await createLessonProduct({
      courseId,
      lessonId: saved.id,
      name: values.title,
      price: values.price,
      announcedLessonCount: 1,
      lessonIds: capabilities.bundleLessons ? [saved.id] : [],
    });
  }
  return saved;
}

/** Creates a lesson after checking capabilities that the legacy backend cannot honor. */
export async function createCourseLesson(courseId: string, input: LessonInput) {
  const values = LessonInputSchema.parse(input);
  requireCapability(capabilities.lessonDrafts || values.status === "published");
  requireCapability(capabilities.liveLessons || values.kind !== "live");
  const body = apiMode === "mock" ? values : liveLessonBody(values);
  const payload = await request(
    `lessons/courses/${encodeURIComponent(courseId)}`,
    unknownResponseSchema,
    {
      method: "POST",
      body,
    },
  );
  const lesson = CatalogLessonSchema.parse(adaptLesson(unwrapCatalogData(payload), apiMode));
  return publishAndPriceLiveLesson(courseId, lesson, values);
}

/** Updates lesson details while mapping target access and kind fields to the live contract. */
export async function updateCourseLesson(lessonId: string, input: Partial<LessonInput>) {
  const values = LessonInputSchema.partial().parse(input);
  requireCapability(capabilities.liveLessons || values.kind !== "live");
  const body = apiMode === "mock" ? values : liveLessonBody(values);
  const payload = await request(`lessons/${encodeURIComponent(lessonId)}`, unknownResponseSchema, {
    method: "PATCH",
    body,
  });
  const lesson = CatalogLessonSchema.parse(adaptLesson(unwrapCatalogData(payload), apiMode));
  if (values.access !== undefined || values.price !== undefined) {
    await syncLessonProduct(lesson, values.access ?? lesson.access, values.price);
  }
  return CatalogLessonSchema.parse({
    ...lesson,
    ...(values.price === undefined ? {} : { price: values.price }),
  });
}

async function syncLessonProduct(
  lesson: CatalogLesson,
  access: CatalogLesson["access"],
  price?: number,
): Promise<void> {
  const product = (await listTeacherProducts()).find(
    ({ product: item }) => item.lessonId === lesson.id,
  )?.product;
  if (access === "free") {
    if (product?.status === "active")
      await updatePackageProduct(product.id, { status: "archived" });
    return;
  }
  if (price === undefined) return;
  if (product) {
    await updatePackageProduct(product.id, { price, status: "active" });
    return;
  }
  await createLessonProduct({
    courseId: lesson.courseId,
    lessonId: lesson.id,
    name: lesson.title,
    price,
    announcedLessonCount: 1,
    lessonIds: [],
  });
}

/** Changes publication status independently from the lesson availability window. */
export async function updateCourseLessonStatus(
  lessonId: string,
  status: "draft" | "published" | "archived",
) {
  const payload = await request(
    `lessons/${encodeURIComponent(lessonId)}/status`,
    unknownResponseSchema,
    {
      method: "PATCH",
      body: { status },
    },
  );
  return CatalogLessonSchema.parse(adaptLesson(unwrapCatalogData(payload), apiMode));
}

/** Requests a signed direct-upload ticket for a video or attachment. */
export async function requestLessonUploadTicket(
  courseId: string,
  input: { kind: "video" | "attachment"; name: string },
  signal?: AbortSignal,
) {
  const payload = await request(
    `lessons/courses/${encodeURIComponent(courseId)}/uploads/sign`,
    unknownResponseSchema,
    {
      method: "POST",
      body: input,
      ...signalOption(signal),
    },
  );
  return adaptUploadTicket(payload, apiMode);
}

/** Restores an expired lesson's archived video server-to-server back into Bunny Stream. */
export async function restoreLessonVideoArchive(lessonId: string) {
  const payload = await request(
    `lessons/${encodeURIComponent(lessonId)}/restore-archive`,
    unknownResponseSchema,
    { method: "POST", body: {} },
  );
  return CatalogLessonSchema.parse(adaptLesson(unwrapCatalogData(payload), apiMode));
}

/** Requests a short-lived signed MP4 download link for an archived lesson video. */
export async function getLessonArchiveDownload(lessonId: string) {
  const payload = await request(
    `lessons/${encodeURIComponent(lessonId)}/archive-download`,
    unknownResponseSchema,
  );
  return LessonArchiveDownloadSchema.parse(unwrapCatalogData(payload));
}

export {
  createLessonProduct,
  getProductPricing,
  listTeacherProducts,
  updatePackageProduct,
} from "./products";

/** Loads one teacher-owned lesson directly in live mode or from paginated course lessons in mock mode. */
export async function getCourseLesson(
  courseId: string,
  lessonId: string,
  signal?: AbortSignal,
  includeProductPricing = false,
) {
  let lesson: CatalogLesson | undefined;
  if (apiMode === "live") {
    const payload = await request(
      `lessons/${encodeURIComponent(lessonId)}`,
      unknownResponseSchema,
      signalOption(signal),
    );
    lesson = CatalogLessonSchema.parse(adaptLesson(unwrapCatalogData(payload), apiMode));
  } else {
    lesson = await findLessonOnPages(courseId, lessonId, signal);
  }
  if (!lesson)
    throw new AppError({ code: "NOT_FOUND", status: 404, message_key: "errors:requestFailed" });
  if (!includeProductPricing) return lesson;
  return addServerPrice(lesson, signal);
}
