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

test("super admin explores finance dashboard, statement, teacher breakdown, and RTL charts", async ({
  page,
}) => {
  await signInEnglish(page, AUTH_SCENARIO_PHONES.superAdmin);
  await expect(page).toHaveURL(/\/admin$/);

  await expect(page.getByRole("link", { name: "Finance" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Settings" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Audit log" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Admins" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Orders" })).toBeVisible();

  await page.getByRole("link", { name: "Finance" }).click();
  await expect(page).toHaveURL(/\/admin\/finance$/);
  await expect(page.getByRole("heading", { name: "Finance" })).toBeVisible();
  await expect(
    page.getByRole("img", { name: "Daily sales chart for the selected period" }),
  ).toBeVisible();

  await page.screenshot({
    path: resolve(SCREENSHOTS, "f11-finance-en-1280.png"),
    fullPage: true,
  });

  await page.getByRole("button", { name: "Last 7 days" }).click();
  await expect(page).toHaveURL(/preset=7d/);

  await page.getByRole("button", { name: "View as table" }).first().click();
  await expect(
    page.getByRole("table", { name: "Daily sales chart for the selected period" }),
  ).toBeVisible();

  await page.getByRole("link", { name: "View details" }).first().click();
  await expect(page).toHaveURL(/\/admin\/finance\/statement/);
  await expect(
    page.getByText("The ledger is append-only; entries cannot be edited or deleted."),
  ).toBeVisible();

  await page.getByRole("tab", { name: "By teacher" }).click();
  const teacherLink = page.locator('a[href*="/admin/finance/statement/teachers/"]').first();
  await expect(teacherLink).toBeVisible();
  await teacherLink.click();
  await expect(page).toHaveURL(/\/admin\/finance\/statement\/teachers\//);
  await expect(page.getByRole("heading", { name: /Teacher statement/ })).toBeVisible();

  await navigateClient(page, "/admin/finance");
  await switchLanguage(page, "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "الإدارة المالية" })).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f11-finance-ar-rtl-1280.png"),
    fullPage: true,
  });
});

test("super admin updates commission with confirmation, inspects audit JSON, and manages admins", async ({
  page,
}) => {
  await signInEnglish(page, AUTH_SCENARIO_PHONES.superAdmin);
  await expect(page).toHaveURL(/\/admin$/);

  await page.getByRole("link", { name: "Settings" }).click();
  await expect(page).toHaveURL(/\/admin\/settings$/);
  const commission = page.getByLabel("Platform commission (%)");
  await expect(commission).toBeVisible();
  await commission.fill("12.5");
  await page.getByRole("button", { name: "Save changes" }).click();
  await expect(page.getByText("Confirm sensitive settings change")).toBeVisible();
  await page.getByRole("button", { name: "Confirm and save" }).click();
  await expect(page.getByText("Platform settings saved.", { exact: true })).toBeVisible();
  await expect(page.getByText(/Last updated by Super Admin/)).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f11-settings-en-1280.png"),
    fullPage: true,
  });

  await page.getByRole("link", { name: "Audit log" }).click();
  await expect(page).toHaveURL(/\/admin\/audit$/);
  await expect(page.getByRole("heading", { name: "Audit log" })).toBeVisible();
  await page.getByRole("button", { name: "View details" }).first().click();
  await expect(page.getByRole("region", { name: "Before" })).toBeVisible();
  await expect(page.getByRole("region", { name: "After" })).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f11-audit-en-1280.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "Close" }).click();

  await page.getByRole("link", { name: "Admins" }).click();
  await expect(page).toHaveURL(/\/admin\/admins$/);
  await expect(page.getByRole("button", { name: /delete/i })).toHaveCount(0);
  await page.getByRole("button", { name: "Create admin" }).click();
  await page.getByLabel("Full name").fill("Tarek Mansour");
  await page.getByLabel("Phone").fill("01055544433");
  await page.getByRole("button", { name: "Generate strong password" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Create admin" }).click();
  await expect(page.getByText("Admin account created")).toBeVisible();
  await page.getByRole("button", { name: "Done" }).click();
  await expect(page.getByText("Tarek Mansour").first()).toBeVisible();

  await page.getByRole("button", { name: "Suspend" }).first().click();
  await page.getByLabel("Reason").fill("Scheduled administrative rotation");
  await page.getByRole("button", { name: "Confirm suspend" }).click();
  await expect(page.getByText("Admin account status updated.", { exact: true })).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f11-admins-en-1280.png"),
    fullPage: true,
  });
});

test("plain admin cannot see super-admin nav items and receives clean permission states", async ({
  page,
}) => {
  await signInEnglish(page, AUTH_SCENARIO_PHONES.admin);
  await expect(page).toHaveURL(/\/admin$/);

  await expect(page.getByRole("link", { name: "Orders" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Finance" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Settings" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Audit log" })).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Admins" })).toHaveCount(0);

  for (const path of ["/admin/finance", "/admin/settings", "/admin/audit", "/admin/admins"]) {
    await navigateClient(page, path);
    await expect(page.getByText("You do not have access to this page.").first()).toBeVisible();
  }
});

test("teacher views earnings without balances/payouts and mobile 375px RTL finance has no overflow", async ({
  page,
}) => {
  await signInEnglish(page, AUTH_SCENARIO_PHONES.approvedTeacher);
  await expect(page).toHaveURL(/\/teacher$/);

  await page.getByRole("link", { name: "Earnings" }).click();
  await expect(page).toHaveURL(/\/teacher\/earnings$/);
  await expect(page.getByRole("heading", { name: "Earnings" })).toBeVisible();
  await expect(page.getByText(/Commission applied:/)).toBeVisible();
  await expect(page.getByText(/payout/i)).toHaveCount(0);
  await page.getByRole("button", { name: "Last 7 days" }).click();
  await expect(page).toHaveURL(/preset=7d/);
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f11-teacher-earnings-en-1280.png"),
    fullPage: true,
  });

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.setViewportSize({ width: 375, height: 812 });
  await page.getByLabel("Mobile number").fill(AUTH_SCENARIO_PHONES.superAdmin);
  await page.getByLabel("Password", { exact: true }).fill("Aa1!pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await navigateClient(page, "/admin/finance");
  await switchLanguage(page, "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "الإدارة المالية" })).toBeVisible();
  const hasOverflow = await page.evaluate(
    () => document.documentElement.scrollWidth > document.documentElement.clientWidth + 1,
  );
  expect(hasOverflow).toBe(false);
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f11-finance-ar-375.png"),
    fullPage: true,
  });
});
