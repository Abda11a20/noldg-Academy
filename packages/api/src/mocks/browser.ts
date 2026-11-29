import { setupWorker } from "msw/browser";
import { handlers } from "./handlers";

const browserWorker = setupWorker(...handlers);

function readFrameRequest(data: unknown): Request | undefined {
  if (typeof data !== "object" || data === null || !("request" in data)) return undefined;
  return data.request instanceof Request ? data.request : undefined;
}

/** Starts the browser mock worker, bypassing same-origin non-API navigations and static assets. */
export function startBrowserMockWorker() {
  return browserWorker.start({
    onUnhandledFrame({ frame, defaults }) {
      const request = readFrameRequest(frame.data);
      if (request) {
        const url = new URL(request.url);
        if (url.origin === window.location.origin && !url.pathname.startsWith("/api/")) return;
      }
      defaults.error();
    },
  });
}
