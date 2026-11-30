import type { ReactNode } from "react";
import { ProgressBar } from "../feedback/ProgressBar";

export interface ProgressListItem {
  id: string;
  label: string;
  value: string;
  progress: number;
  secondary?: string;
  action?: ReactNode;
}

export interface ProgressListProps {
  label: string;
  items: readonly ProgressListItem[];
}

/** Displays a semantic list of labeled progress rows with optional secondary metadata and action. */
export function ProgressList({ label, items }: ProgressListProps) {
  return (
    <ul aria-label={label} className="flex flex-col gap-3">
      {items.map((item) => (
        <li
          className="flex flex-col gap-2 rounded-md border border-border bg-surface p-3"
          key={item.id}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium text-foreground">{item.label}</p>
              {item.secondary ? (
                <p className="text-sm text-foreground-muted">{item.secondary}</p>
              ) : null}
            </div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-semibold text-foreground">{item.value}</span>
              {item.action}
            </div>
          </div>
          <ProgressBar label={item.label} value={item.progress} />
        </li>
      ))}
    </ul>
  );
}
