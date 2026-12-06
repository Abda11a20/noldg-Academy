import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Logo } from "../components/logo/Logo";
import { Button } from "../components/button/Button";
import { ThemeProvider, useTheme } from "./ThemeProvider";
import { ThemeSwatch } from "./ThemeSwatch";
import { DEFAULT_PORTAL_THEME, type PortalTheme } from "./theme";

function ThemeProbe() {
  const { theme, setTheme, toggleTheme } = useTheme();
  return (
    <div>
      <span data-testid="active-theme">{theme}</span>
      <ThemeSwatch targetTheme={theme === "green" ? "sky" : "green"} />
      <Button onClick={toggleTheme}>Switch theme</Button>
      <Button onClick={() => setTheme("green")}>Reset green</Button>
    </div>
  );
}

afterEach(() => {
  delete document.documentElement.dataset.theme;
  document.documentElement.style.removeProperty("--paper");
  document.querySelectorAll('meta[name="theme-color"]').forEach((node) => node.remove());
});

describe("ThemeProvider and vector Logo", () => {
  it("defaults to green, toggles to sky, sets theme directly, and syncs meta theme-color", async () => {
    const user = userEvent.setup();
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    document.head.appendChild(meta);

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

    document.documentElement.style.setProperty("--paper", "paper-sky-token");
    await user.click(screen.getByRole("button", { name: "Switch theme" }));
    expect(screen.getByTestId("active-theme")).toHaveTextContent("sky");
    expect(document.documentElement.dataset.theme).toBe("sky");
    expect(meta.content).toBe("paper-sky-token");
    expect(saved).toBe("sky");

    await user.click(screen.getByRole("button", { name: "Switch theme" }));
    expect(screen.getByTestId("active-theme")).toHaveTextContent("green");

    await user.click(screen.getByRole("button", { name: "Reset green" }));
    expect(screen.getByTestId("active-theme")).toHaveTextContent("green");
  });

  it("supports default context fallback and initialTheme without persistence hooks", async () => {
    const user = userEvent.setup();
    const fallback = render(<ThemeProbe />);
    expect(screen.getByTestId("active-theme")).toHaveTextContent("green");
    await user.click(screen.getByRole("button", { name: "Switch theme" }));
    await user.click(screen.getByRole("button", { name: "Reset green" }));
    fallback.unmount();

    const { unmount } = render(
      <ThemeProvider initialTheme="sky">
        <ThemeProbe />
      </ThemeProvider>,
    );
    expect(screen.getAllByTestId("active-theme").at(-1)).toHaveTextContent("sky");
    unmount();

    const fresh = render(
      <ThemeProvider>
        <ThemeProbe />
      </ThemeProvider>,
    );
    expect(document.documentElement.dataset.theme).toBe("green");
    fresh.unmount();
  });

  it("renders wordmark, lockup, and mark SVG variants including inverted mode", () => {
    const { rerender } = render(<Logo alt="Noldg logo" />);
    expect(screen.getByRole("img", { name: "Noldg logo" })).toBeInTheDocument();
    rerender(<Logo alt="Noldg inverted" inverted />);
    expect(screen.getByRole("img", { name: "Noldg inverted" })).toBeInTheDocument();
    rerender(<Logo alt="Noldg full lockup" variant="lockup" />);
    expect(screen.getByRole("img", { name: "Noldg full lockup" })).toBeInTheDocument();
    rerender(<Logo alt="Noldg monogram" variant="mark" />);
    expect(screen.getByRole("img", { name: "Noldg monogram" })).toBeInTheDocument();
    rerender(<Logo alt="Noldg app icon" variant="appIcon" />);
    expect(screen.getByRole("img", { name: "Noldg app icon" })).toBeInTheDocument();
  });
});
