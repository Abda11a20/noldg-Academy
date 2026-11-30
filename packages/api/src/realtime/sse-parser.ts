export interface ParsedSseEvent {
  event: string;
  data: string;
  id?: string | undefined;
}

export interface SseParserHandlers {
  onEvent: (event: ParsedSseEvent) => void;
  onRetry?: (retryMs: number) => void;
  onComment?: (comment: string) => void;
}

export interface SseParser {
  feed(chunk: Uint8Array | string): void;
  flush(): void;
  getLastEventId(): string | undefined;
}

function parseFieldLine(line: string): { field: string; value: string } {
  const colonIndex = line.indexOf(":");
  if (colonIndex === -1) return { field: line, value: "" };
  const field = line.slice(0, colonIndex);
  const rawValue = line.slice(colonIndex + 1);
  return { field, value: rawValue.startsWith(" ") ? rawValue.slice(1) : rawValue };
}

function parseRetryValue(value: string): number | null {
  if (!/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

/** Incremental WHATWG Server-Sent Events parser supporting split UTF-8 chunks and multi-line data. */
export function createSseParser(handlers: SseParserHandlers): SseParser {
  const decoder = new TextDecoder("utf-8", { fatal: false });
  let buffer = "";
  let skipLeadingLf = false;
  let eventName = "";
  let dataLines: string[] = [];
  let lastEventId: string | undefined;

  const dispatchEvent = () => {
    if (dataLines.length === 0) {
      eventName = "";
      return;
    }
    const event: ParsedSseEvent = {
      event: eventName || "message",
      data: dataLines.join("\n"),
      ...(lastEventId !== undefined ? { id: lastEventId } : {}),
    };
    eventName = "";
    dataLines = [];
    handlers.onEvent(event);
  };

  const applyField = (field: string, value: string) => {
    if (field === "data") dataLines.push(value);
    else if (field === "event") eventName = value;
    else if (field === "id" && !value.includes("\0")) lastEventId = value;
    else if (field === "retry") {
      const retryMs = parseRetryValue(value);
      if (retryMs !== null) handlers.onRetry?.(retryMs);
    }
  };

  const processLine = (line: string) => {
    if (line === "") {
      dispatchEvent();
      return;
    }
    if (line.startsWith(":")) {
      handlers.onComment?.(line.slice(1).trim());
      return;
    }
    const { field, value } = parseFieldLine(line);
    applyField(field, value);
  };

  const drainBuffer = () => {
    let cursor = 0;
    if (skipLeadingLf && buffer.startsWith("\n")) {
      cursor = 1;
    }
    skipLeadingLf = false;

    for (let index = cursor; index < buffer.length; index += 1) {
      const char = buffer[index];
      if (char !== "\n" && char !== "\r") continue;
      processLine(buffer.slice(cursor, index));
      if (char === "\r") {
        if (index + 1 < buffer.length && buffer[index + 1] === "\n") {
          index += 1;
        } else if (index + 1 === buffer.length) {
          skipLeadingLf = true;
        }
      }
      cursor = index + 1;
    }
    buffer = buffer.slice(cursor);
  };

  return {
    feed(chunk) {
      const text = typeof chunk === "string" ? chunk : decoder.decode(chunk, { stream: true });
      if (!text) return;
      buffer += text;
      drainBuffer();
    },
    flush() {
      const tail = decoder.decode();
      if (tail) {
        buffer += tail;
        drainBuffer();
      }
      if (buffer.length > 0) {
        processLine(buffer);
        buffer = "";
      }
      dispatchEvent();
    },
    getLastEventId() {
      return lastEventId;
    },
  };
}
