import type { HTMLAttributes, ReactNode } from "react";

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  children: ReactNode;
  tone?: "neutral" | "primary" | "success" | "warning" | "danger" | "info";
  size?: "sm" | "md";
}

const tones = {
  neutral: "border border-border bg-transparent text-foreground-muted",
  primary: "border border-primary bg-primary text-primary-foreground",
  success: "border border-success/40 bg-success-soft text-success",
  warning: "border border-accent bg-accent text-accent-foreground",
  danger: "border border-danger bg-transparent text-danger",
  info: "border border-border-strong bg-transparent text-foreground",
} as const;

const sizes = { sm: "px-2.5 py-0.5 text-xs", md: "px-3 py-0.5 text-sm" } as const;

/** Renders an editorial pill status tag following the ink/accent/brick contrast scale. */
export function Badge({
  children,
  tone = "neutral",
  size = "md",
  className = "",
  ...props
}: BadgeProps) {
  return (
    <span
      className={`inline-flex items-center whitespace-nowrap rounded-full font-medium leading-relaxed ${tones[tone]} ${sizes[size]} ${className}`.trim()}
      {...props}
    >
      {children}
    </span>
  );
}
