import { act, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import i18n from "../i18n";
import { DemoBanner } from "./DemoBanner";
import { DEMO_MARKERS } from "./demo-markers";

describe("DemoBanner", () => {
  afterEach(async () => {
    await act(async () => {
      await i18n.changeLanguage("ar");
    });
  });

  it("renders translated fake-data demo notice in Arabic and English inside a complementary landmark", async () => {
    await act(async () => {
      await i18n.changeLanguage("ar");
    });
    const { container } = render(<DemoBanner />);
    expect(screen.getByRole("complementary", { name: "تنبيه النسخة التجريبية" })).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("نسخة تجريبية ببيانات وهمية");
    expect(container.querySelector(`[data-demo-marker="${DEMO_MARKERS.banner}"]`)).not.toBeNull();

    await act(async () => {
      await i18n.changeLanguage("en");
    });
    expect(screen.getByRole("complementary", { name: "Demo mode notice" })).toBeDefined();
    expect(screen.getByRole("status").textContent).toBe("Demo with fake data");
  });
});
