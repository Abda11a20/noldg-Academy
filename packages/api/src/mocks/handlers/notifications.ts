import { http, HttpResponse } from "msw";
import { API_BASE_URL } from "../../constants/http";
import { getMockNotifications, setMockNotifications } from "./notifications-store";

function unreadTotal(): number {
  return getMockNotifications().filter((item) => item.readAt === null).length;
}

export const notificationHandlers = [
  http.get(`${API_BASE_URL}/notifications/stream`, ({ request }) => {
    const encoder = new TextEncoder();
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(encoder.encode(": ping\n\n"));
        const closeStream = () => {
          try {
            controller.close();
          } catch {
            // Stream already closed by client teardown.
          }
        };
        if (request.signal.aborted) {
          closeStream();
          return;
        }
        request.signal.addEventListener("abort", closeStream, { once: true });
      },
    });
    return new HttpResponse(stream, {
      status: 200,
      headers: {
        "content-type": "text/event-stream; charset=utf-8",
        "cache-control": "no-cache, no-transform",
      },
    });
  }),
  http.get(`${API_BASE_URL}/notifications`, ({ request }) => {
    const url = new URL(request.url);
    const page = Math.max(1, Number(url.searchParams.get("page") ?? 1));
    const pageSize = Math.max(1, Number(url.searchParams.get("limit") ?? 20));
    const unreadParam = url.searchParams.get("unread");
    const typeParam = url.searchParams.get("type");
    const all = getMockNotifications();
    const filtered = all.filter((item) => {
      if (unreadParam === "true" && item.readAt !== null) return false;
      if (unreadParam === "false" && item.readAt === null) return false;
      if (typeParam && item.type !== typeParam) return false;
      return true;
    });
    return HttpResponse.json({
      items: filtered.slice((page - 1) * pageSize, page * pageSize),
      page,
      pageSize,
      total: filtered.length,
      unreadCount: unreadTotal(),
    });
  }),
  http.patch(`${API_BASE_URL}/notifications/read-all`, () => {
    const now = new Date().toISOString();
    setMockNotifications(
      getMockNotifications().map((item) => (item.readAt ? item : { ...item, readAt: now })),
    );
    return HttpResponse.json({ success: true, unreadCount: 0 });
  }),
  http.patch(`${API_BASE_URL}/notifications/:notificationId/read`, ({ params }) => {
    const id = String(params.notificationId);
    const all = getMockNotifications();
    const exists = all.some((item) => item.id === id);
    if (!exists) {
      return HttpResponse.json({ error: { code: "NOT_FOUND" } }, { status: 404 });
    }
    const now = new Date().toISOString();
    setMockNotifications(
      all.map((item) => (item.id === id ? { ...item, readAt: item.readAt ?? now } : item)),
    );
    return HttpResponse.json({ id, readAt: now, unreadCount: unreadTotal(), success: true });
  }),
  http.post(`${API_BASE_URL}/notifications/push-tokens`, async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as { platform?: string };
    const platform =
      body.platform === "android" || body.platform === "ios" || body.platform === "web"
        ? body.platform
        : "android";
    return HttpResponse.json({
      id: "mock-push-token-1",
      platform,
      registered: true,
      updatedAt: new Date().toISOString(),
    });
  }),
  http.delete(`${API_BASE_URL}/notifications/push-tokens`, () =>
    HttpResponse.json({ unregistered: true, removed: 1 }),
  ),
];
