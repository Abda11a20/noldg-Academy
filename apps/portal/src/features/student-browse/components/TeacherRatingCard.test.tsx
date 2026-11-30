import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Route, Routes } from "react-router";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { API_BASE_URL } from "@noldg/api/constants/http";
import { capabilities } from "@noldg/api/config/capabilities";
import { tokenStore } from "@noldg/api/auth/token-store";
import { MOCK_ACCESS_TOKEN } from "@noldg/api/mocks/fixtures/auth";
import {
  http,
  HttpResponse,
  nodeServer,
  resetTeacherStudentsMockState,
} from "@noldg/api/mocks/testing";
import i18n from "../../../shared/i18n";
import { loadRouteNamespace } from "../../../shared/i18n/load-route-namespace";
import { renderPage } from "../../../shared/testing/render-page";
import { TeacherDetailPage } from "../pages/TeacherDetailPage";

beforeEach(async () => {
  resetTeacherStudentsMockState();
  tokenStore.setSession({ accessToken: MOCK_ACCESS_TOKEN });
  await loadRouteNamespace("browse", "en");
  await i18n.changeLanguage("en");
});

afterEach(() => {
  cleanup();
});

function renderTeacher(teacherId: string) {
  return renderPage(
    <Routes>
      <Route element={<TeacherDetailPage />} path="/student/teachers/:teacherId" />
    </Routes>,
    undefined,
    [`/student/teachers/${teacherId}`],
  );
}

describe("TeacherRatingCard on TeacherDetailPage", () => {
  it("loads existing rating, updates star-only rating with no comment input, and shows saved notice", async () => {
    const user = userEvent.setup();
    renderTeacher("browse-teacher-1");

    expect(await screen.findByRole("heading", { name: "Rate this teacher" })).toBeTruthy();
    expect(await screen.findByText("Your current rating: 4 out of 5")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();

    await user.click(screen.getByRole("button", { name: "5 out of 5 stars" }));
    await user.click(screen.getByRole("button", { name: "Update rating" }));

    expect(await screen.findByText("Your rating has been saved.")).toBeTruthy();
    expect(screen.getByText("Your current rating: 5 out of 5")).toBeTruthy();
    expect(screen.queryByRole("textbox")).toBeNull();
  });

  it("submits initial rating for a teacher whose average is hidden until >= 3 ratings", async () => {
    const user = userEvent.setup();
    renderTeacher("browse-teacher-2");

    expect(await screen.findByText("New")).toBeTruthy();
    expect(screen.getByText("Select from 1 to 5 stars to submit your rating.")).toBeTruthy();
    expect(screen.getByRole("button", { name: "Submit rating" })).toHaveProperty("disabled", true);

    await user.click(screen.getByRole("button", { name: "5 out of 5 stars" }));
    await user.click(screen.getByRole("button", { name: "Submit rating" }));

    expect(await screen.findByText("Your rating has been saved.")).toBeTruthy();
  });

  it("shows clear ineligible copy when canRate is false and maps RATING_NOT_ALLOWED / 500 / capability-off", async () => {
    const user = userEvent.setup();
    renderTeacher("browse-teacher-3");

    expect(
      await screen.findByText("Students who completed a purchase from this teacher can rate them."),
    ).toBeTruthy();
    expect(screen.queryByRole("button", { name: "Submit rating" })).toBeNull();
    cleanup();

    nodeServer.use(
      http.put(`${API_BASE_URL}/teachers/:teacherId/rating`, () =>
        HttpResponse.json({ error: { code: "RATING_NOT_ALLOWED" } }, { status: 403 }),
      ),
    );
    renderTeacher("browse-teacher-2");
    await screen.findByRole("heading", { name: "Rate this teacher" });
    await user.click(screen.getByRole("button", { name: "4 out of 5 stars" }));
    await user.click(screen.getByRole("button", { name: "Submit rating" }));
    expect(
      await screen.findByText("Students who completed a purchase from this teacher can rate them."),
    ).toBeTruthy();
    cleanup();

    nodeServer.use(
      http.put(`${API_BASE_URL}/teachers/:teacherId/rating`, () =>
        HttpResponse.json({ error: { code: "SERVER_ERROR" } }, { status: 500 }),
      ),
    );
    renderTeacher("browse-teacher-2");
    await screen.findByRole("heading", { name: "Rate this teacher" });
    await user.click(screen.getByRole("button", { name: "3 out of 5 stars" }));
    await user.click(screen.getByRole("button", { name: "Submit rating" }));
    expect(await screen.findByText("Could not save your rating. Please try again.")).toBeTruthy();
    cleanup();
    nodeServer.resetHandlers();

    const original = capabilities.ratingSubmit;
    capabilities.ratingSubmit = false;
    renderTeacher("browse-teacher-1");
    expect(await screen.findByText("Teacher ratings are not available yet.")).toBeTruthy();
    capabilities.ratingSubmit = original;
  });
});
