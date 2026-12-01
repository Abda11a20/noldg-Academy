import { captureException, init } from "@sentry/browser";
import { scrubBreadcrumb, scrubEvent } from "./scrub";

export interface SentryInitConfig {
  readonly dsn: string;
  readonly environment: string;
  readonly release?: string;
  readonly sampleRate: number;
  readonly isUnexpected: (error: unknown) => boolean;
}

export interface ErrorReportingClient {
  captureException(error: unknown): void;
}

/** Lazily loaded Sentry browser client; never imported into the initial /login chunk. */
export function initializeSentryClient(config: SentryInitConfig): ErrorReportingClient {
  init({
    dsn: config.dsn,
    ...(config.release ? { release: config.release } : {}),
    environment: config.environment,
    sampleRate: config.sampleRate,
    // Sentry v11 replaced `sendDefaultPii: false` with explicit `dataCollection` opt-outs.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      stackFrameVariables: false,
    },
    tracesSampleRate: 0,
    replaysSessionSampleRate: 0,
    replaysOnErrorSampleRate: 0,
    beforeSend(event, hint) {
      if (hint.originalException !== undefined && !config.isUnexpected(hint.originalException)) {
        return null;
      }
      return scrubEvent(event);
    },
    beforeBreadcrumb(breadcrumb) {
      return scrubBreadcrumb(breadcrumb);
    },
  });

  return {
    captureException(error: unknown) {
      captureException(error);
    },
  };
}
