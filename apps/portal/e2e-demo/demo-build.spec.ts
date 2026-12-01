import { execFile } from "node:child_process";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import { resolve } from "node:path";
import { promisify } from "node:util";
import type { Page } from "@playwright/test";
import { expect, test } from "../e2e/fixtures";
import { switchLanguage } from "../e2e/language";

const executeFile = promisify(execFile);
const REPO_ROOT = resolve(process.cwd(), "../..");

async function expectAccessible(page: Page): Promise<void> {
  const jestAxePath = createRequire(import.meta.url).resolve("jest-axe");
  const axeScriptPath = createRequire(jestAxePath).resolve("axe-core/axe.min.js");
  await page.addScriptTag({ path: axeScriptPath });
  const violations = await page.evaluate(async () => {
    interface AxeWindow extends Window {
      axe: {
        run: () => Promise<{
          violations: Array<{ id: string; nodes: Array<{ failureSummary?: string }> }>;
        }>;
      };
    }
    const result = await (window as unknown as AxeWindow).axe.run();
    return result.violations.map(({ id, nodes }) => ({
      id,
      nodes: nodes.map((node) => node.failureSummary ?? ""),
    }));
  });
  expect(violations).toEqual([]);
}

async function expectDemoBanner(page: Page, language: "ar" | "en"): Promise<void> {
  const landmarkName = language === "ar" ? "تنبيه النسخة التجريبية" : "Demo mode notice";
  const expectedText = language === "ar" ? "نسخة تجريبية ببيانات وهمية" : "Demo with fake data";
  await expect(
    page.getByRole("complementary", { name: landmarkName }).getByRole("status"),
  ).toHaveText(expectedText);
}

async function logOutToLogin(page: Page): Promise<void> {
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await expectDemoBanner(page, "en");
}

test("demo build shows noindex, translated banner, role quick-login dashboards, and keeps production clean", async ({
  page,
}) => {
  await page.goto("/login");

  await expect(page.locator('meta[name="robots"]')).toHaveAttribute("content", "noindex, nofollow");
  await expectDemoBanner(page, "ar");

  await switchLanguage(page, "ar");
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
  await expectDemoBanner(page, "en");

  const studentButton = page.getByRole("button", { name: "Sign in as student" });
  const teacherButton = page.getByRole("button", { name: "Sign in as teacher" });
  const adminButton = page.getByRole("button", { name: "Sign in as admin" });
  const superAdminButton = page.getByRole("button", { name: "Sign in as super admin" });

  await expect(studentButton).toBeVisible();
  await expect(teacherButton).toBeVisible();
  await expect(adminButton).toBeVisible();
  await expect(superAdminButton).toBeVisible();
  await expectAccessible(page);

  await studentButton.click();
  await expect(page).toHaveURL(/\/student$/);
  await expect(page.getByRole("heading", { name: "Welcome, Mona Ali" })).toBeVisible();
  await expectDemoBanner(page, "en");
  await logOutToLogin(page);

  await teacherButton.click();
  await expect(page).toHaveURL(/\/teacher$/);
  await expect(page.getByRole("heading", { name: "Teacher dashboard" })).toBeVisible();
  await expectDemoBanner(page, "en");
  await logOutToLogin(page);

  await adminButton.click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("link", { name: "Orders" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Finance" })).toHaveCount(0);
  await expectDemoBanner(page, "en");
  await logOutToLogin(page);

  await superAdminButton.click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("link", { name: "Finance" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Settings" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Audit log" })).toBeVisible();
  await expect(page.getByRole("link", { name: "Admins" })).toBeVisible();
  await expectDemoBanner(page, "en");

  const demoHeaders = await readFile(resolve(process.cwd(), "dist-demo/_headers"), "utf8");
  expect(demoHeaders).toContain("X-Robots-Tag: noindex, nofollow");
  expect(demoHeaders).toContain("connect-src 'self';");
  expect(demoHeaders).not.toMatch(/https?:\/\//u);

  const demoRedirects = await readFile(resolve(process.cwd(), "dist-demo/_redirects"), "utf8");
  expect(demoRedirects.trim()).toBe("/* /index.html 200");

  const { stdout } = await executeFile(
    process.execPath,
    [resolve(REPO_ROOT, "tools/check-no-dev-routes.mjs")],
    { cwd: REPO_ROOT },
  );
  expect(stdout).toContain("No development UI gallery, E2E emitter, or demo markers found");
});
