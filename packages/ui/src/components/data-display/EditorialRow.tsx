import type { ReactNode } from "react";
import { useUiContext } from "../../providers/UiProvider";

export interface EditorialRowProps {
  leading?: ReactNode;
  title: ReactNode;
  subtitle?: ReactNode;
  trailing?: ReactNode;
  to?: string;
  onClick?: () => void;
  className?: string;
}

/** Renders a hairline editorial list row for mobile and compact list screens. */
export function EditorialRow({
  leading,
  title,
  subtitle,
  trailing,
  to,
  onClick,
  className = "",
}: EditorialRowProps) {
  const { linkComponent: LinkComponent } = useUiContext();
  const baseClass =
    `flex w-full items-center gap-3 border-b border-border py-3.5 text-start transition-colors duration-(--duration-fast) ${className}`.trim();

  const inner = (
    <>
      {leading ? <div className="shrink-0">{leading}</div> : null}
      <div className="min-w-0 flex-1">
        <div className="font-semibold text-foreground">{title}</div>
        {subtitle ? <div className="mt-0.5 text-xs text-foreground-muted">{subtitle}</div> : null}
      </div>
      {trailing ? <div className="shrink-0">{trailing}</div> : null}
    </>
  );

  if (to && LinkComponent) {
    return (
      <LinkComponent
        className={`${baseClass} hover:bg-surface-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
        to={to}
      >
        {inner}
      </LinkComponent>
    );
  }

  if (onClick) {
    return (
      <button
        className={`${baseClass} hover:bg-surface-muted/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring`}
        onClick={onClick}
        type="button"
      >
        {inner}
      </button>
    );
  }

  return <div className={baseClass}>{inner}</div>;
}
