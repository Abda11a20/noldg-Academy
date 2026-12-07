import { useState } from "react";
import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { LessonChapter } from "@noldg/api/contracts/catalog";
import { afterEach, describe, expect, it } from "vitest";
import { renderPage } from "../../../shared/testing/render-page";
import { LessonChaptersSection } from "./LessonChaptersSection";

afterEach(cleanup);

function ControlledChaptersHarness() {
  const [chapters, setChapters] = useState<LessonChapter[]>([]);
  return <LessonChaptersSection chapters={chapters} onChange={setChapters} />;
}

describe("LessonChaptersSection", () => {
  it("adds sorted chapters, validates bad or duplicate timestamps, and removes chapters", () => {
    renderPage(<ControlledChaptersHarness />);

    fireEvent.click(screen.getByRole("button"));
    expect(screen.getByRole("alert")).toBeTruthy();

    const inputs = screen.getAllByRole("textbox");
    const timeInput = inputs[0] as HTMLInputElement;
    const titleInput = inputs[1] as HTMLInputElement;
    fireEvent.change(timeInput, { target: { value: "05:30" } });
    fireEvent.change(titleInput, { target: { value: "Solved Examples" } });
    fireEvent.click(screen.getAllByRole("button")[0] as HTMLButtonElement);
    expect(screen.getByText("Solved Examples")).toBeTruthy();

    fireEvent.change(timeInput, { target: { value: "00:00" } });
    fireEvent.change(titleInput, { target: { value: "Introduction" } });
    fireEvent.click(screen.getAllByRole("button")[0] as HTMLButtonElement);
    expect(screen.getByText("Introduction")).toBeTruthy();
    expect(screen.getByText("05:30")).toBeTruthy();

    fireEvent.change(timeInput, { target: { value: "05:30" } });
    fireEvent.change(titleInput, { target: { value: "Duplicate" } });
    fireEvent.click(screen.getAllByRole("button")[0] as HTMLButtonElement);
    expect(screen.getByRole("alert")).toBeTruthy();

    const buttons = screen.getAllByRole("button");
    fireEvent.click(buttons[buttons.length - 1] as HTMLButtonElement);
    expect(screen.queryByText("Solved Examples")).toBeNull();
  });
});
