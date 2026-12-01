import { adaptProduct, unwrapCatalogData } from "../../adapters/catalog";
import { AppError } from "../../errors/app-error";
import { capabilities } from "../../config/capabilities";
import { request } from "../../http/client";
import {
  CatalogProductSchema,
  ProductInputSchema,
  ProductInputWithLessonLimitSchema,
  ProductPricingSchema,
  type ProductInput,
} from "../../contracts/catalog";
import { apiMode } from "../../mocks/mode";
import { asArray, requireCapability, signalOption, unknownResponseSchema } from "./common";

type PossiblyUndefined<T> = { [Key in keyof T]?: T[Key] | undefined };

function assertBundleLessonLimit(values: PossiblyUndefined<ProductInput>): void {
  if (
    values.lessonIds &&
    values.announcedLessonCount !== undefined &&
    values.lessonIds.length > values.announcedLessonCount
  ) {
    throw new AppError({
      code: "VALIDATION_ERROR",
      status: 400,
      message_key: "errors:fieldInvalid",
    });
  }
}

function liveProductBody(values: PossiblyUndefined<ProductInput>): Record<string, unknown> {
  return {
    ...(values.name !== undefined ? { name: values.name } : {}),
    ...(values.price !== undefined ? { price: values.price } : {}),
    ...(values.announcedLessonCount !== undefined
      ? { announcedLessonCount: values.announcedLessonCount }
      : {}),
    ...(values.lessonIds !== undefined ? { lessonIds: values.lessonIds } : {}),
    ...(values.status !== undefined ? { isActive: values.status === "active" } : {}),
  };
}

function parseProductWithPricing(data: unknown) {
  if (typeof data !== "object" || data === null || !("product" in data) || !("pricing" in data)) {
    throw new AppError({
      code: "RESPONSE_VALIDATION_FAILED",
      status: 502,
      message_key: "errors:invalidResponse",
    });
  }
  const record = data as Record<string, unknown>;
  return {
    product: CatalogProductSchema.parse(adaptProduct(record.product, apiMode)),
    pricing: ProductPricingSchema.parse(record.pricing),
  };
}

/** Lists teacher products and adapts the server-computed pricing preview. */
export async function listTeacherProducts(signal?: AbortSignal) {
  const payload = await request("products/my", unknownResponseSchema, signalOption(signal));
  return asArray(unwrapCatalogData(payload)).map(parseProductWithPricing);
}

function buildCreateProductBody(values: ProductInput, lessonId?: string): Record<string, unknown> {
  if (apiMode === "mock") {
    return {
      ...values,
      type: lessonId ? "lesson" : "package",
      ...(lessonId ? { lessonId } : {}),
    };
  }
  if (lessonId) {
    return { courseId: values.courseId, type: "lesson", lessonId, price: values.price };
  }
  return {
    courseId: values.courseId,
    type: "package",
    name: values.name,
    price: values.price,
    announcedLessonCount: values.announcedLessonCount,
    ...(capabilities.bundleLessons ? { lessonIds: values.lessonIds } : {}),
  };
}

/** Creates a lesson or package product using the authoritative backend price. */
export async function createLessonProduct(input: ProductInput & { lessonId?: string }) {
  const values = ProductInputWithLessonLimitSchema.parse(input);
  requireCapability(capabilities.bundleLessons || values.lessonIds.length === 0);
  const body = buildCreateProductBody(values, input.lessonId);
  const payload = await request("products", unknownResponseSchema, { method: "POST", body });
  return parseProductWithPricing(unwrapCatalogData(payload));
}

/** Updates a package product after validating its target input shape. */
export async function updatePackageProduct(productId: string, input: Partial<ProductInput>) {
  const values = ProductInputSchema.partial().parse(input);
  assertBundleLessonLimit(values);
  requireCapability(capabilities.bundleLessons || values.lessonIds === undefined);
  const body = apiMode === "mock" ? values : liveProductBody(values);
  const payload = await request(
    `products/${encodeURIComponent(productId)}`,
    unknownResponseSchema,
    {
      method: "PATCH",
      body,
    },
  );
  return parseProductWithPricing(unwrapCatalogData(payload));
}

/** Loads a product's server-computed current student price. */
export async function getProductPricing(productId: string, signal?: AbortSignal) {
  const payload = await request(
    `products/${encodeURIComponent(productId)}/pricing`,
    unknownResponseSchema,
    signalOption(signal),
  );
  return parseProductWithPricing(unwrapCatalogData(payload));
}
