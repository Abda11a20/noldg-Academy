import type { Breadcrumb, ErrorEvent } from "@sentry/browser";
import { describe, expect, it } from "vitest";
import { scrubBreadcrumb, scrubEvent } from "./scrub";

const SAMPLE_JWT =
  "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJzdHVkZW50LTEiLCJyb2xlIjoic3R1ZGVudCJ9.sig1234567890";

const FORBIDDEN_SNIPPETS = [
  SAMPLE_JWT,
  "SecretPassword1!",
  "secret-cookie",
  "csrf-secret",
  "mona@example.test",
  "Mona Ali",
  "Ahmed Teacher",
  "+201099998888",
  "+201011112222",
  "ORD-2026-00041",
  "123456",
  "999888",
  "192.0.2.10",
  "redirect=/admin",
  "tab=pending",
  "student=Mona",
] as const;

function buildHostileEvent(): ErrorEvent {
  const circular: Record<string, unknown> = { safe: "keep-me", studentName: "Mona Ali" };
  circular.self = circular;
  return {
    type: undefined,
    event_id: "evt-1",
    message: "Failed order ORD-2026-00041 for mona@example.test with otp=123456",
    transaction: "https://portal.example.test/admin/orders/order-awaiting-soon?tab=pending",
    user: {
      id: "student-id-1",
      email: "mona@example.test",
      username: "Mona Ali",
      ip_address: "192.0.2.10",
    },
    request: {
      method: "POST",
      url: "https://api.example.test/api/auth/login?redirect=/admin&code=999888",
      query_string: "redirect=/admin&code=999888",
      cookies: { refresh_token: "secret-cookie" },
      data: { email: "mona@example.test", password: "SecretPassword1!", otp: "123456" },
      headers: {
        Authorization: `Bearer ${SAMPLE_JWT}`,
        Cookie: "refresh_token=secret-cookie",
        "X-CSRF-Token": "csrf-secret",
        Referer: "https://portal.example.test/reset-password?code=123456",
        "Content-Type": "application/json",
      },
    },
    tags: {
      route: "/orders",
      teacherName: "Ahmed Teacher",
      orderNumber: "ORD-2026-00041",
      role: "student",
      note: "Contact +201099998888",
    },
    extra: {
      studentDisplayName: "Mona Ali",
      teacherName: "Ahmed Teacher",
      parentPhone: "+201099998888",
      password: "SecretPassword1!",
      accessToken: SAMPLE_JWT,
      orderNumber: "ORD-2026-00041",
      body: { secret: true },
      nested: circular,
      safeStatus: 500,
    },
    contexts: {
      app: { app_name: "portal" },
      response: { body: "sensitive", status_code: 500 },
    },
    exception: {
      values: [
        {
          type: "Error",
          value: `Crash for teacher name: Ahmed Teacher token=${SAMPLE_JWT}`,
          stacktrace: {
            frames: [
              {
                filename: "https://portal.example.test/assets/index.js?v=1&token=abc",
                function: "submitOrder",
                vars: { password: "SecretPassword1!", phone: "+201011112222" },
              },
            ],
          },
        },
      ],
    },
    breadcrumbs: [
      { category: "ui.input", message: "input#password value=SecretPassword1!" },
      {
        category: "fetch",
        message: "POST https://api.example.test/api/orders?student=Mona",
        data: {
          url: "https://api.example.test/api/orders/ORD-2026-00041?otp=123456",
          body: '{"phone":"+201011112222"}',
          authorization: `Bearer ${SAMPLE_JWT}`,
          status_code: 500,
        },
      },
    ],
  };
}

describe("observability URL and message scrubbing", () => {
  it("strips query strings, fragments, and dynamic identifiers from request and transaction URLs", () => {
    const cases: Array<[string, string]> = [
      [
        "https://portal.noldg.edu/student/purchases/ORD-2026-00041?email=mona@example.test&otp=123456#receipt",
        "/student/purchases/:orderNumber",
      ],
      [
        "https://portal.noldg.edu/admin/finance/teachers/550e8400-e29b-41d4-a716-446655440000?from=2026-01-01",
        "/admin/finance/teachers/:id",
      ],
      ["/api/users/507f1f77bcf86cd799439011/devices?token=abc", "/api/users/:id/devices"],
      ["/teacher/students/student-id-42?phone=+201011112222", "/teacher/students/:id"],
      ["/reset-password?email=user@example.test&code=654321", "/reset-password"],
      ["", ""],
    ];

    for (const [input, expected] of cases) {
      const cleaned = scrubEvent({ type: undefined, transaction: input, request: { url: input } });
      expect(cleaned.transaction).toBe(expected);
      expect(cleaned.request?.url).toBe(expected);
    }
  });

  it("redacts tokens, emails, phone numbers, order numbers, OTPs, passwords, and names from messages", () => {
    const hostile = [
      `Authorization: Bearer ${SAMPLE_JWT}`,
      "email mona.ali@example.test",
      "phone +20 101-111-2222 and ٠١٠١١١١٢٢٢٢",
      "order ORD-2026-00041",
      "otp=654321 password=SuperSecret1!",
      "student name: Mona Ali, teacher name: Ahmed Hassan",
      "https://api.example.test/api/orders/ORD-2026-00099?token=secret123",
    ].join(" | ");

    const cleaned = scrubEvent({ type: undefined, message: hostile }).message ?? "";
    expect(cleaned).not.toContain(SAMPLE_JWT);
    expect(cleaned).not.toContain("mona.ali@example.test");
    expect(cleaned).not.toContain("101-111-2222");
    expect(cleaned).not.toContain("٠١٠١١١١٢٢٢٢");
    expect(cleaned).not.toContain("ORD-2026-00041");
    expect(cleaned).not.toContain("ORD-2026-00099");
    expect(cleaned).not.toContain("654321");
    expect(cleaned).not.toContain("SuperSecret1!");
    expect(cleaned).not.toContain("Mona Ali");
    expect(cleaned).not.toContain("Ahmed Hassan");
    expect(cleaned).not.toContain("token=secret123");
    expect(cleaned).toContain("/api/orders/:orderNumber");
  });
});

function assertNoForbiddenStrings(serialized: string): void {
  for (const forbidden of FORBIDDEN_SNIPPETS) {
    expect(serialized).not.toContain(forbidden);
  }
}

function assertCleanExceptionAndBreadcrumbs(cleaned: ErrorEvent): void {
  const [firstException] = cleaned.exception?.values ?? [];
  const [firstFrame] = firstException?.stacktrace?.frames ?? [];
  const [firstCrumb] = cleaned.breadcrumbs ?? [];
  expect(firstFrame?.vars).toBeUndefined();
  expect(firstFrame?.filename).toBe("/assets/index.js");
  expect(cleaned.breadcrumbs).toHaveLength(1);
  expect(firstCrumb?.data).toEqual({ url: "/api/orders/:orderNumber", status_code: 500 });
}

describe("observability event and breadcrumb scrubbing", () => {
  it("strips user identity, request bodies, cookies, auth headers, PII fields, and stack vars", () => {
    const cleaned = scrubEvent(buildHostileEvent());

    expect(cleaned.user).toBeUndefined();
    expect(cleaned.request).toEqual({
      method: "POST",
      url: "/api/auth/login",
      headers: { "Content-Type": "application/json" },
    });
    expect(cleaned.transaction).toBe("/admin/orders/:id");
    expect(cleaned.tags).toEqual({ route: "/orders", note: "Contact [REDACTED]" });
    expect(cleaned.extra?.safeStatus).toBe(500);
    assertCleanExceptionAndBreadcrumbs(cleaned);
    assertNoForbiddenStrings(JSON.stringify(cleaned));
  });

  it("drops ui.input breadcrumbs and strips sensitive keys from navigation breadcrumbs", () => {
    expect(scrubBreadcrumb({ category: "ui.input", message: "typed password" })).toBeNull();
    const nav: Breadcrumb = {
      category: "navigation",
      data: {
        from: "https://portal.example.test/login?returnTo=/admin/orders",
        to: "https://portal.example.test/admin/orders/ORD-2026-00041?filter=open",
        token: "secret",
      },
    };
    expect(scrubBreadcrumb(nav)).toEqual({
      category: "navigation",
      data: { from: "/login", to: "/admin/orders/:orderNumber" },
    });
  });
});
