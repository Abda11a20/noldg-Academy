import { forwardRef, type InputHTMLAttributes } from "react";
import { Icon } from "../icon/Icon";
export interface SearchFieldProps extends Omit<InputHTMLAttributes<HTMLInputElement>, "type"> {
  label: string;
  variant?: "underline" | "pill";
}
/** Renders a labelled search input (editorial underline or rounded desktop pill) with a decorative search icon. */
export const SearchField = forwardRef<HTMLInputElement, SearchFieldProps>(function SearchField(
  { label, variant = "underline", className = "", ...props },
  ref,
) {
  const surfaceClass =
    variant === "pill"
      ? "rounded-xl border border-border bg-surface-muted/60 ps-9 pe-3"
      : "rounded-none border-0 border-b border-border-strong bg-transparent ps-9 pe-2";
  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 start-3 flex items-center">
        <Icon name="search" color="muted" />
      </span>
      <input
        aria-label={label}
        className={`min-h-(--input-height-md) w-full text-sm text-foreground transition-colors duration-(--duration-fast) placeholder:text-foreground-muted/70 focus-visible:border-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring/30 ${surfaceClass} ${className}`.trim()}
        ref={ref}
        type="search"
        {...props}
      />
    </div>
  );
});
