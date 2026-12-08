import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { setPlayStoreModeForTest } from "../../../shared/platform/play-store";
import { renderPage } from "../../../shared/testing/render-page";
import { BrowseProductCard } from "./BrowseProductCard";
import { TeacherCourseTabs } from "./TeacherCourseTabs";

beforeEach(async () => {
  await loadRouteNamespace("browse", "en");
  setPlayStoreModeForTest(undefined);
});

afterEach(() => {
  cleanup();
  setPlayStoreModeForTest(undefined);
});

describe("TeacherCourseTabs", () => {
  it("explains when course previews are unavailable", async () => {
    await i18n.changeLanguage("ar");
    renderPage(<TeacherCourseTabs courses={[]} enabled={false} arabic locale="ar" />);
    expect(await screen.findByText("معاينة الدورات غير متاحة")).toBeTruthy();
  });

  it("explains when the teacher has no course for the selected track", async () => {
    await i18n.changeLanguage("ar");
    renderPage(<TeacherCourseTabs courses={[]} enabled arabic locale="ar" />);
    expect(await screen.findByText("لا توجد دورات لهذا الصف")).toBeTruthy();
  });

  it("hides product pricing and subscribe CTA strictly in Play Store mode", async () => {
    await i18n.changeLanguage("en");
    setPlayStoreModeForTest(true);
    renderPage(
      <BrowseProductCard
        product={{
          id: "prod-1",
          name: "Algebra Bundle",
          kind: "bundle",
          pricing: {
            priceNow: 250,
            announcedCount: 4,
            remainingCount: 4,
            purchasable: true,
          },
        }}
      />,
    );
    expect(screen.getByText("Algebra Bundle")).toBeTruthy();
    expect(screen.queryByRole("link", { name: "Continue" })).toBeNull();
    expect(screen.queryByText(/250/)).toBeNull();
    expect(screen.getByText(/In-app enrollment is unavailable/i)).toBeTruthy();
  });
});
