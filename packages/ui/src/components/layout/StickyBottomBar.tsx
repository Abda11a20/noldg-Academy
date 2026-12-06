import type { ReactNode } from "react";

export interface StickyBottomBarProps {
  children: ReactNode;
  className?: string;
}

/** Pins primary action controls to the bottom of inner mobile screens with safe-area padding. */
export function StickyBottomBar({ children, className = "" }: StickyBottomBarProps) {
  return (
    <div
      className={`pb-safe fixed inset-x-0 bottom-0 z-sticky border-t border-border bg-background px-5 py-3.5 md:static md:border-0 md:bg-transparent md:p-0 ${className}`.trim()}
    >
      {children}
    </div>
  );
}
