import type { HTMLAttributes, ReactNode } from "react";
export interface CardProps extends HTMLAttributes<HTMLElement> {
  children: ReactNode;
}
/** Renders a calm editorial surface container with hairline framing. @param props Card content and section attributes. */
export function Card({ children, className = "", ...props }: CardProps) {
  return (
    <article
      className={`rounded-sm border border-border bg-surface ${className}`.trim()}
      {...props}
    >
      {children}
    </article>
  );
}
