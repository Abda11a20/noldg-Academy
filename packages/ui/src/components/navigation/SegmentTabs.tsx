export interface SegmentTabItem {
  value: string;
  label: string;
}

export interface SegmentTabsProps {
  items: readonly SegmentTabItem[];
  value: string;
  onValueChange: (value: string) => void;
  label: string;
  className?: string;
}

/** Renders clean hairline underline segment tabs (`كورساتي | الفيزياء | الرياضيات`) for editorial screens. */
export function SegmentTabs({
  items,
  value,
  onValueChange,
  label,
  className = "",
}: SegmentTabsProps) {
  return (
    <div
      aria-label={label}
      className={`flex gap-3.5 overflow-x-auto border-b border-border sm:gap-5 ${className}`.trim()}
      role="tablist"
    >
      {items.map((item) => {
        const active = item.value === value;
        const activeClass = active
          ? "border-b-[3px] border-accent font-bold text-foreground -mb-px"
          : "border-b-[3px] border-transparent font-medium text-foreground-muted hover:text-foreground";
        return (
          <button
            aria-selected={active}
            className={`shrink-0 whitespace-nowrap py-2.5 text-sm transition-colors duration-(--duration-fast) focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-focus-ring ${activeClass}`}
            key={item.value}
            onClick={() => onValueChange(item.value)}
            role="tab"
            type="button"
          >
            {item.label}
          </button>
        );
      })}
    </div>
  );
}
