import type { ReactNode } from "react";

export interface SurfacePanelProps {
  children: ReactNode;
  className?: string;
  padded?: boolean;
}

/** Renders the soft rounded-2xl elevated paper surface panel used across Desktop student & staff views. */
export function SurfacePanel({ children, className = "", padded = true }: SurfacePanelProps) {
  const padClass = padded ? "p-5" : "";
  return (
    <section
      className={`rounded-2xl border border-border bg-surface ${padClass} ${className}`.trim()}
    >
      {children}
    </section>
  );
}
