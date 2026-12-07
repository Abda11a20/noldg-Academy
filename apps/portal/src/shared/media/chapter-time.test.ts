import { describe, expect, it } from "vitest";
import { formatChapterTime, parseChapterTime } from "./chapter-time";

describe("chapter timestamp formatting and parsing", () => {
  it("formats MM:SS and H:MM:SS cleanly", () => {
    expect(formatChapterTime(0)).toBe("00:00");
    expect(formatChapterTime(125)).toBe("02:05");
    expect(formatChapterTime(3661)).toBe("1:01:01");
  });

  it("parses valid timestamps and rejects malformed or out-of-range inputs", () => {
    expect(parseChapterTime("05:30")).toBe(330);
    expect(parseChapterTime("1:05:30")).toBe(3930);
    expect(parseChapterTime("90")).toBe(90);
    expect(parseChapterTime("05:60")).toBeNull();
    expect(parseChapterTime("1:65:00")).toBeNull();
    expect(parseChapterTime("abc")).toBeNull();
    expect(parseChapterTime("")).toBeNull();
  });
});
