import { axe } from "jest-axe";
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { UiProvider, type UiLinkProps } from "../providers/UiProvider";
import { BottomTabBar } from "./navigation/BottomTabBar";
import { DesktopNavBar } from "./navigation/DesktopNavBar";
import { EditorialHighlight } from "./typography/EditorialHighlight";
import { SectionHeader } from "./layout/SectionHeader";
import { SegmentedProgress } from "./feedback/SegmentedProgress";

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
        <SectionHeader subtitle="This week" title="Upcoming" />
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
});
