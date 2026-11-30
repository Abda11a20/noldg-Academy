import { forwardRef, type ButtonHTMLAttributes } from "react";
import { Icon } from "../icon/Icon";

export interface NotificationBellProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "children"
> {
  count: number;
  label: string;
  announcement?: string | undefined;
  maxCount?: number;
}

/** Renders an accessible notification bell trigger with an unread badge and polite live region. */
export const NotificationBell = forwardRef<HTMLButtonElement, NotificationBellProps>(
  function NotificationBell(
    { count, label, announcement, maxCount = 99, className = "", type = "button", ...props },
    ref,
  ) {
    const safeCount = Math.max(0, Math.floor(count));
    const displayCount = safeCount > maxCount ? `${maxCount}+` : String(safeCount);
    return (
      <span className="relative inline-flex items-center">
        <button
          aria-label={label}
          className={`relative inline-flex min-h-11 min-w-11 items-center justify-center rounded-md p-2 text-foreground hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${className}`.trim()}
          ref={ref}
          type={type}
          {...props}
        >
          <Icon name="bell" />
          {safeCount > 0 ? (
            <span
              aria-hidden="true"
              className="absolute end-1 top-1 inline-flex min-h-5 min-w-5 items-center justify-center rounded-full bg-danger px-1 text-xs font-semibold leading-none text-surface"
            >
              {displayCount}
            </span>
          ) : null}
        </button>
        <span aria-atomic="true" aria-live="polite" className="sr-only">
          {announcement ?? ""}
        </span>
      </span>
    );
  },
);
