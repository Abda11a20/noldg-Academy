import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { axe } from "jest-axe";
import { afterEach, describe, expect, it, vi } from "vitest";
import { UiProvider } from "../../providers/UiProvider";
import { QuestionPalette, type QuestionPaletteItem } from "./QuestionPalette";
import { SaveIndicator } from "./SaveIndicator";
import { TimerBadge } from "./TimerBadge";

afterEach(cleanup);

const paletteItems: QuestionPaletteItem[] = [
  { id: "q-1", index: 0, answered: true, current: true },
  { id: "q-2", index: 1, answered: false, current: false, flagged: true },
  { id: "q-3", index: 2, answered: true, current: false },
];

describe("assessment UI primitives", () => {
  it("renders QuestionPalette states, handles LTR/RTL arrow keys, and passes axe", async () => {
    const onSelect = vi.fn();
    const { container, rerender } = render(
      <UiProvider direction="ltr">
        <QuestionPalette
          items={paletteItems}
          itemLabel={(item) =>
            `Question ${item.index + 1}${item.answered ? " answered" : " unanswered"}${item.flagged ? " flagged" : ""}`
          }
          label="Question palette"
          onSelect={onSelect}
        />
      </UiProvider>,
    );

    const first = screen.getByRole("button", { name: "Question 1 answered" });
    const second = screen.getByRole("button", { name: "Question 2 unanswered flagged" });
    expect(first.getAttribute("aria-current")).toBe("step");
    expect(second.getAttribute("data-flagged")).toBe("true");

    first.focus();
    fireEvent.keyDown(first, { key: "ArrowRight" });
    expect(document.activeElement).toBe(second);
    fireEvent.keyDown(second, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(first);
    fireEvent.keyDown(first, { key: "Home" });
    expect(document.activeElement).toBe(first);

    fireEvent.click(second);
    expect(onSelect).toHaveBeenCalledWith(1);
    expect((await axe(container)).violations).toEqual([]);

    rerender(
      <UiProvider direction="rtl">
        <QuestionPalette
          items={paletteItems}
          itemLabel={(item) => `السؤال ${item.index + 1}`}
          label="لوحة الأسئلة"
          onSelect={onSelect}
        />
      </UiProvider>,
    );
    const arFirst = screen.getByRole("button", { name: "السؤال 1" });
    const arSecond = screen.getByRole("button", { name: "السؤال 2" });
    arFirst.focus();
    fireEvent.keyDown(arFirst, { key: "ArrowLeft" });
    expect(document.activeElement).toBe(arSecond);
    fireEvent.keyDown(arSecond, { key: "ArrowRight" });
    expect(document.activeElement).toBe(arFirst);
  });

  it("renders SaveIndicator across all save states with polite announcements and passes axe", async () => {
    const { container, rerender } = render(<SaveIndicator label="Saved" status="saved" />);
    expect(screen.getByRole("status").textContent).toContain("Saved");
    expect((await axe(container)).violations).toEqual([]);

    for (const status of ["saving", "retrying", "offline"] as const) {
      rerender(<SaveIndicator label={status} status={status} />);
      expect(screen.getByRole("status").textContent).toContain(status);
    }
  });

  it("renders TimerBadge tones, countdown formatting, threshold announcements, and passes axe", async () => {
    const { container, rerender } = render(
      <TimerBadge label="Remaining time" remainingSeconds={600} />,
    );
    expect(screen.getByLabelText("Remaining time").textContent).toBe("00:10:00");
    expect(container.querySelector("[data-timer-tone]")?.getAttribute("data-timer-tone")).toBe(
      "neutral",
    );
    expect((await axe(container)).violations).toEqual([]);

    rerender(
      <TimerBadge
        announcement="5 minutes remaining"
        label="Remaining time"
        remainingSeconds={240}
      />,
    );
    expect(container.querySelector("[data-timer-tone]")?.getAttribute("data-timer-tone")).toBe(
      "warning",
    );
    expect(screen.getByRole("status").textContent).toBe("5 minutes remaining");

    rerender(
      <TimerBadge announcement="1 minute remaining" label="Remaining time" remainingSeconds={45} />,
    );
    expect(container.querySelector("[data-timer-tone]")?.getAttribute("data-timer-tone")).toBe(
      "danger",
    );
    expect(screen.getByRole("status").textContent).toBe("1 minute remaining");
  });
});
