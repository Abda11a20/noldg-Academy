import type { IconName } from "../../icons";
import { Icon } from "../icon/Icon";
import { useUiContext } from "../../providers/UiProvider";

export interface NavItemProps {
  to: string;
  label: string;
  icon: IconName;
  active?: boolean;
  badge?: string;
  onClick?: (() => void) | undefined;
}

/** Renders a desktop sidebar navigation item with soft active surface and accent counter badge. */
export function NavItem({ to, label, icon, active = false, badge, onClick }: NavItemProps) {
  const { linkComponent: LinkComponent } = useUiContext();
  if (!LinkComponent) {
    throw new Error("NavItem requires a UiProvider router link component.");
  }
  const activeClass = active
    ? "bg-surface-muted font-bold text-foreground"
    : "font-medium text-foreground-muted hover:bg-surface-muted/60 hover:text-foreground";

  return (
    <LinkComponent
      aria-current={active ? "page" : undefined}
      className={`flex min-h-10 w-full items-center gap-3 rounded-xl px-3 py-2 text-sm transition-colors duration-(--duration-fast) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${activeClass}`}
      onClick={onClick}
      to={to}
    >
      <Icon name={icon} size="sm" />
      <span className="truncate">{label}</span>
      {badge ? (
        <span className="ms-auto inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1.5 text-xs font-bold text-accent-foreground">
          {badge}
        </span>
      ) : null}
    </LinkComponent>
  );
}
