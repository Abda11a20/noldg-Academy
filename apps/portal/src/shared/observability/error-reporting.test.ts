import { afterEach, describe, expect, it, vi } from "vitest";
import { AppError } from "@noldg/api/errors";

const sentryInitSpy = vi.fn();
const sentryCaptureSpy = vi.fn();

vi.mock("@sentry/browser", () => ({
  init: (...args: unknown[]) => sentryInitSpy(...args),
  captureException: (...args: unknown[]) => sentryCaptureSpy(...args),
}));

describe("lazy error reporting", () => {
  afterEach(() => {
    vi.clearAllMocks();
    vi.useRealTimers();
    vi.resetModules();
  });

  it("does not load Sentry when DSN is unset, invalid, in demo mode, in E2E mocks, or in tests", async () => {
    const mod = await import("./error-reporting");
    const loader = vi.fn();

    mod.scheduleErrorReportingInit({ MODE: "production" }, loader);
    mod.scheduleErrorReportingInit({ MODE: "production", VITE_SENTRY_DSN: "not-a-url" }, loader);
    mod.scheduleErrorReportingInit(
      {
        MODE: "production",
        VITE_DEMO_MODE: "true",
        VITE_SENTRY_DSN: "https://key@o1.ingest.sentry.io/1",
      },
      loader,
    );
    mod.scheduleErrorReportingInit(
      {
        MODE: "production",
        VITE_E2E_MOCKS: "true",
        VITE_SENTRY_DSN: "https://key@o1.ingest.sentry.io/1",
      },
      loader,
    );
    mod.scheduleErrorReportingInit(
      {
        MODE: "test",
        VITE_SENTRY_DSN: "https://key@o1.ingest.sentry.io/1",
      },
      loader,
    );

    const reportedWithoutDsn = await mod.reportUnexpectedError(
      new Error("boom"),
      { MODE: "production" },
      loader,
    );
    expect(reportedWithoutDsn).toBe(false);
    expect(loader).not.toHaveBeenCalled();
    expect(sentryInitSpy).not.toHaveBeenCalled();
  });

  it("loads lazily after first render when a public DSN is configured and sets privacy-safe options", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "requestAnimationFrame"] });
    const mod = await import("./error-reporting");
    const prodEnv = {
      MODE: "production",
      VITE_SENTRY_DSN: "https://public@o123.ingest.us.sentry.io/456",
      VITE_APP_RELEASE: "portal@1.2.3",
      VITE_APP_ENV: "production",
    };

    mod.scheduleErrorReportingInit(prodEnv);
    expect(sentryInitSpy).not.toHaveBeenCalled();

    await vi.runAllTimersAsync();
    vi.useRealTimers();
    await vi.waitFor(() => {
      expect(sentryInitSpy).toHaveBeenCalledTimes(1);
    });

    const options = sentryInitSpy.mock.calls[0]?.[0] as Record<string, unknown>;
    expect(options.dsn).toBe("https://public@o123.ingest.us.sentry.io/456");
    expect(options.release).toBe("portal@1.2.3");
    expect(options.environment).toBe("production");
    expect(options.sampleRate).toBe(1);
    expect(options.dataCollection).toEqual({
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    });
    expect(options.tracesSampleRate).toBe(0);
    expect(options.replaysSessionSampleRate).toBe(0);
    expect(options.replaysOnErrorSampleRate).toBe(0);

    const beforeSend = options.beforeSend as (
      event: Record<string, unknown>,
      hint: { originalException?: unknown },
    ) => unknown;
    const expectedValidationError = new AppError({
      code: "VALIDATION_ERROR",
      status: 422,
      message_key: "errors:fieldInvalid",
    });
    expect(
      beforeSend({ message: "bad input" }, { originalException: expectedValidationError }),
    ).toBeNull();
    expect(
      beforeSend(
        { message: "crash for mona@example.test", user: { id: "u1" } },
        { originalException: new Error("unexpected") },
      ),
    ).toEqual({ message: "crash for [REDACTED]" });
  });

  it("filters out expected 4xx AppErrors, abort errors, and 4xx route errors while reporting unexpected failures", async () => {
    const mod = await import("./error-reporting");
    const prodEnv = {
      MODE: "production",
      VITE_SENTRY_DSN: "https://public@o123.ingest.us.sentry.io/456",
    };
    const capture = vi.fn();
    const loader = vi.fn(async () => ({ captureException: capture }));

    const expected400 = new AppError({
      code: "VALIDATION_ERROR",
      status: 400,
      message_key: "errors:x",
    });
    const expected403 = new AppError({ code: "FORBIDDEN", status: 403, message_key: "errors:x" });
    const expected429 = new AppError({
      code: "RATE_LIMITED",
      status: 429,
      message_key: "errors:x",
    });
    const expectedAbort = new AppError({ code: "ABORTED", status: 0, message_key: "errors:x" });
    const route404 = { status: 404, statusText: "Not Found", data: null, internal: false };

    expect(await mod.reportUnexpectedError(expected400, prodEnv, loader)).toBe(false);
    expect(await mod.reportUnexpectedError(expected403, prodEnv, loader)).toBe(false);
    expect(await mod.reportUnexpectedError(expected429, prodEnv, loader)).toBe(false);
    expect(await mod.reportUnexpectedError(expectedAbort, prodEnv, loader)).toBe(false);
    expect(await mod.reportUnexpectedError(route404, prodEnv, loader)).toBe(false);
    expect(loader).not.toHaveBeenCalled();

    const unexpectedRuntime = new TypeError("Cannot read properties of undefined");
    const unexpected500 = new AppError({
      code: "HTTP_ERROR",
      status: 500,
      message_key: "errors:x",
    });
    expect(await mod.reportUnexpectedError(unexpectedRuntime, prodEnv, loader)).toBe(true);
    expect(await mod.reportUnexpectedError(unexpected500, prodEnv, loader)).toBe(true);

    expect(loader).toHaveBeenCalledTimes(1);
    expect(capture).toHaveBeenCalledTimes(2);
    expect(capture).toHaveBeenNthCalledWith(1, unexpectedRuntime);
    expect(capture).toHaveBeenNthCalledWith(2, unexpected500);
  });
});
