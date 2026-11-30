import { act, render, screen } from "@testing-library/react";
import { MemoryRouter, Route, Routes } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { clearAuthSession, setAuthenticatedUser } from "../../shared/auth/auth-store";
import { RequireStudentTrack } from "./RequireStudentTrack";

const student = {
  id: "s1",
  name: "Student",
  email: "s@example.test",
  phone: "+201001234567",
  role: "student",
  status: "active",
} as Parameters<typeof setAuthenticatedUser>[0];

function renderAt(path: string, enabled: boolean) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route
          path="/browse"
          element={
            <RequireStudentTrack enabled={enabled}>
              <p>browse</p>
            </RequireStudentTrack>
          }
        />
        <Route path="/account" element={<p>account</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

describe("RequireStudentTrack", () => {
  afterEach(() => act(() => clearAuthSession()));

  it("redirects a trackless student to the account page when enabled", () => {
    act(() => setAuthenticatedUser(student));
    renderAt("/browse", true);
    expect(screen.getByText("account")).toBeTruthy();
  });

  it("lets a student with a track through", () => {
    act(() => setAuthenticatedUser({ ...student, trackId: "t1" }));
    renderAt("/browse", true);
    expect(screen.getByText("browse")).toBeTruthy();
  });

  it("does nothing when disabled", () => {
    act(() => setAuthenticatedUser(student));
    renderAt("/browse", false);
    expect(screen.getByText("browse")).toBeTruthy();
  });
});
