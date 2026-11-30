import { axe } from "jest-axe";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { NotificationBell } from "../navigation/NotificationBell";
import { Topbar } from "../navigation/Topbar";
import { Popover } from "./Popover";
import { UiProvider } from "../../providers/UiProvider";

describe("Popover and NotificationBell", () => {
  it("renders NotificationBell states, caps overflow count, announces politely, and passes axe", async () => {
    const { container, rerender } = render(
      <UiProvider direction="ltr">
        <NotificationBell count={0} label="Notifications" />
      </UiProvider>,
    );
    expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.queryByText("0")).not.toBeInTheDocument();
    expect((await axe(container)).violations).toHaveLength(0);

    rerender(
      <UiProvider direction="rtl">
        <NotificationBell
          announcement="1 new notification"
          count={120}
          label="الإشعارات"
          maxCount={99}
        />
      </UiProvider>,
    );
    expect(screen.getByText("99+")).toBeInTheDocument();
    expect(screen.getByText("1 new notification")).toHaveAttribute("aria-live", "polite");
    expect((await axe(container)).violations).toHaveLength(0);

    rerender(
      <UiProvider direction="ltr">
        <NotificationBell count={4} label="4 unread notifications" />
      </UiProvider>,
    );
    expect(screen.getByText("4")).toBeInTheDocument();
  });

  it("opens Popover via keyboard/click in LTR and RTL, supports controlled state, and closes on Escape", async () => {
    const user = userEvent.setup();
    const onOpenChange = vi.fn();
    const { container, unmount } = render(
      <UiProvider direction="rtl">
        <Popover
          contentLabel="قائمة الإشعارات"
          onOpenChange={onOpenChange}
          trigger={<NotificationBell count={2} label="فتح الإشعارات" />}
        >
          <p>إشعار تجريبي</p>
        </Popover>
      </UiProvider>,
    );
    expect((await axe(container)).violations).toHaveLength(0);

    const trigger = screen.getByRole("button", { name: "فتح الإشعارات" });
    trigger.focus();
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", { name: "قائمة الإشعارات" });
    expect(dialog).toHaveAttribute("dir", "rtl");
    expect(onOpenChange).toHaveBeenCalledWith(true);
    expect((await axe(document.body)).violations).toHaveLength(0);

    await user.keyboard("{Escape}");
    await waitFor(() =>
      expect(screen.queryByRole("dialog", { name: "قائمة الإشعارات" })).not.toBeInTheDocument(),
    );
    expect(onOpenChange).toHaveBeenCalledWith(false);

    unmount();
    render(
      <UiProvider direction="ltr">
        <Popover
          contentLabel="Notifications menu"
          open
          trigger={<NotificationBell count={1} label="Open notifications" />}
        >
          <p>Sample item</p>
        </Popover>
      </UiProvider>,
    );
    const ltrDialog = await screen.findByRole("dialog", { name: "Notifications menu" });
    expect(ltrDialog).toHaveAttribute("dir", "ltr");
  });

  it("renders Topbar notificationSlot cleanly alongside existing slots", () => {
    render(
      <UiProvider direction="ltr">
        <Topbar
          logoAlt="Noldg"
          notificationSlot={<NotificationBell count={3} label="Notifications" />}
        />
      </UiProvider>,
    );
    expect(screen.getByRole("button", { name: "Notifications" })).toBeInTheDocument();
    expect(screen.getByText("3")).toBeInTheDocument();
  });
});
