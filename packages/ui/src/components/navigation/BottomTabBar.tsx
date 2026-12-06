import { Icon } from "../icon/Icon";
import { useUiContext } from "../../providers/UiProvider";
import type { NavItemProps } from "./NavItem";

export interface BottomTabBarProps {
  items: readonly NavItemProps[];
  label: string;
}

/** Renders the fixed 5-tab mobile & APK bottom bar with exact 26px top accent indicator and safe-area padding. */
export function BottomTabBar({ items, label }: BottomTabBarProps) {
  const { linkComponent: LinkComponent } = useUiContext();
  if (!LinkComponent || items.length === 0) return null;

  return (
    <nav
      aria-label={label}
      className="pb-safe fixed inset-x-0 bottom-0 z-sticky border-t border-border-strong bg-background md:hidden"
    >
      <div className="flex h-[68px] items-stretch px-1.5">
        {items.map((item) => {
          const activeClasses = item.active
            ? "font-bold text-foreground"
            : "font-medium text-foreground-muted hover:text-foreground";
          return (
            <LinkComponent
              aria-current={item.active ? "page" : undefined}
              className={`relative flex min-w-0 flex-1 flex-col items-center justify-center gap-1 px-1 text-center text-[11px] transition-colors duration-(--duration-fast) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${activeClasses}`}
              key={item.to}
              to={item.to}
            >
              {item.active ? (
                <span
                  aria-hidden="true"
                  className="absolute inset-x-0 top-[-1px] mx-auto h-[3px] w-[26px] bg-accent"
                />
              ) : null}
              <Icon name={item.icon} size="md" />
              <span className="max-w-full truncate">{item.label}</span>
            </LinkComponent>
          );
        })}
      </div>
    </nav>
  );
}
