import { axe } from "jest-axe";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { UiProvider, type UiLinkProps } from "../providers/UiProvider";
import { BottomTabBar } from "./navigation/BottomTabBar";
import { MobileBackHeader } from "./navigation/MobileBackHeader";
import { NavItem } from "./navigation/NavItem";
import { SegmentTabs } from "./navigation/SegmentTabs";
import { Sidebar } from "./navigation/Sidebar";
import { Topbar } from "./navigation/Topbar";
import { EditorialHighlight } from "./typography/EditorialHighlight";
import { SectionHeader } from "./layout/SectionHeader";
import { StickyBottomBar } from "./layout/StickyBottomBar";
import { EditorialRow } from "./data-display/EditorialRow";
import { MetricStrip } from "./data-display/MetricStrip";
import { SurfacePanel } from "./data-display/SurfacePanel";
import { EditorialNote } from "./feedback/EditorialNote";
import { SegmentedProgress } from "./feedback/SegmentedProgress";
import { SearchField } from "./forms/SearchField";
import { Link } from "./typography/Link";

function TestLink({ to, children, ...props }: UiLinkProps) {
  return (
    <a href={to} {...props}>
      {children}
    </a>
  );
}

describe("Editorial UI primitives", () => {
  it("renders separated mobile/desktop navigation and editorial display primitives accessibly", async () => {
    const user = userEvent.setup();
    const onBack = vi.fn();
    const onTabChange = vi.fn();
    const onRowClick = vi.fn();
    const items = [
      { to: "/student", label: "Home", icon: "home" as const, active: true },
      { to: "/student/teachers", label: "Teachers", icon: "layoutGrid" as const, badge: "3" },
    ];

    const { container } = render(
      <UiProvider direction="rtl" linkComponent={TestLink}>
        <Topbar
          hasSidebar
          logoAlt="Noldg"
          mobileHeaderSlot={
            <MobileBackHeader
              backLabel="Back"
              onBack={onBack}
              title="Teacher"
              trailing={<span>EN</span>}
            />
          }
          mobileThemeSwitchSlot={<span>MobileTheme</span>}
          searchSlot={<SearchField label="Search" variant="pill" />}
          themeSwitchSlot={<span>Theme</span>}
          userInitials="Y"
          userName="Youssef Khaled"
        />
        <Sidebar
          footer={<div>User footer</div>}
          header={<div>Brand header</div>}
          items={items}
          label="Desktop sidebar"
        />
        <SurfacePanel>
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
          <SegmentTabs
            items={[
              { value: "open", label: "Open" },
              { value: "upcoming", label: "Upcoming" },
            ]}
            label="Filter tabs"
            onValueChange={onTabChange}
            value="open"
          />
          <MetricStrip
            items={[
              { id: "m1", value: "38", label: "Lessons" },
              { id: "m2", value: "12", label: "Exams" },
              { id: "m3", value: "84%", label: "Average" },
            ]}
          />
          <MetricStrip
            items={[
              { id: "o1", value: "500", label: "EGP" },
              { id: "o2", value: "2 Dec", label: "Due" },
            ]}
          />
          <MetricStrip items={[]} />
          <EditorialRow
            leading={<span>1</span>}
            subtitle="Physics"
            title="Link row"
            to="/lesson/1"
            trailing={<span>Open</span>}
          />
          <EditorialRow onClick={onRowClick} title="Button row" />
          <EditorialRow title="Static row" />
          <EditorialNote title="Cairo time">Times are synced with the server.</EditorialNote>
          <SegmentedProgress completed={3} label="Course progress" total={12} />
        </SurfacePanel>
        <SurfacePanel padded={false}>Unpadded surface</SurfacePanel>
        <StickyBottomBar>
          <button type="button">Primary action</button>
        </StickyBottomBar>
        <BottomTabBar items={items} label="Mobile tabs" />
      </UiProvider>,
    );

    const mobileNav = screen.getByRole("navigation", { name: "Mobile tabs" });
    expect(within(mobileNav).getByRole("link", { name: "Home" })).toHaveAttribute(
      "aria-current",
      "page",
    );
    await user.click(screen.getByRole("button", { name: "Back" }));
    expect(onBack).toHaveBeenCalledOnce();
    await user.click(screen.getByRole("tab", { name: "Upcoming" }));
    expect(onTabChange).toHaveBeenCalledWith("upcoming");
    await user.click(screen.getByRole("button", { name: "Button row" }));
    expect(onRowClick).toHaveBeenCalledOnce();
    expect(screen.getByRole("progressbar", { name: "Course progress" })).toHaveAttribute(
      "aria-valuenow",
      "3",
    );
    expect((await axe(container)).violations).toHaveLength(0);
  });

  it("handles hidden mobile topbar, empty navigation lists, and missing linkComponent safely", () => {
    const sample = [{ to: "/student", label: "Home", icon: "home" as const }];
    const { container } = render(
      <UiProvider direction="rtl">
        <Topbar hideMobileTopbar logoAlt="Noldg" />
        <BottomTabBar items={sample} label="No link mobile" />
        <EditorialRow title="Fallback static" to="/x" />
      </UiProvider>,
    );
    expect(container.querySelector("nav")).toBeNull();

    const empty = render(
      <UiProvider direction="rtl" linkComponent={TestLink}>
        <MobileBackHeader backLabel="Back" onBack={() => undefined} title="No trailing" />
        <BottomTabBar items={[]} label="Empty mobile" />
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
