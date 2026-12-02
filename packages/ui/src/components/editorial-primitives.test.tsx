import { axe } from "jest-axe";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { UiProvider, type UiLinkProps } from "../providers/UiProvider";
import { BottomTabBar } from "./navigation/BottomTabBar";
import { DesktopNavBar } from "./navigation/DesktopNavBar";
import { NavItem } from "./navigation/NavItem";
import { EditorialHighlight } from "./typography/EditorialHighlight";
import { SectionHeader } from "./layout/SectionHeader";
import { SegmentedProgress } from "./feedback/SegmentedProgress";
import { Link } from "./typography/Link";

function TestLink({ to, children, ...props }: UiLinkProps) {
  return (
    <a href={to} {...props}>
      {children}
    </a>
  );
}

describe("Editorial UI primitives", () => {
  it("renders BottomTabBar, DesktopNavBar, SectionHeader, EditorialHighlight, and SegmentedProgress accessibly", async () => {
    const items = [
      { to: "/student", label: "Home", icon: "home" as const, active: true },
      { to: "/student/teachers", label: "Teachers", icon: "users" as const },
    ];
    const { container } = render(
      <UiProvider direction="rtl" linkComponent={TestLink}>
        <DesktopNavBar items={items} label="Desktop navigation" />
        <SectionHeader
          action={
            <Link to="/all" tone="accent">
              All
            </Link>
          }
          subtitle="This week"
          title="Upcoming"
        />
        <SectionHeader
          action={
            <Link to="/band" tone="inherit">
              Open
            </Link>
          }
          inverted
          level={3}
          subtitle="Dark band"
          title="Inverted band"
        />
        <SectionHeader title="Plain section" />
        <h1>
          <EditorialHighlight>Continue where you left off</EditorialHighlight>
        </h1>
        <SegmentedProgress completed={3} label="Course progress" total={12} />
        <BottomTabBar items={items} label="Mobile tabs" />
      </UiProvider>,
    );

    const mobileNav = screen.getByRole("navigation", { name: "Mobile tabs" });
    expect(within(mobileNav).getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    const desktopNav = screen.getByRole("navigation", { name: "Desktop navigation" });
    expect(within(desktopNav).getByRole("link", { name: "Teachers" })).toBeInTheDocument();
    expect(screen.getByRole("progressbar", { name: "Course progress" })).toHaveAttribute(
      "aria-valuenow",
      "3",
    );
    expect((await axe(container)).violations).toHaveLength(0);
  });

  it("handles empty navigation lists and missing linkComponent safely", () => {
    const sample = [{ to: "/student", label: "Home", icon: "home" as const }];
    const { container } = render(
      <UiProvider direction="rtl">
        <BottomTabBar items={sample} label="No link mobile" />
        <DesktopNavBar items={sample} label="No link desktop" />
      </UiProvider>,
    );
    expect(container.querySelector("nav")).toBeNull();

    const empty = render(
      <UiProvider direction="rtl" linkComponent={TestLink}>
        <BottomTabBar items={[]} label="Empty mobile" />
        <DesktopNavBar items={[]} label="Empty desktop" />
      </UiProvider>,
    );
    expect(empty.container.querySelector("nav")).toBeNull();

    const errorSpy = vi.spyOn(console, "error").mockImplementation(() => undefined);
    expect(() =>
      render(
        <UiProvider direction="ltr">
          <NavItem icon="home" label="Home" to="/student" />
        </UiProvider>,
      ),
    ).toThrow("NavItem requires a UiProvider router link component.");
    errorSpy.mockRestore();
  });
});
