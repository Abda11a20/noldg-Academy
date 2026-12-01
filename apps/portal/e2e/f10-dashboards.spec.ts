import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { Page } from "@playwright/test";
import { AUTH_SCENARIO_PHONES } from "@noldg/api/mocks/fixtures/auth";
import { expect, test } from "./fixtures";
import { switchLanguage } from "./language";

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

test("student dashboard follows widget links and updates after admin approves an open order", async ({
  page,
}) => {
  await signInEnglish(page, AUTH_SCENARIO_PHONES.student);
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByRole("heading", { name: "Welcome, Mona Ali" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Continue watching" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Ending soon" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Open orders" })).toBeVisible();
  await expect(page.getByText(/ORD-2026-00041/)).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f10-student-dashboard-en-1280.png"),
    fullPage: true,
  });

  await page.getByRole("link", { name: /ORD-2026-00041/ }).click();
  await expect(page).toHaveURL(/\/student\/purchases\/order-awaiting-soon$/);

  await navigateClient(page, "/student");
  await page.getByRole("link", { name: /Ahmed Hassan/ }).click();
  await expect(page).toHaveURL(/\/student\/teachers\/browse-teacher-1$/);

  await signInAfterLogout(page, AUTH_SCENARIO_PHONES.admin);
  await expect(page).toHaveURL(/\/admin$/);
  await navigateClient(page, "/admin/orders/order-awaiting-soon");
  await page.getByRole("button", { name: "Approve payment" }).click();
  await page.getByRole("button", { name: "Approve order" }).click();
  await expect(page.getByText("Order decision saved.", { exact: true })).toBeVisible();

  await signInAfterLogout(page, AUTH_SCENARIO_PHONES.student);
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByText("No open orders")).toBeVisible();
  await expect(page.getByText("10", { exact: true }).first()).toBeVisible();
});

test("teacher filters dashboard, follows alert, opens privacy-safe student detail, and grants free access", async ({
  page,
}) => {
  await signInEnglish(page, AUTH_SCENARIO_PHONES.approvedTeacher);
  await expect(page).toHaveURL(/\/teacher$/);
  await expect(page.getByRole("heading", { name: "Teacher dashboard" })).toBeVisible();
  await expect(page.getByText("4.7 / 5")).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f10-teacher-dashboard-en-1280.png"),
    fullPage: true,
  });

  await page.getByLabel("Course").click();
  await page.getByRole("option", { name: /Physics/ }).click();
  await page.getByLabel("Period").click();
  await page.getByRole("option", { name: "Last 30 days" }).click();
  await expect(page).toHaveURL(/courseId=course-physics-sec1/);
  await expect(page).toHaveURL(/period=30d/);
  await expect(page.getByText("Not enough ratings yet")).toBeVisible();

  const alertList = page.getByRole("list", { name: "Teacher alerts" });
  await alertList.getByRole("link", { name: "Open" }).first().click();
  await expect(page).toHaveURL(/\/teacher\/courses\//);

  await page.getByRole("link", { name: "Students", exact: true }).click();
  await expect(page).toHaveURL(/\/teacher\/students$/);
  await expect(page.getByRole("heading", { name: "My students" })).toBeVisible();
  const listText = await page.locator("main").innerText();
  expect(listText).not.toMatch(/@|\+20|01\d{9}/);

  await page.getByRole("link", { name: "View details" }).first().click();
  await expect(page).toHaveURL(/\/teacher\/students\/student-id$/);
  await expect(page.getByRole("heading", { name: "منى علي — Mona Ali" })).toBeVisible();
  const detailText = await page.locator("main").innerText();
  expect(detailText).not.toMatch(/@|\+20|01\d{9}/);
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f10-teacher-student-detail-en-1280.png"),
    fullPage: true,
  });

  await page.getByRole("button", { name: "Grant free access" }).click();
  const grantDialog = page.getByRole("dialog", { name: "Grant free access" });
  await grantDialog.getByLabel("Filter your products").fill("Foundations");
  await grantDialog.getByRole("radio", { name: /Foundations package/ }).click();
  await grantDialog.getByLabel(/Reason for free grant/).fill("E2E scholarship grant");
  await grantDialog.getByRole("button", { name: "Review grant" }).click();

  const confirmDialog = page.getByRole("dialog", { name: "Confirm free access grant" });
  await confirmDialog.getByRole("button", { name: "Confirm grant" }).click();
  await expect(page.getByText("Free access granted successfully.").first()).toBeVisible();
  await expect(page.getByText("E2E scholarship grant")).toBeVisible();
});

test("student submits star-only rating, sees hidden average, and sees ineligible notice without comment inputs", async ({
  page,
}) => {
  await page.route("https://res.cloudinary.com/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1 1"><circle cx=".5" cy=".5" r=".5"/></svg>',
    }),
  );
  await signInEnglish(page, AUTH_SCENARIO_PHONES.student);
  await expect(page).toHaveURL(/\/student$/);

  await navigateClient(page, "/student/teachers/browse-teacher-1");
  await expect(page.getByRole("heading", { name: "Rate this teacher" })).toBeVisible();
  await expect(page.getByText("Your current rating: 4 out of 5")).toBeVisible();
  await expect(page.locator("textarea")).toHaveCount(0);
  await page.getByRole("button", { name: "5 out of 5 stars" }).click();
  await page.getByRole("button", { name: "Update rating" }).click();
  await expect(page.getByText("Your rating has been saved.")).toBeVisible();
  await expect(page.getByText("Your current rating: 5 out of 5")).toBeVisible();

  await navigateClient(page, "/student/teachers/browse-teacher-2");
  await expect(page.getByText("New", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "5 out of 5 stars" }).click();
  await page.getByRole("button", { name: "Submit rating" }).click();
  await expect(page.getByText("Your rating has been saved.")).toBeVisible();

  await navigateClient(page, "/student/teachers/browse-teacher-3");
  await expect(
    page.getByText("Students who completed a purchase from this teacher can rate them."),
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Submit rating" })).toHaveCount(0);
});

test("admin dashboard opens filtered queues and reflects a newly submitted student order", async ({
  page,
}) => {
  await signInEnglish(page, AUTH_SCENARIO_PHONES.admin);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("heading", { name: "Admin dashboard" })).toBeVisible();
  await expect(page.getByText("Oldest waiting: 4h 0m")).toBeVisible();
  await expect(page.getByText("3", { exact: true }).first()).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f10-admin-dashboard-en-1280.png"),
    fullPage: true,
  });

  const queueLinks = page.getByRole("link", { name: "Open queue" });
  await queueLinks.nth(0).click();
  await expect(page).toHaveURL(/\/admin\/orders\?status=awaiting_payment$/);

  await navigateClient(page, "/admin");
  await page.getByRole("link", { name: "Open queue" }).nth(3).click();
  await expect(page).toHaveURL(/\/admin\/device-requests\?status=pending$/);

  await signInAfterLogout(page, AUTH_SCENARIO_PHONES.student);
  await expect(page).toHaveURL(/\/student$/);
  await navigateClient(page, "/student/checkout/product-introduction");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("radio", { name: "InstaPay" }).click();
  await page.getByLabel("Your sender or wallet number").fill("01012345678");
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Confirm order" }).click();
  await expect(page.getByRole("heading", { name: "Order created" })).toBeVisible();

  await signInAfterLogout(page, AUTH_SCENARIO_PHONES.admin);
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByText("4", { exact: true }).first()).toBeVisible();
});

test("dashboards and teacher students switch cleanly between Arabic RTL and English LTR at 375px", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/login");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByLabel("رقم الهاتف المحمول").fill(AUTH_SCENARIO_PHONES.student);
  await page.getByLabel("كلمة المرور", { exact: true }).fill("Aa1!pass");
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByRole("heading", { name: /مرحبًا/ })).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f10-student-dashboard-ar-375.png"),
    fullPage: true,
  });

  const rtlMetrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(rtlMetrics.scrollWidth).toBeLessThanOrEqual(rtlMetrics.clientWidth + 1);

  await switchLanguage(page, "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { name: "Welcome, Mona Ali" })).toBeVisible();

  await page.getByRole("button", { name: "Account menu" }).click();
  await page.getByRole("menuitem", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await navigateClient(page, "/login");
  await switchLanguage(page, "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.getByLabel("رقم الهاتف المحمول").fill(AUTH_SCENARIO_PHONES.approvedTeacher);
  await page.getByLabel("كلمة المرور", { exact: true }).fill("Aa1!pass");
  await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  await expect(page).toHaveURL(/\/teacher$/);

  await navigateClient(page, "/teacher/students");
  await expect(page.getByRole("heading", { name: "طلابي" })).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f10-teacher-students-ar-375.png"),
    fullPage: true,
  });
  const teacherRtlMetrics = await page.evaluate(() => ({
    scrollWidth: document.documentElement.scrollWidth,
    clientWidth: document.documentElement.clientWidth,
  }));
  expect(teacherRtlMetrics.scrollWidth).toBeLessThanOrEqual(teacherRtlMetrics.clientWidth + 1);
});
