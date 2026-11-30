import { describe, expect, it, vi } from "vitest";
import { createSseParser, type ParsedSseEvent } from "./sse-parser";

describe("createSseParser", () => {
  it("parses events split across chunk boundaries including multi-byte UTF-8 Arabic text", () => {
    const events: ParsedSseEvent[] = [];
    const comments: string[] = [];
    const retries: number[] = [];
    const parser = createSseParser({
      onEvent: (event) => events.push(event),
      onComment: (comment) => comments.push(comment),
      onRetry: (ms) => retries.push(ms),
    });

    const fullFrame = [
      ": ping",
      "retry: 4500",
      "id: evt-1",
      "event: notification",
      'data: {"title":"تم قبول الطلب",',
      'data: "body":"تفاصيل الطلب"}',
      "",
      "",
    ].join("\r\n");

    const bytes = new TextEncoder().encode(fullFrame);
    // Feed 3 bytes at a time so both CRLF pairs and multi-byte Arabic characters split across chunks.
    for (let offset = 0; offset < bytes.length; offset += 3) {
      parser.feed(bytes.slice(offset, offset + 3));
    }
    parser.flush();

    expect(comments).toEqual(["ping"]);
    expect(retries).toEqual([4500]);
    expect(events).toEqual([
      {
        event: "notification",
        id: "evt-1",
        data: '{"title":"تم قبول الطلب",\n"body":"تفاصيل الطلب"}',
      },
    ]);
    expect(parser.getLastEventId()).toBe("evt-1");
  });

  it("ignores invalid retry values, null-byte ids, fieldless comments, and empty blocks", () => {
    const events: ParsedSseEvent[] = [];
    const onRetry = vi.fn();
    const parser = createSseParser({
      onEvent: (event) => events.push(event),
      onRetry,
    });

    parser.feed("retry: nope\nid: bad\0id\n\n");
    parser.feed("event: ignored\n\n");
    parser.feed("id: ok-2\r");
    parser.feed("\ndata: line1\ndata:line2\n\n");
    parser.feed("data: trailing-no-newline");
    parser.flush();

    expect(onRetry).not.toHaveBeenCalled();
    expect(events).toEqual([
      { event: "message", id: "ok-2", data: "line1\nline2" },
      { event: "message", id: "ok-2", data: "trailing-no-newline" },
    ]);
  });
});
