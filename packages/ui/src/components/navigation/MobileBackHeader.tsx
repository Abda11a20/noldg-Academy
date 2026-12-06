import type { ReactNode } from "react";
import { Icon } from "../icon/Icon";

export interface MobileBackHeaderProps {
  title: string;
  backLabel: string;
  onBack: () => void;
  trailing?: ReactNode;
}

/** Renders the clean mobile inner-page navigation bar (`< Title`) matching the mobile app sheets. */
export function MobileBackHeader({ title, backLabel, onBack, trailing }: MobileBackHeaderProps) {
  return (
    <div className="flex h-12 items-center gap-2.5 border-b border-border bg-background px-5">
      <button
        aria-label={backLabel}
        className="-ms-2 inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-sm text-foreground transition-colors hover:bg-surface-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring"
        onClick={onBack}
        type="button"
      >
        <Icon direction="auto" name="chevronStart" size="md" />
      </button>
      <span className="min-w-0 flex-1 truncate font-display text-lg font-bold text-foreground">
        {title}
      </span>
      {trailing ? <div className="flex shrink-0 items-center gap-2">{trailing}</div> : null}
    </div>
  );
}
