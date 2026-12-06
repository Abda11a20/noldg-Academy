import type { ReactNode } from "react";

export interface MetricStripItem {
  id: string;
  value: ReactNode;
  label: string;
}

export interface MetricStripProps {
  items: readonly MetricStripItem[];
  className?: string;
}

/** Renders the compact hairline multi-column stat strip (3-up on mobile Home/Results, 2-up on Order Detail). */
export function MetricStrip({ items, className = "" }: MetricStripProps) {
  if (items.length === 0) return null;
  const colsClass = items.length === 2 ? "grid-cols-2" : "grid-cols-3";
  return (
    <div
      className={`grid ${colsClass} divide-x divide-border border-y border-border-strong ${className}`.trim()}
    >
      {items.map((item) => (
        <div className="px-2.5 py-3 text-start first:ps-0 last:pe-0" key={item.id}>
          <div className="font-display text-3xl font-bold leading-none tabular-nums text-foreground">
            {item.value}
          </div>
          <div className="mt-1 text-xs text-foreground-muted">{item.label}</div>
        </div>
      ))}
    </div>
  );
}
