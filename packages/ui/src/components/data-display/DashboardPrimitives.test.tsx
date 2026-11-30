import { axe } from "jest-axe";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { Button } from "../button/Button";
import { AlertList } from "../feedback/AlertList";
import { StatGrid } from "../layout/StatGrid";
import { StatCard } from "./StatCard";
import { ProgressList } from "./ProgressList";
import { UiProvider } from "../../providers/UiProvider";

describe("Dashboard UI primitives (StatGrid, ProgressList, AlertList)", () => {
  it("renders StatGrid responsive columns in LTR and RTL and passes axe", async () => {
    const { container, rerender } = render(
      <UiProvider direction="ltr">
        <StatGrid>
          <StatCard label="Watched lessons" value="6" />
          <StatCard label="Available now" value="9" />
        </StatGrid>
      </UiProvider>,
    );
    expect(container.firstElementChild?.className).toContain("lg:grid-cols-4");
    expect((await axe(container)).violations).toHaveLength(0);

    rerender(
      <UiProvider direction="rtl">
        <StatGrid columns={3} className="custom-grid">
          <StatCard label="الحصص" value="12" />
        </StatGrid>
      </UiProvider>,
    );
    expect(container.firstElementChild?.className).toContain("lg:grid-cols-3");
    expect(container.firstElementChild?.className).toContain("custom-grid");
    expect((await axe(container)).violations).toHaveLength(0);
  });

  it("renders ProgressList with optional secondary copy and keyboard-operable actions, passing axe", async () => {
    const user = userEvent.setup();
    const onOpen = vi.fn();
    const { container } = render(
      <UiProvider direction="rtl">
        <ProgressList
          items={[
            {
              id: "lesson-1",
              label: "مقدمة الجبر",
              value: "70%",
              progress: 70,
              secondary: "أ. أحمد حسن",
              action: (
                <Button onClick={onOpen} size="sm" variant="secondary">
                  متابعة
                </Button>
              ),
            },
            {
              id: "lesson-2",
              label: "المعادلات",
              value: "100%",
              progress: 100,
            },
          ]}
          label="قائمة التقدم"
        />
      </UiProvider>,
    );

    expect(screen.getByRole("list", { name: "قائمة التقدم" })).toBeInTheDocument();
    expect(screen.getByText("أ. أحمد حسن")).toBeInTheDocument();
    expect(screen.getAllByRole("progressbar")).toHaveLength(2);
    expect((await axe(container)).violations).toHaveLength(0);

    const openBtn = screen.getByRole("button", { name: "متابعة" });
    openBtn.focus();
    await user.keyboard("{Enter}");
    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it("renders AlertList across tones with optional actions, passing keyboard and axe checks", async () => {
    const user = userEvent.setup();
    const onFix = vi.fn();
    const { container } = render(
      <UiProvider direction="ltr">
        <AlertList
          items={[
            {
              id: "alert-1",
              tone: "danger",
              title: "Video processing failed",
              message: "Re-upload the lesson video to publish.",
              action: (
                <Button onClick={onFix} size="sm" variant="secondary">
                  Open lesson
                </Button>
              ),
            },
            {
              id: "alert-2",
              tone: "warning",
              message: "Exam closes soon.",
            },
          ]}
          label="Dashboard alerts"
        />
      </UiProvider>,
    );

    expect(screen.getByRole("list", { name: "Dashboard alerts" })).toBeInTheDocument();
    expect(screen.getByText("Video processing failed")).toBeInTheDocument();
    expect(screen.getByText("Exam closes soon.")).toBeInTheDocument();
    expect((await axe(container)).violations).toHaveLength(0);

    const fixBtn = screen.getByRole("button", { name: "Open lesson" });
    fixBtn.focus();
    await user.keyboard(" ");
    expect(onFix).toHaveBeenCalledTimes(1);
  });
});
