import { cleanup, fireEvent, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderPage } from "../../../shared/testing/render-page";
import { LessonChaptersList } from "./LessonChaptersList";

afterEach(cleanup);

describe("LessonChaptersList", () => {
  it("renders nothing when no chapters exist and emits selected chapter timestamps", () => {
    const onSelectChapter = vi.fn();
    const empty = renderPage(
      <LessonChaptersList chapters={[]} onSelectChapter={onSelectChapter} />,
    );
    expect(empty.container.querySelector("h2")).toBeNull();
    empty.unmount();

    renderPage(
      <LessonChaptersList
        activeStartSeconds={0}
        chapters={[
          { title: "Concept Overview", startSeconds: 0 },
          { title: "Exam Problems", startSeconds: 420 },
        ]}
        onSelectChapter={onSelectChapter}
      />,
    );
    expect(screen.getByText("Concept Overview")).toBeTruthy();
    expect(screen.getByText("07:00")).toBeTruthy();
    fireEvent.click(screen.getByText("Exam Problems"));
    expect(onSelectChapter).toHaveBeenCalledWith(420);
  });
});
