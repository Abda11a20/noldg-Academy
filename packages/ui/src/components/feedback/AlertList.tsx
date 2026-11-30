import type { ReactNode } from "react";
import { Alert, type AlertProps } from "./Alert";

export interface AlertListItem {
  id: string;
  tone: AlertProps["tone"];
  title?: string;
  message: string;
  action?: ReactNode;
}

export interface AlertListProps {
  label: string;
  items: readonly AlertListItem[];
}

/** Renders a semantic list of contextual dashboard alerts with optional actions. */
export function AlertList({ label, items }: AlertListProps) {
  return (
    <ul aria-label={label} className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id}>
          <Alert
            {...(item.action ? { action: item.action } : {})}
            {...(item.title ? { title: item.title } : {})}
            tone={item.tone}
          >
            {item.message}
          </Alert>
        </li>
      ))}
    </ul>
  );
}
