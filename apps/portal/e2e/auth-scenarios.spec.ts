import { AUTH_OTP_SCENARIOS, AUTH_SCENARIO_PHONES } from "@noldg/api/mocks/fixtures/auth";
import { expect, test } from "./fixtures";
import type { Page } from "@playwright/test";

const PASSWORD = "Aa1!pass";
const DEVICE_STATUS_PATH = /\/api\/devices\/change-requests\/me$/u;

async function switchToEnglish(page: Page): Promise<void> {
  await page.goto("/login");
  await page.getByRole("button", { name: "تغيير اللغة" }).click();
  await expect(page.locator("html")).toHaveAttribute("lang", "en");
}

async function fillStudentRegistration(page: Page, phone = "01111111111"): Promise<void> {
  await page.getByRole("link", { name: "Create an account" }).click();
  await page.getByRole("link", { name: "Join as a student" }).click();
  await expect(page.getByRole("heading", { name: "Student registration" })).toBeVisible();
  await page.getByLabel("Full name").fill("Mona Ali");
  await page.getByLabel("Mobile number", { exact: true }).fill(phone);
  await page.getByLabel("Parent or guardian mobile number").fill("01111111112");
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Confirm password").fill(PASSWORD);
  await page.getByRole("combobox", { name: "Education stage" }).click();
  await page.getByRole("option", { name: "Secondary" }).click();
  await page.getByRole("combobox", { name: "Education system" }).click();
  await page.getByRole("option", { name: "General education" }).click();
  await page.getByRole("combobox", { name: "Grade" }).click();
  await page.getByRole("option", { name: "First Secondary" }).click();
  await page.getByLabel("I accept the terms and conditions").check();
}

async function enterCode(page: Page, code: string): Promise<void> {
  for (const [index, digit] of [...code].entries()) {
    await page.getByRole("textbox", { name: `Code digit ${index + 1}` }).fill(digit);
  }
}

const LOGIN_SCENARIOS = [
  {
    name: "wrong password",
    phone: AUTH_SCENARIO_PHONES.wrongPassword,
    message: "The phone number or password is incorrect.",
    route: "/login",
    expectedFailure: { method: "POST", urlPattern: /\/api\/auth\/login$/u, status: 401 },
  },
  {
    name: "pending teacher",
    phone: AUTH_SCENARIO_PHONES.teacher,
    message: "Your application is waiting for approval.",
    route: "/teacher/pending",
  },
  {
    name: "rejected teacher",
    phone: AUTH_SCENARIO_PHONES.rejectedTeacher,
    message: "Please add more teaching experience.",
    route: "/teacher/pending",
  },
  {
    name: "suspended account",
    phone: AUTH_SCENARIO_PHONES.suspended,
    message: "This account is suspended. Contact support for help.",
    route: "/account-suspended",
    expectedFailure: { method: "POST", urlPattern: /\/api\/auth\/login$/u, status: 403 },
  },
  {
    name: "device not registered",
    phone: AUTH_SCENARIO_PHONES.deviceBlocked,
    message:
      "Your account is linked to another device. You can request a device change or sign out.",
    route: "/device-blocked",
    expectedFailure: { method: "POST", urlPattern: /\/api\/auth\/login$/u, status: 403 },
  },
  {
    name: "429 response",
    phone: AUTH_SCENARIO_PHONES.rateLimited,
    message: "Too many attempts. Wait 30 seconds and try again.",
    route: "/login",
    expectedFailure: { method: "POST", urlPattern: /\/api\/auth\/login$/u, status: 429 },
  },
  {
    name: "network failure",
    phone: AUTH_SCENARIO_PHONES.networkFailure,
    message: "The request could not be completed. Try again.",
    route: "/login",
    expectedFailure: { method: "POST", urlPattern: /\/api\/auth\/login$/u, status: "network" },
  },
] as const;

for (const scenario of LOGIN_SCENARIOS) {
  test(`auth page handles ${scenario.name}`, async ({ page, declareExpectedApiFailure }) => {
    if (scenario.expectedFailure) declareExpectedApiFailure(scenario.expectedFailure);
    if (scenario.phone === AUTH_SCENARIO_PHONES.deviceBlocked) {
      declareExpectedApiFailure({
        method: "GET",
        urlPattern: DEVICE_STATUS_PATH,
        status: 404,
      });
    }
    await switchToEnglish(page);
    await page.getByLabel("Mobile number").fill(scenario.phone);
    await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
    const deviceStatusRequest =
      scenario.phone === AUTH_SCENARIO_PHONES.deviceBlocked
        ? page.waitForResponse(
            (response) =>
              response.request().method() === "GET" &&
              DEVICE_STATUS_PATH.test(response.url()) &&
              response.status() === 404,
          )
        : undefined;
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(new RegExp(`${scenario.route.replaceAll("/", "\\/")}$`));
    await expect(page.getByText(scenario.message)).toBeVisible();
    if (deviceStatusRequest) await deviceStatusRequest;
    if (scenario.name === "429 response") {
      await expect(page.getByRole("button", { name: "Sign in" })).toBeDisabled();
    }
  });
}

const REGISTRATION_SCENARIOS = [
  {
    name: "phone already taken",
    phone: AUTH_SCENARIO_PHONES.phoneTaken,
    message: "An account already uses this phone number.",
    expectedFailure: {
      method: "POST",
      urlPattern: /\/api\/auth\/register\/student$/u,
      status: 409,
    },
  },
  {
    name: "validation details",
    phone: AUTH_SCENARIO_PHONES.validationError,
    message: "Check the information and try again.",
    expectedFailure: {
      method: "POST",
      urlPattern: /\/api\/auth\/register\/student$/u,
      status: 400,
    },
  },
] as const;

for (const scenario of REGISTRATION_SCENARIOS) {
  test(`student registration handles ${scenario.name}`, async ({
    page,
    declareExpectedApiFailure,
  }) => {
    await switchToEnglish(page);
    await fillStudentRegistration(page, scenario.phone);
    declareExpectedApiFailure(scenario.expectedFailure);
    await page.getByRole("button", { name: "Create student account" }).click();
    await expect(page.getByText(scenario.message)).toBeVisible();
    if (scenario.name === "validation details") {
      await expect(page.locator("#student-phone")).toHaveAttribute("aria-invalid", "true");
    }
  });
}

const OTP_SCENARIOS = [
  {
    name: "invalid code",
    code: AUTH_OTP_SCENARIOS.invalid,
    message: "The code is incorrect.",
    expectedFailure: { method: "POST", urlPattern: /\/api\/auth\/reset-password$/u, status: 400 },
  },
  {
    name: "expired code",
    code: AUTH_OTP_SCENARIOS.expired,
    message: "The code has expired. Request a new one.",
    expectedFailure: { method: "POST", urlPattern: /\/api\/auth\/reset-password$/u, status: 400 },
  },
  {
    name: "rate limited code",
    code: AUTH_OTP_SCENARIOS.rateLimited,
    message: "Too many code attempts. Wait before trying again.",
    expectedFailure: { method: "POST", urlPattern: /\/api\/auth\/reset-password$/u, status: 429 },
  },
] as const;

for (const scenario of OTP_SCENARIOS) {
  test(`WhatsApp password recovery handles ${scenario.name}`, async ({
    page,
    declareExpectedApiFailure,
  }) => {
    await switchToEnglish(page);
    await page.getByRole("link", { name: "Forgot your password?" }).click();
    await page.getByLabel("Mobile number").fill(AUTH_SCENARIO_PHONES.student);
    await page.getByRole("button", { name: "Send recovery code" }).click();
    await expect(page).toHaveURL(/\/reset-password$/);
    await enterCode(page, scenario.code);
    await page.getByLabel("New password", { exact: true }).fill(PASSWORD);
    await page.getByLabel("Confirm new password").fill(PASSWORD);
    declareExpectedApiFailure(scenario.expectedFailure);
    await page.getByRole("button", { name: "Save new password" }).click();
    await expect(page.getByText(scenario.message)).toBeVisible();
  });
}
