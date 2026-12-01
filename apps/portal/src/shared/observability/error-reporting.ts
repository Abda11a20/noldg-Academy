import type { ErrorReportingClient, SentryInitConfig } from "./sentry-client";

const ERROR_REPORTING_SAMPLE_RATE = 1.0;

interface ErrorReportingEnv {
  readonly MODE?: string;
  readonly VITEST?: string | boolean;
  readonly VITE_DEMO_MODE?: string;
  readonly VITE_E2E_MOCKS?: string;
  readonly VITE_SENTRY_DSN?: string;
  readonly VITE_APP_RELEASE?: string;
  readonly VITE_APP_ENV?: string;
}

type SentryClientLoader = (config: SentryInitConfig) => Promise<ErrorReportingClient>;

let clientPromise: Promise<ErrorReportingClient | null> | null = null;

function isValidDsn(rawDsn: string | undefined): rawDsn is string {
  if (typeof rawDsn !== "string" || rawDsn.trim().length === 0) return false;
  try {
    const parsed = new URL(rawDsn.trim());
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

function isDisabledEnv(env: ErrorReportingEnv): boolean {
  return (
    env.VITE_DEMO_MODE === "true" ||
    env.VITE_E2E_MOCKS === "true" ||
    env.MODE === "test" ||
    Boolean(env.VITEST)
  );
}

function resolveConfig(env: ErrorReportingEnv): SentryInitConfig | null {
  if (isDisabledEnv(env) || !isValidDsn(env.VITE_SENTRY_DSN)) return null;
  const release = env.VITE_APP_RELEASE?.trim();
  const environment = env.VITE_APP_ENV?.trim() || env.MODE || "production";
  return {
    dsn: env.VITE_SENTRY_DSN.trim(),
    ...(release ? { release } : {}),
    environment,
    sampleRate: ERROR_REPORTING_SAMPLE_RATE,
    isUnexpected: isUnexpectedError,
  };
}

function isUnexpectedError(error: unknown): boolean {
  if (error instanceof Error && error.name === "AbortError") return false;
  if (typeof error === "object" && error !== null) {
    const candidate = error as { code?: unknown; status?: unknown };
    if (candidate.code === "ABORTED") return false;
    if (typeof candidate.status === "number" && candidate.status >= 400 && candidate.status < 500) {
      return false;
    }
  }
  return true;
}

async function defaultLoadClient(config: SentryInitConfig): Promise<ErrorReportingClient> {
  const { initializeSentryClient } = await import("./sentry-client");
  return initializeSentryClient(config);
}

function ensureClient(
  config: SentryInitConfig,
  loadClient: SentryClientLoader,
): Promise<ErrorReportingClient | null> {
  if (!clientPromise) {
    clientPromise = loadClient(config).catch(() => null);
  }
  return clientPromise;
}

function scheduleAfterFirstRender(callback: () => void): void {
  const runIdle = () => {
    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      window.requestIdleCallback(callback, { timeout: 2000 });
      return;
    }
    setTimeout(callback, 0);
  };
  if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
    window.requestAnimationFrame(() => runIdle());
    return;
  }
  setTimeout(callback, 0);
}

/** Lazily schedules Sentry initialization after first render when a public DSN is configured. */
export function scheduleErrorReportingInit(
  env: ErrorReportingEnv = import.meta.env,
  loadClient: SentryClientLoader = defaultLoadClient,
): void {
  const config = resolveConfig(env);
  if (!config) return;
  scheduleAfterFirstRender(() => {
    void ensureClient(config, loadClient);
  });
}

/** Captures an unexpected error through the lazily initialized Sentry client without user metadata. */
export async function reportUnexpectedError(
  error: unknown,
  env: ErrorReportingEnv = import.meta.env,
  loadClient: SentryClientLoader = defaultLoadClient,
): Promise<boolean> {
  if (!isUnexpectedError(error)) return false;
  const config = resolveConfig(env);
  if (!config) return false;
  const client = await ensureClient(config, loadClient);
  if (!client) return false;
  client.captureException(error);
  return true;
}
