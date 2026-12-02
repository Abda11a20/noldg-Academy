import type { HTMLAttributes, ReactNode } from "react";

export interface StatGridProps extends HTMLAttributes<HTMLDivElement> {
  columns?: 3 | 4;
  children: ReactNode;
}

const columnClasses = {
  3: "grid-cols-1 sm:grid-cols-3 lg:grid-cols-3",
  4: "grid-cols-2 lg:grid-cols-4",
} as const;

/** Editorial hairline-divided metric strip: responsive columns separated by crisp 1px rules. */
export function StatGrid({ columns = 4, className = "", children, ...props }: StatGridProps) {
  return (
    <div
      className={`grid gap-px border-y border-border-strong bg-border ${columnClasses[columns]} ${className}`.trim()}
      {...props}
    >
      {children}
    </div>
  );
}
