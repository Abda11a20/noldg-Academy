import { useUiContext } from "../../providers/UiProvider";
import type { NavItemProps } from "./NavItem";

export interface DesktopNavBarProps {
  items: readonly NavItemProps[];
  label: string;
}

/** Renders the editorial horizontal desktop navigation bar with accent active underline. */
export function DesktopNavBar({ items, label }: DesktopNavBarProps) {
  const { linkComponent: LinkComponent } = useUiContext();
  if (!LinkComponent || items.length === 0) return null;

  return (
    <nav aria-label={label} className="hidden items-center gap-5 md:flex lg:gap-7">
      {items.map((item) => {
        const stateClass = item.active
          ? "border-b-2 border-accent font-semibold text-foreground"
          : "border-b-2 border-transparent text-foreground-muted hover:text-foreground";
        return (
          <LinkComponent
            aria-current={item.active ? "page" : undefined}
            className={`whitespace-nowrap py-1 text-sm transition-colors duration-(--duration-fast) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${stateClass}`}
            key={item.to}
            to={item.to}
          >
            {item.label}
          </LinkComponent>
        );
      })}
    </nav>
  );
}
