import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Logo } from "../components/logo/Logo";
import { Button } from "../components/button/Button";
import { ThemeProvider, useTheme } from "./ThemeProvider";
import { ThemeSwatch } from "./ThemeSwatch";
import { DEFAULT_PORTAL_THEME, type PortalTheme } from "./theme";

function ThemeProbe() {
  const { theme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="active-theme">{theme}</span>
      <ThemeSwatch targetTheme={theme === "green" ? "sky" : "green"} />
      <Button onClick={toggleTheme}>Switch theme</Button>
    </div>
  );
}

afterEach(() => {
  delete document.documentElement.dataset.theme;
});

describe("ThemeProvider and vector Logo", () => {
  it("defaults to green, toggles to sky, and calls injected persistence hooks", async () => {
    const user = userEvent.setup();
    let saved: PortalTheme = DEFAULT_PORTAL_THEME;
    const writeTheme = vi.fn((next: PortalTheme) => {
      saved = next;
    });
    render(
      <ThemeProvider readTheme={() => saved} writeTheme={writeTheme}>
        <ThemeProbe />
      </ThemeProvider>,
    );
    expect(screen.getByTestId("active-theme")).toHaveTextContent(DEFAULT_PORTAL_THEME);
    expect(document.documentElement.dataset.theme).toBe("green");

    await user.click(screen.getByRole("button", { name: "Switch theme" }));
    expect(screen.getByTestId("active-theme")).toHaveTextContent("sky");
    expect(document.documentElement.dataset.theme).toBe("sky");
    expect(saved).toBe("sky");
  });

  it("renders wordmark, lockup, and mark SVG variants with semantic color tokens", () => {
    const { rerender } = render(<Logo alt="Noldg logo" />);
    expect(screen.getByRole("img", { name: "Noldg logo" })).toBeInTheDocument();
    rerender(<Logo alt="Noldg full lockup" variant="lockup" />);
    expect(screen.getByRole("img", { name: "Noldg full lockup" })).toBeInTheDocument();
    rerender(<Logo alt="Noldg monogram" variant="mark" />);
    expect(screen.getByRole("img", { name: "Noldg monogram" })).toBeInTheDocument();
  });
});
