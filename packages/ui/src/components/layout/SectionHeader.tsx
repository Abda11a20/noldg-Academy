import type { ReactNode } from "react";
import { Heading } from "../typography/Heading";

export interface SectionHeaderProps {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  level?: 2 | 3;
  inverted?: boolean;
  className?: string;
}

/** Renders the editorial hairline section header with display title, optional subtitle, and action slot. */
export function SectionHeader({
  title,
  subtitle,
  action,
  level = 2,
  inverted = false,
  className = "",
}: SectionHeaderProps) {
  const borderClass = inverted ? "border-primary-foreground/35" : "border-border-strong";
  const titleClass = inverted ? "text-primary-foreground" : "text-foreground";
  const subClass = inverted ? "text-primary-foreground/80" : "text-foreground-muted";

  return (
    <div
      className={`flex flex-wrap items-baseline gap-x-3 gap-y-1 border-b pb-2.5 ${borderClass} ${className}`.trim()}
    >
      <Heading className={titleClass} level={level} size="md">
        {title}
      </Heading>
      {subtitle ? <span className={`text-sm ${subClass}`}>{subtitle}</span> : null}
      {action ? <div className="ms-auto text-sm">{action}</div> : null}
    </div>
  );
}
