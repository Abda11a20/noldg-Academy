import type { HTMLAttributes, ReactNode } from "react";

export interface StatGridProps extends HTMLAttributes<HTMLDivElement> {
  columns?: 3 | 4;
  children: ReactNode;
}

const columnClasses = {
  3: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-3",
  4: "grid-cols-1 sm:grid-cols-2 lg:grid-cols-4",
} as const;

/** Responsive metric grid: 1 column on mobile, 2 on tablet, and 3 or 4 on large screens. */
export function StatGrid({ columns = 4, className = "", children, ...props }: StatGridProps) {
  return (
    <div className={`grid gap-4 ${columnClasses[columns]} ${className}`.trim()} {...props}>
      {children}
    </div>
  );
}
