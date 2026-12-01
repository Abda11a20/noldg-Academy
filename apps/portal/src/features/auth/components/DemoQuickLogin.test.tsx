import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, useLocation } from "react-router";
import { afterEach, describe, expect, it } from "vitest";
import { UiProvider } from "@noldg/ui/shell";
import i18n from "../../../shared/i18n";
import { clearAuthSession, useAuthSnapshot } from "../../../shared/auth/auth-store";
import { DEMO_MARKERS } from "../../../shared/demo/demo-markers";
import { DemoQuickLogin } from "./DemoQuickLogin";

function LocationAndRoleReadout() {
  const location = useLocation();
  const session = useAuthSnapshot();
  return (
    <div>
      <span data-testid="pathname">{location.pathname}</span>
      <span data-testid="role">{session.user?.role ?? "anonymous"}</span>
    </div>
  );
}

function renderDemoQuickLogin() {
  const queryClient = new QueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <UiProvider direction="ltr">
        <MemoryRouter initialEntries={["/login"]}>
          <DemoQuickLogin />
          <LocationAndRoleReadout />
        </MemoryRouter>
      </UiProvider>
    </QueryClientProvider>,
  );
}

describe("DemoQuickLogin", () => {
  afterEach(async () => {
    await act(async () => {
      clearAuthSession();
      await i18n.changeLanguage("ar");
    });
  });

  it("signs in as student, teacher, admin, and super admin through mock auth", async () => {
    await act(async () => {
      await i18n.changeLanguage("en");
    });
    const user = userEvent.setup();
    const { container } = renderDemoQuickLogin();
    expect(
      container.querySelector(`[data-demo-marker="${DEMO_MARKERS.quickLogin}"]`),
    ).not.toBeNull();

    const cases = [
      { label: "Sign in as student", expectedPath: "/student", expectedRole: "student" },
      { label: "Sign in as teacher", expectedPath: "/teacher", expectedRole: "teacher" },
      { label: "Sign in as admin", expectedPath: "/admin", expectedRole: "admin" },
      { label: "Sign in as super admin", expectedPath: "/admin", expectedRole: "super_admin" },
    ] as const;

    for (const item of cases) {
      const button = screen.getByRole("button", { name: item.label });
      await user.click(button);
      await waitFor(() => {
        expect(screen.getByTestId("pathname").textContent).toBe(item.expectedPath);
        expect(screen.getByTestId("role").textContent).toBe(item.expectedRole);
        expect((button as HTMLButtonElement).disabled).toBe(false);
      });
    }
  });
});
