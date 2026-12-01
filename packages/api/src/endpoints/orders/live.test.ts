import { afterEach, beforeAll, expect, it, vi } from "vitest";
import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import { MOCK_ORDERS } from "../../mocks/fixtures/orders";
import { nodeServer } from "../../mocks/node";
import type * as OrdersApi from "./index";

let ordersApi: typeof OrdersApi;
let submittedOrderBody: unknown;
let submittedPaymentBody: unknown;

const legacyOrder = {
  id: "order-legacy",
  referenceNumber: "ORD-legacy-uuid",
  studentId: "student-legacy",
  teacherId: "teacher-legacy",
  productId: "product-legacy",
  productName: "Mathematics lessons",
  productType: "package",
  status: "pending_payment",
  fullPrice: 800,
  salePrice: 600,
  announcedLessonCount: 8,
  remainingLessonCount: 6,
  createdAt: "2026-11-25T10:00:00.000Z",
  student: { id: "student-legacy", name: "Mona Ali", phone: "+201011112222" },
  payment: null,
  approval: null,
};

beforeAll(async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.resetModules();
  ordersApi = await import("./index");
});

afterEach(() => {
  submittedOrderBody = undefined;
  submittedPaymentBody = undefined;
  vi.unstubAllEnvs();
});

it("uses the updated single-step order flow with Idempotency-Key and direct payment metadata", async () => {
  let receivedKey: string | null = null;
  nodeServer.use(
    http.post(`${API_BASE_URL}/orders`, async ({ request }) => {
      receivedKey = request.headers.get("idempotency-key");
      submittedOrderBody = await request.json();
      return HttpResponse.json(
        {
          success: true,
          data: {
            ...legacyOrder,
            status: "pending_review",
            payment: {
              status: "submitted",
              method: "instapay",
              notes: "+201011112222",
              createdAt: "2026-11-25T10:01:00.000Z",
            },
          },
        },
        { status: 201 },
      );
    }),
  );

  const order = await ordersApi.createOrder(
    { productId: "product-legacy", paymentMethod: "instapay", senderRef: "+201011112222" },
    "stable-idempotency-key",
  );
  expect(receivedKey).toBe("stable-idempotency-key");
  expect(submittedOrderBody).toEqual({
    productId: "product-legacy",
    paymentMethod: "instapay",
    senderRef: "+201011112222",
  });
  expect(order).toMatchObject({
    orderNumber: "ORD-legacy-uuid",
    status: "awaiting_payment",
    paymentMethod: "instapay",
    senderRef: "+201011112222",
  });
});

it("falls back to two-step payment submission and disabled cancel when legacy capabilities are off", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_ORDER_CAP_SINGLE_STEP", "false");
  vi.stubEnv("VITE_ORDER_CAP_CANCELLATION", "false");
  vi.resetModules();
  let failPayment = false;
  nodeServer.use(
    http.post(`${API_BASE_URL}/orders`, async ({ request }) => {
      submittedOrderBody = await request.json();
      return HttpResponse.json({ data: legacyOrder }, { status: 201 });
    }),
    http.post(`${API_BASE_URL}/payments`, async ({ request }) => {
      submittedPaymentBody = await request.json();
      return failPayment
        ? HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 503 })
        : HttpResponse.json({ data: { id: "payment-1" } }, { status: 201 });
    }),
    http.get(`${API_BASE_URL}/orders/order-legacy`, () =>
      HttpResponse.json({
        data: {
          ...legacyOrder,
          status: "pending_review",
          payment: {
            status: "submitted",
            notes: JSON.stringify({ paymentMethod: "wallet", senderRef: "01011112222" }),
            createdAt: "2026-11-25T10:01:00.000Z",
          },
        },
      }),
    ),
  );
  try {
    const legacyOrdersApi = await import("./index");
    const created = await legacyOrdersApi.createOrder(
      { productId: "product-legacy", paymentMethod: "wallet", senderRef: "01011112222" },
      "ok-key",
    );
    expect(created).toMatchObject({ paymentMethod: "wallet", senderRef: "01011112222" });
    failPayment = true;
    await expect(
      legacyOrdersApi.createOrder(
        { productId: "product-legacy", paymentMethod: "wallet", senderRef: "01011112222" },
        "retry-key",
      ),
    ).rejects.toMatchObject({
      code: "ORDER_PAYMENT_SUBMISSION_FAILED",
      details: { orderId: "order-legacy", orderNumber: "ORD-legacy-uuid" },
    });
    await expect(legacyOrdersApi.cancelOrder("order-legacy")).rejects.toMatchObject({
      code: "CAPABILITY_UNAVAILABLE",
    });
    expect(submittedOrderBody).toEqual({ productId: "product-legacy" });
    expect(submittedPaymentBody).toEqual({
      orderId: "order-legacy",
      notes: JSON.stringify({ paymentMethod: "wallet", senderRef: "01011112222" }),
    });
  } finally {
    vi.stubEnv("VITE_ORDER_CAP_SINGLE_STEP", "true");
    vi.stubEnv("VITE_ORDER_CAP_CANCELLATION", "true");
    vi.resetModules();
  }
});

it("normalizes server pagination and live public settings including orderExpiryHours", async () => {
  nodeServer.use(
    http.get(`${API_BASE_URL}/orders/my`, ({ request }) => {
      const url = new URL(request.url);
      expect(url.searchParams.get("pageSize")).toBe("2");
      expect(url.searchParams.get("page")).toBe("2");
      return HttpResponse.json({
        count: 3,
        data: [{ ...legacyOrder, status: "approved" }],
        pagination: { page: 2, limit: 2, total: 3, pages: 2 },
      });
    }),
    http.get(`${API_BASE_URL}/settings`, () =>
      HttpResponse.json({
        data: {
          paymentInstructions: "Transfer to support",
          supportPhone: "+201001234567",
          supportWhatsappNumber: "+201001234567",
          orderExpiryHours: 48,
        },
      }),
    ),
  );
  const list = await ordersApi.getStudentOrders({ page: 2, pageSize: 2, search: "" });
  const settings = await ordersApi.getOrderSettings();
  expect(list).toMatchObject({ page: 2, pageSize: 2, total: 3, items: [{ status: "completed" }] });
  expect(settings).toEqual({
    paymentInstructions: "Transfer to support",
    supportWhatsappNumber: "+201001234567",
    orderExpiryHours: 48,
  });
});

it("uses target /admin/orders filters, review, detail, manual order, and cancel routes in live mode", async () => {
  let capturedUrl: URL | undefined;
  let rejectBody: unknown;
  let manualBody: unknown;
  let manualKey: string | null = null;
  const targetOrder = MOCK_ORDERS[0]!;
  nodeServer.use(
    http.get(`${API_BASE_URL}/admin/orders`, ({ request }) => {
      capturedUrl = new URL(request.url);
      return HttpResponse.json({
        items: [targetOrder],
        page: 1,
        pageSize: 10,
        total: 1,
        serverNow: targetOrder.createdAt,
      });
    }),
    http.get(`${API_BASE_URL}/admin/orders/${targetOrder.id}`, () =>
      HttpResponse.json(targetOrder),
    ),
    http.post(`${API_BASE_URL}/admin/orders/${targetOrder.id}/approve`, () =>
      HttpResponse.json({ ...targetOrder, status: "completed" }),
    ),
    http.post(`${API_BASE_URL}/admin/orders/order-conflict/approve`, () =>
      HttpResponse.json({ error: { code: "ORDER_ALREADY_PROCESSED" } }, { status: 409 }),
    ),
    http.post(`${API_BASE_URL}/admin/orders/${targetOrder.id}/reject`, async ({ request }) => {
      rejectBody = await request.json();
      return HttpResponse.json({ ...targetOrder, status: "rejected", rejectionReason: "Mismatch" });
    }),
    http.post(`${API_BASE_URL}/admin/orders/manual`, async ({ request }) => {
      manualKey = request.headers.get("idempotency-key");
      manualBody = await request.json();
      return HttpResponse.json(
        { ...targetOrder, status: "completed", paymentMethod: "cash", expiresAt: null },
        { status: 201 },
      );
    }),
    http.post(`${API_BASE_URL}/orders/order-legacy/cancel`, () =>
      HttpResponse.json({ data: { ...legacyOrder, status: "cancelled" } }),
    ),
  );

  const list = await ordersApi.getAdminOrders({
    page: 1,
    pageSize: 10,
    status: "closed",
    search: "Mona",
    teacherId: targetOrder.teacher.id,
    expiringSoon: true,
  });
  expect(list.total).toBe(1);
  expect(capturedUrl?.searchParams.get("status")).toBe("closed");
  expect(capturedUrl?.searchParams.get("q")).toBe("Mona");
  expect(capturedUrl?.searchParams.get("expiringSoon")).toBe("true");
  expect((await ordersApi.getOrder(targetOrder.id, true)).id).toBe(targetOrder.id);
  expect((await ordersApi.approveOrder(targetOrder.id)).status).toBe("completed");
  await expect(ordersApi.approveOrder("order-conflict")).rejects.toMatchObject({
    code: "ORDER_ALREADY_PROCESSED",
    status: 409,
  });
  expect((await ordersApi.rejectOrder(targetOrder.id, "  Mismatch  ")).status).toBe("rejected");
  expect(rejectBody).toEqual({ reason: "Mismatch" });
  const manual = await ordersApi.createManualOrder(
    { studentId: "student-1", productId: "product-1", paymentMethod: "cash", senderRef: "Desk" },
    "manual-idem-key",
  );
  expect(manualKey).toBe("manual-idem-key");
  expect(manualBody).toMatchObject({ paymentMethod: "cash", senderRef: "Desk" });
  expect(manual.status).toBe("completed");
  await expect(ordersApi.cancelOrder("order-legacy")).resolves.toMatchObject({
    status: "cancelled",
  });
});

it("falls back to legacy admin review when admin filters and manual order capabilities are off", async () => {
  vi.stubEnv("VITE_API_MODE", "live");
  vi.stubEnv("VITE_ORDER_CAP_ADMIN_FILTERS", "false");
  vi.stubEnv("VITE_ORDER_CAP_MANUAL", "false");
  vi.resetModules();
  let capturedUrl: URL | undefined;
  const reviewBodies: unknown[] = [];
  nodeServer.use(
    http.get(`${API_BASE_URL}/orders`, ({ request }) => {
      capturedUrl = new URL(request.url);
      return HttpResponse.json({ data: [legacyOrder] });
    }),
    http.patch(`${API_BASE_URL}/order-approval/:orderId/review`, async ({ request }) => {
      reviewBodies.push(await request.json());
      return HttpResponse.json({ data: { ...legacyOrder, status: "approved" } });
    }),
    http.get(`${API_BASE_URL}/orders/order-legacy`, () =>
      HttpResponse.json({ data: { ...legacyOrder, status: "approved" } }),
    ),
    http.get(`${API_BASE_URL}/settings`, () =>
      HttpResponse.json({ data: { paymentInstructions: "Pay", supportPhone: "+201001234567" } }),
    ),
  );
  try {
    const legacy = await import("./index");
    await legacy.getAdminOrders({ page: 1, pageSize: 10, status: "closed", search: "Mona" });
    expect(capturedUrl?.searchParams.get("status")).toBeNull();
    expect(capturedUrl?.searchParams.get("q")).toBeNull();
    expect((await legacy.approveOrder("order-legacy")).status).toBe("completed");
    expect((await legacy.rejectOrder("order-legacy", "Not found")).status).toBe("completed");
    expect(reviewBodies).toEqual([
      { status: "approved" },
      { status: "rejected", reason: "Not found" },
    ]);
    expect(await legacy.getOrderSettings()).toMatchObject({
      supportWhatsappNumber: "+201001234567",
      orderExpiryHours: null,
    });
    await expect(
      legacy.createManualOrder({ studentId: "s1", productId: "p1", paymentMethod: "cash" }, "k"),
    ).rejects.toMatchObject({ code: "CAPABILITY_UNAVAILABLE" });
  } finally {
    vi.stubEnv("VITE_ORDER_CAP_ADMIN_FILTERS", "true");
    vi.stubEnv("VITE_ORDER_CAP_MANUAL", "true");
    vi.resetModules();
  }
});
