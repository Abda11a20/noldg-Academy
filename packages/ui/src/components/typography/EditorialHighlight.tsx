import type { ReactNode } from "react";

export interface EditorialHighlightProps {
  children: ReactNode;
  className?: string;
}

/** Renders the signature accent highlighter stroke beneath an editorial headline phrase. */
export function EditorialHighlight({ children, className = "" }: EditorialHighlightProps) {
  return (
    <mark className={`editorial-highlight bg-transparent text-inherit ${className}`.trim()}>
      {children}
    </mark>
  );
}
