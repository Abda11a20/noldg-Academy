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

/** Renders a calm editorial navigation link with a side accent bar when active.
 * @param props Destination, translated label, registered icon, and display state.
 */
export function NavItem({ to, label, icon, active = false, badge, onClick }: NavItemProps) {
  const { linkComponent: LinkComponent } = useUiContext();
  if (!LinkComponent) {
    throw new Error("NavItem requires a UiProvider router link component.");
  }
  const activeClass = active
    ? "border-accent bg-surface-muted/80 font-bold text-primary"
    : "border-transparent font-medium text-foreground-muted hover:bg-surface-muted/40 hover:text-foreground";

  return (
    <LinkComponent
      aria-current={active ? "page" : undefined}
      className={`flex min-h-10 w-full items-center gap-2.5 rounded-sm border-s-[3px] px-3 py-2 text-sm transition-colors duration-(--duration-fast) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${activeClass}`}
      onClick={onClick}
      to={to}
    >
      <Icon name={icon} size="sm" />
      <span className="truncate">{label}</span>
      {badge ? (
        <span className="ms-auto rounded-full bg-accent px-2 py-0.5 text-xs font-semibold text-accent-foreground">
          {badge}
        </span>
      ) : null}
    </LinkComponent>
  );
}
