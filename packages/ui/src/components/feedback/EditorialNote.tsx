import type { ReactNode } from "react";

export interface EditorialNoteProps {
  title: string;
  children: ReactNode;
  className?: string;
}

/** Renders the editorial accent-bordered note block used across mobile & web info callouts. */
export function EditorialNote({ title, children, className = "" }: EditorialNoteProps) {
  return (
    <aside className={`border-s-[3px] border-accent py-1 ps-3.5 ${className}`.trim()}>
      <p className="font-display text-base font-bold text-foreground">{title}</p>
      <div className="mt-0.5 text-xs leading-relaxed text-foreground-muted">{children}</div>
    </aside>
  );
}
