import { describe, expect, it } from "vitest";
import {
  cairoDateBoundaryToIso,
  cairoLocalToIso,
  formatCairoDate,
  formatCairoDateTime,
  formatCairoTime,
  formatDurationFromSeconds,
  getCairoDayKey,
  isAfterNow,
  isBeforeNow,
  isoToCairoLocal,
} from "./time";

describe("Cairo time conversion", () => {
  it("rejects a local time skipped by the daylight-saving jump", () => {
    expect(() => cairoLocalToIso("2024-04-26T00:30")).toThrow(/does not exist/);
  });

  it("requires a choice for a repeated local time and resolves both instants", () => {
    const earlier = cairoLocalToIso("2024-10-31T23:30", "earlier");
    const later = cairoLocalToIso("2024-10-31T23:30", "later");
    expect(() => cairoLocalToIso("2024-10-31T23:30")).toThrow(/ambiguous/);
    expect(new Date(later).getTime() - new Date(earlier).getTime()).toBe(60 * 60 * 1000);
  });

  it("preserves midnight boundaries and round-trips ordinary Cairo times", () => {
    const midnight = cairoLocalToIso("2024-03-01T00:00");
    expect(isoToCairoLocal(midnight)).toBe("2024-03-01T00:00");
    const timestamp = cairoLocalToIso("2024-06-15T13:45");
    expect(isoToCairoLocal(timestamp)).toBe("2024-06-15T13:45");
    expect(formatCairoDateTime(timestamp, "en-EG")).toContain("Jun");
  });

  it("converts day-level homework boundaries in Cairo time", () => {
    expect(isoToCairoLocal(cairoDateBoundaryToIso("2026-11-28", "startOfDay"))).toBe(
      "2026-11-28T00:00",
    );
    expect(isoToCairoLocal(cairoDateBoundaryToIso("2026-11-28", "endOfDay"))).toBe(
      "2026-11-28T23:59",
    );
    expect(() => cairoDateBoundaryToIso("2026-02-30", "startOfDay")).toThrow(RangeError);
  });

  it("compares instants against the injected clock and computes Cairo day keys", () => {
    const now = new Date("2024-03-01T00:00:00.000Z");
    expect(isBeforeNow("2024-02-29T23:59:59.000Z", now)).toBe(true);
    expect(isAfterNow("2024-03-01T00:00:01.000Z", now)).toBe(true);
    // 22:30 UTC on Nov 29 is 00:30 Cairo (+02:00) on Nov 30!
    expect(getCairoDayKey("2026-11-29T22:30:00.000Z")).toBe("2026-11-30");
    expect(getCairoDayKey("not-a-date")).toBe("invalid-date");
    expect(formatCairoDate("2026-11-29T22:30:00.000Z", "en-EG")).toContain("30");
    expect(formatCairoTime("2026-11-29T22:30:00.000Z", "en-EG")).toMatch(/12:30|00:30/);
    expect(formatDurationFromSeconds(30, "en-EG")).toBe("< 1m");
    expect(formatDurationFromSeconds(30, "ar-EG")).toBe("أقل من دقيقة");
    expect(formatDurationFromSeconds(900, "en-EG")).toBe("15m");
    expect(formatDurationFromSeconds(900, "ar-EG")).toBe("15 د");
    expect(formatDurationFromSeconds(14400, "en-EG")).toBe("4h 0m");
    expect(formatDurationFromSeconds(14400, "ar-EG")).toBe("4 س 0 د");
    expect(formatDurationFromSeconds(93600, "en-EG")).toBe("1d 2h");
    expect(formatDurationFromSeconds(93600, "ar-EG")).toBe("1 ي 2 س");
  });
});
