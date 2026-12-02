export interface SegmentedProgressProps {
  total: number;
  completed: number;
  label: string;
  showCurrent?: boolean;
  className?: string;
}

/** Renders the editorial segmented tick progress bar (completed in primary, current in accent). */
export function SegmentedProgress({
  total,
  completed,
  label,
  showCurrent = true,
  className = "",
}: SegmentedProgressProps) {
  const safeTotal = Math.max(1, Math.min(24, Math.round(total)));
  const safeCompleted = Math.max(0, Math.min(safeTotal, Math.round(completed)));
  const ticks = Array.from({ length: safeTotal }, (_, index) => {
    if (index < safeCompleted) return "bg-primary";
    if (showCurrent && index === safeCompleted) return "bg-accent";
    return "bg-border";
  });

  return (
    <div
      aria-label={label}
      aria-valuemax={safeTotal}
      aria-valuemin={0}
      aria-valuenow={safeCompleted}
      className={`flex gap-1 ${className}`.trim()}
      role="progressbar"
    >
      {ticks.map((tone, index) => (
        <span className={`h-2 flex-1 ${tone}`} key={index} />
      ))}
    </div>
  );
}
