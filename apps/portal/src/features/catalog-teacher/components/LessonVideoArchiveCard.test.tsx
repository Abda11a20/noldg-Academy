import { cleanup, fireEvent, screen } from "@testing-library/react";
import type { CatalogLesson } from "@noldg/api/contracts/catalog";
import { afterEach, describe, expect, it, vi } from "vitest";
import { renderPage } from "../../../shared/testing/render-page";
import { LessonVideoArchiveCard } from "./LessonVideoArchiveCard";

afterEach(cleanup);

const baseLesson: CatalogLesson = {
  id: "lesson-arch-1",
  courseId: "course-1",
  title: "Limits Lesson",
  description: "Intro to limits",
  kind: "recorded",
  status: "published",
  availableFrom: "2026-01-01T10:00:00.000Z",
  availableUntil: "2026-01-08T10:00:00.000Z",
  access: "paid",
  videoState: "archived",
  attachments: [],
  startLocked: true,
  videoArchive: {
    status: "archived",
    provider: "backblaze-b2",
    key: "noldg-archive/teacher/course/lesson.mp4",
    sizeBytes: 1024 * 1024 * 25,
    archivedAt: "2026-02-10T10:00:00.000Z",
  },
};

describe("LessonVideoArchiveCard", () => {
  it("renders restore and download actions for archived lessons and hides restore while restoring", () => {
    const onRestore = vi.fn();
    const onDownload = vi.fn();
    const actions = { restoring: false, downloading: false, onRestore, onDownload };

    renderPage(<LessonVideoArchiveCard actions={actions} lesson={baseLesson} />);
    const buttons = screen.getAllByRole("button");
    expect(buttons).toHaveLength(2);
    fireEvent.click(buttons[0] as HTMLButtonElement);
    fireEvent.click(buttons[1] as HTMLButtonElement);
    expect(onRestore).toHaveBeenCalledOnce();
    expect(onDownload).toHaveBeenCalledOnce();
    cleanup();

    renderPage(
      <LessonVideoArchiveCard
        actions={actions}
        lesson={{
          ...baseLesson,
          videoState: "processing",
          videoArchive: { ...baseLesson.videoArchive!, status: "restoring" },
        }}
      />,
    );
    expect(screen.getAllByRole("button")).toHaveLength(1);
  });
});
