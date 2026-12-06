import type { ReactNode } from "react";
import type { NavItemProps } from "./NavItem";
import { NavItem } from "./NavItem";

export interface SidebarProps {
  items: readonly NavItemProps[];
  label: string;
  header?: ReactNode;
  footer?: ReactNode;
  onItemSelect?: (() => void) | undefined;
}

/** Renders the desktop vertical navigation rail with optional brand header and account footer. */
export function Sidebar({ items, label, header, footer, onItemSelect }: SidebarProps) {
  return (
    <div className="flex h-full flex-col bg-surface">
      {header ? <div className="border-b border-border px-5 py-4">{header}</div> : null}
      <nav aria-label={label} className="flex flex-1 flex-col gap-1 overflow-y-auto px-3 py-4">
        {items.map((item) => (
          <NavItem key={item.to} {...item} onClick={onItemSelect} />
        ))}
      </nav>
      {footer ? <div className="border-t border-border px-4 py-3.5">{footer}</div> : null}
    </div>
  );
}
