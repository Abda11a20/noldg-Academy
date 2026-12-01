import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { Page } from "@playwright/test";
import { AUTH_SCENARIO_PHONES } from "@noldg/api/mocks/fixtures/auth";
import { expect, test } from "./fixtures";
import { switchLanguage } from "./language";

interface E2eNotificationBridge {
  emit: (item: Record<string, unknown>) => void;
  dropStream: () => void;
}

type WindowWithE2eNotifications = Window & {
  __NOLDG_E2E_NOTIFICATIONS__?: E2eNotificationBridge;
};

const SCREENSHOTS = resolve(process.cwd(), "../../docs/reports/screenshots");
mkdirSync(SCREENSHOTS, { recursive: true });

async function navigateClient(page: Page, path: string): Promise<void> {
  await page.evaluate((nextPath) => {
    window.history.pushState({}, "", nextPath);
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, path);
}

async function signInEnglish(page: Page, phone: string): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: "تغيير اللغة" }).click();
  await page.getByLabel("Mobile number").fill(phone);
  await page.getByLabel("Password", { exact: true }).fill("Aa1!pass");
  await page.getByRole("button", { name: "Sign in" }).click();
}

async function signInAfterLogout(page: Page, phone: string): Promise<void> {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await navigateClient(page, "/login");
  await page.getByLabel("Mobile number").fill(phone);
  await page.getByLabel("Password", { exact: true }).fill("Aa1!pass");
  await page.getByRole("button", { name: "Sign in" }).click();
}

test("admin approves order, student bell updates live, and notification opens purchase detail", async ({
  page,
}) => {
  await signInEnglish(page, AUTH_SCENARIO_PHONES.admin);
  await expect(page).toHaveURL(/\/admin$/);
  await navigateClient(page, "/admin/orders/order-awaiting-soon");
  await expect(page.getByRole("heading", { name: /Order details: ORD-/ })).toBeVisible();
  await page.getByRole("button", { name: "Approve payment" }).click();
  await page.getByRole("button", { name: "Approve order" }).click();
  await expect(page.getByText("Order decision saved.", { exact: true })).toBeVisible();

  await signInAfterLogout(page, AUTH_SCENARIO_PHONES.student);
  await expect(page).toHaveURL(/\/student$/);
  const bell = page.getByRole("button", { name: /Notifications \(\d+ unread\)/ });
  await expect(bell).toBeVisible();
  const initialLabel = (await bell.getAttribute("aria-label")) ?? "";
  const initialCount = Number(initialLabel.match(/\((\d+) unread\)/)?.[1] ?? "0");
  expect(initialCount).toBeGreaterThan(0);

  await page.waitForFunction(() =>
    Boolean((window as WindowWithE2eNotifications).__NOLDG_E2E_NOTIFICATIONS__),
  );
  await page.evaluate(() => {
    (window as WindowWithE2eNotifications).__NOLDG_E2E_NOTIFICATIONS__?.emit({
      id: "notif-order-created",
      type: "order_completed",
      title: "تم قبول الطلب",
      body: "تمت الموافقة على الطلب ORD-2026-00041.",
      data: {
        orderId: "order-awaiting-soon",
        orderNumber: "ORD-2026-00041",
        productName: "باقة المراجعة الشاملة",
      },
      entityId: "order-awaiting-soon",
      readAt: null,
      createdAt: new Date().toISOString(),
    });
  });

  await expect(
    page.getByRole("button", { name: `Notifications (${initialCount + 1} unread)` }),
  ).toBeVisible();
  await page.getByRole("button", { name: `Notifications (${initialCount + 1} unread)` }).click();
  const popover = page.getByRole("dialog", { name: "Recent notifications" });
  await expect(popover).toBeVisible();
  await expect(popover.getByText(/ORD-2026-00041/).first()).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f9-notifications-popover-en-1280.png"),
    fullPage: true,
  });

  await popover.getByRole("link", { name: "Purchase approved" }).first().click();
  await expect(page).toHaveURL(/\/student\/purchases\/order-awaiting-soon$/);
  await expect(page.getByRole("heading", { name: "Order details" })).toBeVisible();
  await expect(page.getByText("Completed").last()).toBeVisible();
});

test("dropping the notification stream falls back to visibility-aware polling", async ({
  page,
}) => {
  await signInEnglish(page, AUTH_SCENARIO_PHONES.student);
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByRole("button", { name: /Notifications/ })).toBeVisible();
  await page.waitForFunction(() =>
    Boolean((window as WindowWithE2eNotifications).__NOLDG_E2E_NOTIFICATIONS__),
  );

  await page.evaluate(() => {
    (window as WindowWithE2eNotifications).__NOLDG_E2E_NOTIFICATIONS__?.dropStream();
  });

  const pollResponsePromise = page.waitForResponse(
    (response) =>
      response.request().method() === "GET" &&
      response.url().includes("/api/notifications") &&
      !response.url().includes("/stream"),
  );
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "hidden",
    });
    document.dispatchEvent(new Event("visibilitychange"));
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      get: () => "visible",
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  const pollResponse = await pollResponsePromise;
  expect(pollResponse.status()).toBe(200);
});

test("student requests device change, admin approves replacement, and student is notified", async ({
  page,
  declareExpectedApiFailure,
}) => {
  declareExpectedApiFailure({
    method: "GET",
    urlPattern: /\/devices\/change-requests\/me$/,
    status: 404,
  });

  await signInEnglish(page, AUTH_SCENARIO_PHONES.student);
  await expect(page).toHaveURL(/\/student$/);
  await page.getByRole("link", { name: "Account", exact: true }).click();
  await expect(page).toHaveURL(/\/account$/);
  await page.getByRole("tab", { name: "Devices" }).click();
  await expect(page.getByText("Chrome on Windows")).toBeVisible();
  await expect(page.getByText("Current device")).toBeVisible();

  await page
    .getByLabel("Reason for device change (optional)")
    .fill("Replaced broken laptop for exams");
  await page.getByRole("button", { name: "Submit device change request" }).click();
  await expect(
    page.getByText("Your device change request has been submitted for review."),
  ).toBeVisible();
  await expect(page.getByText("Pending review")).toBeVisible();

  await signInAfterLogout(page, AUTH_SCENARIO_PHONES.admin);
  await expect(page).toHaveURL(/\/admin$/);
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Device requests", exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin\/device-requests$/);
  await expect(page.getByText("Replaced broken laptop for exams")).toBeVisible();
  await page.getByRole("button", { name: "Review request" }).first().click();

  const reviewDialog = page.getByRole("dialog", { name: "Review request" });
  await expect(reviewDialog).toBeVisible();
  await reviewDialog.getByRole("radio", { name: /Chrome on Android/ }).click();
  await reviewDialog.getByRole("button", { name: "Approve replacement" }).click();
  await page
    .getByRole("dialog", { name: "Confirm device replacement approval" })
    .getByRole("button", { name: "Confirm approval" })
    .click();
  await expect(page.getByText("Device change request approved.")).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f9-admin-device-requests-en-1280.png"),
    fullPage: true,
  });

  await signInAfterLogout(page, AUTH_SCENARIO_PHONES.student);
  await expect(page).toHaveURL(/\/student$/);
  await page.getByRole("button", { name: /Notifications \(\d+ unread\)/ }).click();
  const popover = page.getByRole("dialog", { name: "Recent notifications" });
  await popover.getByRole("link", { name: "Device change request updated" }).first().click();
  await expect(page).toHaveURL(/\/account\?tab=devices$/);
  await expect(page.getByText("Approved", { exact: true })).toBeVisible();
  await expect(page.getByText("Chrome on New Device")).toBeVisible();
});

test("admin suspends and reactivates a student and revokes a registered device", async ({
  page,
}) => {
  await signInEnglish(page, AUTH_SCENARIO_PHONES.admin);
  await expect(page).toHaveURL(/\/admin$/);
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Students", exact: true })
    .click();
  await expect(page).toHaveURL(/\/admin\/students$/);
  await expect(page.getByRole("heading", { name: "Students" })).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f9-admin-students-en-1280.png"),
    fullPage: true,
  });

  const youssefRow = page.getByRole("row", { name: /يوسف كريم/ });
  await youssefRow.getByRole("link", { name: "View details" }).click();
  await expect(page).toHaveURL(/\/admin\/students\/student-youssef$/);

  await page.getByRole("button", { name: "Suspend account" }).click();
  const suspendDialog = page.getByRole("dialog", { name: "Confirm student suspension" });
  await suspendDialog.getByLabel("Reason (required)").fill("Account sharing investigation");
  await suspendDialog.getByRole("button", { name: "Suspend account" }).click();
  await expect(page.getByText("Student account status has been updated.")).toBeVisible();
  await expect(page.getByText("Suspended").first()).toBeVisible();

  await page.getByRole("button", { name: "Reactivate account" }).click();
  const reactivateDialog = page.getByRole("dialog", { name: "Confirm account reactivation" });
  await reactivateDialog.getByLabel("Reason (required)").fill("Identity verified by support");
  await reactivateDialog.getByRole("button", { name: "Reactivate account" }).click();
  await expect(page.getByText("Active").first()).toBeVisible();

  await expect(page.getByRole("button", { name: "Revoke device" })).toHaveCount(2);
  await page.getByRole("button", { name: "Revoke device" }).first().click();
  await page
    .getByRole("dialog", { name: "Confirm device revocation" })
    .getByRole("button", { name: "Revoke device" })
    .click();
  await expect(page.getByText("Device revoked successfully.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Revoke device" })).toHaveCount(1);
});

test("student changes password and switches Arabic RTL and English LTR at 375px and 1280px", async ({
  page,
  declareExpectedApiFailure,
}) => {
  declareExpectedApiFailure({
    method: "POST",
    urlPattern: /\/auth\/change-password$/,
    status: 400,
  });

  await signInEnglish(page, AUTH_SCENARIO_PHONES.student);
  await expect(page).toHaveURL(/\/student$/);
  await page.getByRole("link", { name: "Account", exact: true }).click();
  await page.getByRole("tab", { name: "Security" }).click();

  await page.getByLabel("Current password").fill("WrongPass!1");
  await page.getByLabel("New password", { exact: true }).fill("NewPass!2026");
  await page.getByLabel("Confirm new password").fill("NewPass!2026");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("The current password is incorrect.")).toBeVisible();

  await page.getByLabel("Current password").fill("CurrentPass!1");
  await page.getByLabel("New password", { exact: true }).fill("NewPass!2026");
  await page.getByLabel("Confirm new password").fill("NewPass!2026");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Your password has been updated.")).toBeVisible();
  await expect(page.getByLabel("Current password")).toHaveValue("");
  await expect(page.getByLabel("New password", { exact: true })).toHaveValue("");
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f9-account-security-en-1280.png"),
    fullPage: true,
  });

  await page.setViewportSize({ width: 375, height: 812 });
  await switchLanguage(page, "en");
  await expect(page.locator("html")).toHaveAttribute("lang", "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "إعدادات الحساب" })).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f9-account-ar-375.png"),
    fullPage: true,
  });

  await navigateClient(page, "/student/notifications");
  await expect(page.getByRole("heading", { name: "الإشعارات" })).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f9-notifications-ar-375.png"),
    fullPage: true,
  });

  await switchLanguage(page, "ar");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { name: "Notifications" })).toBeVisible();
});
