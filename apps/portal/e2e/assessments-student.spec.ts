import { mkdirSync } from "node:fs";
import { resolve } from "node:path";
import type { BrowserContext, Page } from "@playwright/test";
import { AUTH_SCENARIO_PHONES } from "@noldg/api/mocks/fixtures/auth";
import { expect, test } from "./fixtures";
import { switchLanguage } from "./language";

const SCREENSHOTS = resolve(process.cwd(), "../../docs/reports/screenshots");
mkdirSync(SCREENSHOTS, { recursive: true });

async function signInStudent(page: Page, language: "en" | "ar") {
  await page.goto("/login");
  if (language === "en") {
    await switchLanguage(page, "ar");
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.getByLabel("Mobile number").fill(AUTH_SCENARIO_PHONES.student);
    await page.getByLabel("Password", { exact: true }).fill("Aa1!pass");
    await page.getByRole("button", { name: "Sign in" }).click();
  } else {
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await page.getByLabel("رقم الهاتف المحمول").fill(AUTH_SCENARIO_PHONES.student);
    await page.getByLabel("كلمة المرور", { exact: true }).fill("Aa1!pass");
    await page.getByRole("button", { name: "تسجيل الدخول" }).click();
  }
  await expect(page).toHaveURL(/\/student$/u);
}

async function takeExamWithTabLeaveAndDelayedResults(page: Page) {
  await page.getByRole("link", { name: "Assessments" }).click();
  await expect(page).toHaveURL(/\/student\/assessments/u);
  await page
    .getByRole("link", { name: /Midterm Algebra Exam/u })
    .first()
    .click();
  await expect(page.getByRole("button", { name: "Start assessment" })).toBeVisible();
  await page.getByRole("button", { name: "Start assessment" }).click();
  await expect(page).toHaveURL(/\/student\/attempts\/.+/u);

  await page.getByRole("radio").nth(1).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "hidden" });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByText("Tab leave recorded")).toBeVisible();
  await page.screenshot({ path: resolve(SCREENSHOTS, "f8b-en-1280-attempt.png"), fullPage: true });
  await page.evaluate(() => {
    Object.defineProperty(document, "visibilityState", { configurable: true, value: "visible" });
  });

  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("radio").nth(2).click();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("radio").nth(0).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await page.getByRole("button", { name: "Submit attempt" }).first().click();
  await page.getByRole("button", { name: "Confirm submit" }).click();
  await expect(page).toHaveURL(/\/student\/attempts\/.+\/result$/u);
  await expect(page.getByText("Results are not visible yet")).toBeVisible();
  await expect(page.getByText("Answer review")).toHaveCount(0);
}

async function takeHomeworkOfflineRecoveryAndImmediateReview(page: Page, context: BrowserContext) {
  await page.getByRole("link", { name: "Back to assessments" }).click();
  await page
    .getByRole("link", { name: /Linear Equations Homework/u })
    .first()
    .click();
  await page.getByRole("button", { name: "Start assessment" }).click();
  await expect(page).toHaveURL(/\/student\/attempts\/.+/u);

  await page.getByRole("radio").nth(0).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();

  await context.setOffline(true);
  await expect(page.getByText("Connection lost")).toBeVisible();
  await page.getByRole("button", { name: "Next" }).click();
  await page.getByRole("radio").nth(1).click();
  await expect(page.getByText(/Offline/u)).toBeVisible();

  await context.setOffline(false);
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await expect(page.getByText("Connection lost")).toHaveCount(0);

  await page.getByRole("button", { name: "Submit attempt" }).first().click();
  await page.getByRole("button", { name: "Confirm submit" }).click();
  await expect(page).toHaveURL(/\/student\/attempts\/.+\/result$/u);
  await expect(page.getByText("Answer review")).toBeVisible();
  await expect(page.getByText("2 / 2")).toBeVisible();
  await expect(page.getByText("Explanation").first()).toBeVisible();
  await page.screenshot({ path: resolve(SCREENSHOTS, "f8b-en-1280-result.png"), fullPage: true });
}

async function takeLessonQuizFromLessonPage(page: Page) {
  await page.getByRole("link", { name: "My lessons" }).click();
  await page.getByRole("link", { name: "Introduction to algebra" }).first().click();
  await page.getByRole("button", { name: "Start lesson" }).click();
  await expect(page.locator('video[aria-label="Play video"]')).toBeVisible();

  const heartbeatResponse = page.waitForResponse(
    (response) => response.url().includes("/playback/") && response.url().endsWith("/heartbeat"),
  );
  await page.evaluate(() => {
    const media = document.querySelector("video");
    if (!media) throw new Error("Expected lesson video element.");
    Object.defineProperty(media, "currentTime", { configurable: true, value: 80 });
    media.dispatchEvent(new Event("play", { bubbles: true }));
    media.dispatchEvent(new Event("timeupdate", { bubbles: true }));
  });
  await heartbeatResponse;

  await page.getByRole("link", { name: "Open quiz" }).click();
  await expect(page).toHaveURL(/\/student\/attempts\/.+/u);
  await expect(page.getByText(/Algebra Lesson Quiz/u)).toBeVisible();
  await expect(page.getByLabel("Time remaining")).toHaveCount(0);

  await page.getByRole("radio").nth(1).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Submit attempt" }).first().click();
  await page.getByRole("button", { name: "Confirm submit" }).click();
  await expect(page).toHaveURL(/\/student\/attempts\/.+\/result$/u);
  await expect(page.getByText("Answer review")).toBeVisible();
}

test("student takes exam with tab leave, recovers homework from offline, and completes lesson quiz", async ({
  page,
  context,
  declareExpectedApiFailure,
}) => {
  test.setTimeout(90_000);
  declareExpectedApiFailure({
    method: "PATCH",
    urlPattern: /\/attempts\/.+\/answers$/u,
    status: "network",
    required: false,
  });
  await page.setViewportSize({ width: 1280, height: 800 });
  await signInStudent(page, "en");
  await takeExamWithTabLeaveAndDelayedResults(page);
  await takeHomeworkOfflineRecoveryAndImmediateReview(page, context);
  await takeLessonQuizFromLessonPage(page);
});

test("short-deadline exam auto-submits when the server-offset timer expires via Playwright clock", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.clock.install();
  await signInStudent(page, "en");
  await page.getByRole("link", { name: "Assessments" }).click();
  await page
    .getByRole("link", { name: /Timed Auto-Submit Exam/u })
    .first()
    .click();
  await page.getByRole("button", { name: "Start assessment" }).click();
  await expect(page).toHaveURL(/\/student\/attempts\/.+/u);

  const saveResponse = page.waitForResponse(
    (response) =>
      response.request().method() === "PATCH" &&
      response.url().includes("/attempts/") &&
      response.url().endsWith("/answers") &&
      response.ok(),
  );
  await page.getByRole("radio").nth(0).click();
  await saveResponse;
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.clock.fastForward(10_000);

  await expect(page).toHaveURL(/\/student\/attempts\/.+\/result$/u);
  await expect(
    page.getByText("Time is up. Your attempt was submitted with your saved answers."),
  ).toBeVisible();
  await expect(page.getByText("Answer review")).toBeVisible();
});

test("mobile Arabic RTL assessments switch direction, open the palette drawer, and show results", async ({
  page,
}) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await signInStudent(page, "ar");

  await page.getByRole("button", { name: "فتح قائمة التنقل" }).click();
  await page.getByRole("link", { name: "التقييمات" }).click();
  await expect(page).toHaveURL(/\/student\/assessments/u);
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "تقييماتي" })).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f8b-ar-375-assessments.png"),
    fullPage: true,
  });

  await switchLanguage(page, "ar");
  await expect(page.locator("html")).toHaveAttribute("dir", "ltr");
  await expect(page.getByRole("heading", { name: "My assessments" })).toBeVisible();
  await switchLanguage(page, "en");
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");

  await page.getByRole("link", { name: "استكمال" }).first().click();
  await expect(page).toHaveURL(/\/student\/attempts\/attempt-student-resume$/u);
  await page.getByRole("button", { name: /الأسئلة/u }).click();
  await expect(page.getByRole("heading", { name: "الانتقال إلى سؤال" })).toBeVisible();
  await page.screenshot({
    path: resolve(SCREENSHOTS, "f8b-ar-375-palette-drawer.png"),
    fullPage: true,
  });
  await page.getByRole("button", { name: "السؤال 2" }).last().click();
  await expect(page.getByText("السؤال 2 من 3")).toBeVisible();

  await page.getByRole("button", { name: "فتح قائمة التنقل" }).click();
  await page.getByRole("link", { name: "النتائج" }).click();
  await expect(page.getByText(/يستمر مؤقت الخادم/u)).toBeVisible();
  await page.getByRole("button", { name: "مغادرة الصفحة" }).click();
  await expect(page).toHaveURL(/\/student\/results/u);
  await expect(page.getByRole("heading", { name: "نتائجي" })).toBeVisible();
});
